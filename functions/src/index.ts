import * as functions from 'firebase-functions';
import * as admin from 'firebase-admin';
import express, { Request, Response } from 'express';
import cors from 'cors';

admin.initializeApp();
const db = admin.firestore();

const app = express();
app.use(cors({ origin: true }));
app.use(express.json());

/**
 * Helper: Dispatch Outbound Outpero Confirmation Call (server-side secret)
 * Supports Outpero Lead Intake URL (OUTPERO_LEAD_INTAKE_URL + OUTPERO_LEAD_SECRET)
 */
async function dispatchOutperoConfirmationCall(payload: {
  appointmentId: string;
  bookingReference: string;
  patientName: string;
  patientPhone: string;
  doctorName?: string;
  hospitalName?: string;
  slotDate: string;
  slotTime: string;
  preferredLanguage?: string;
}) {
  const leadIntakeUrl = process.env.OUTPERO_LEAD_INTAKE_URL;
  const leadSecret = process.env.OUTPERO_LEAD_SECRET;
  const apiKey = process.env.OUTPERO_API_KEY;

  try {
    if (leadIntakeUrl) {
      const resp = await fetch(leadIntakeUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(leadSecret ? { 'X-Outpero-Lead-Secret': leadSecret } : {}),
        },
        body: JSON.stringify({
          phone: payload.patientPhone,
          name: payload.patientName,
          custom_fields: {
            patient_name: payload.patientName,
            hospital_name: payload.hospitalName || '',
            doctor_name: payload.doctorName || '',
            slot_date: payload.slotDate,
            slot_time: payload.slotTime,
            booking_reference: payload.bookingReference,
            appointment_id: payload.appointmentId,
            appointmentId: payload.appointmentId,
            bookingReference: payload.bookingReference,
          },
        }),
      });
      if (resp.ok) {
        return await resp.json();
      }
    }

    if (apiKey) {
      const resp = await fetch('https://api.outpero.com/v1/calls', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          apiKey,
          to: payload.patientPhone,
          language: payload.preferredLanguage === 'en' ? 'en-IN' : 'te-IN',
          template: 'appointment_confirmation',
          variables: {
            patient_name: payload.patientName,
            doctor_name: payload.doctorName || '',
            hospital_name: payload.hospitalName || '',
            slot_date: payload.slotDate,
            slot_time: payload.slotTime,
            booking_reference: payload.bookingReference,
          },
          metadata: {
            appointmentId: payload.appointmentId,
            bookingReference: payload.bookingReference,
            system: 'TRUESLOT_VEMULAWADA',
          },
        }),
      });
      if (resp.ok) {
        return await resp.json();
      }
    }
  } catch (err) {
    console.warn('[Outpero] Server call dispatch notice:', err);
  }
  return null;
}

/**
 * 1. WAY 1: ATOMIC SLOT HOLD & BOOKING CREATION (Website -> Outbound AI Confirmation)
 * Hold slot atomically for 15 minutes and dispatch Outpero confirmation call
 */
app.post('/api/bookings/hold', async (req: Request, res: Response) => {
  try {
    const {
      slotId,
      clinicId,
      hospitalId,
      hospitalName,
      doctorId,
      doctorName,
      patientId,
      patientName,
      patientPhone,
      slotDate,
      slotDateKey,
      calendarDate,
      slotTime,
      preferredLanguage,
    } = req.body;

    const effectiveHospId = hospitalId || clinicId || '';
    const effectiveSlotId = slotId || `${doctorId}_${slotDateKey || slotDate}_${slotTime}`;
    const slotRef = db.collection('slotInventory').doc(effectiveSlotId);
    const appointmentRef = db.collection('appointments').doc();
    const holdExpiresAt = admin.firestore.Timestamp.fromMillis(Date.now() + 15 * 60 * 1000);

    const bookingResult = await db.runTransaction(async (transaction) => {
      const slotDoc = await transaction.get(slotRef);

      if (slotDoc.exists && slotDoc.data()?.status === 'held') {
        throw new Error('SLOT_ALREADY_HELD: Another patient is currently holding this slot.');
      }
      if (slotDoc.exists && slotDoc.data()?.status === 'confirmed') {
        throw new Error('SLOT_BOOKED: This slot is already booked.');
      }

      const bookingReference = `TS-VEM-${Math.floor(1000 + Math.random() * 9000)}`;

      // 1. Lock slot in inventory
      transaction.set(slotRef, {
        hospitalId: effectiveHospId,
        clinicId: effectiveHospId,
        doctorId,
        slotDate,
        slotDateKey: slotDateKey || slotDate,
        slotTime,
        status: 'held',
        holdExpiresAt,
        appointmentId: appointmentRef.id,
        updatedAt: admin.firestore.FieldValue.serverTimestamp(),
      });

      // 2. Create appointment in pending_ai_confirmation state
      transaction.set(appointmentRef, {
        appointmentId: appointmentRef.id,
        bookingReference,
        slotId: effectiveSlotId,
        patientId,
        patientName,
        patientPhone,
        hospitalId: effectiveHospId,
        clinicId: effectiveHospId,
        hospitalName: hospitalName || '',
        doctorId,
        doctorName: doctorName || '',
        slotDate,
        slotDateKey: slotDateKey || slotDate,
        calendarDate: calendarDate || '',
        slotTime,
        status: 'pending_ai_confirmation',
        bookingSource: 'website',
        holdExpiresAt,
        preferredLanguage: preferredLanguage || 'te',
        createdAt: admin.firestore.FieldValue.serverTimestamp(),
      });

      return { appointmentId: appointmentRef.id, bookingReference };
    });

    await dispatchOutperoConfirmationCall({
      appointmentId: bookingResult.appointmentId,
      bookingReference: bookingResult.bookingReference,
      patientName,
      patientPhone,
      doctorName,
      hospitalName,
      slotDate,
      slotTime,
      preferredLanguage,
    });

    return res.status(200).json({
      success: true,
      message: 'Slot held for 15 minutes pending Outpero AI confirmation call.',
      data: bookingResult,
    });
  } catch (error: any) {
    return res.status(400).json({ success: false, error: error.message });
  }
});

/**
 * 2. SECURE OUTPERO AI WEBHOOK ENDPOINT (Outbound Confirmation Result)
 * Validates and idempotently finalizes booking
 */
app.post('/api/webhooks/outpero', async (req: Request, res: Response) => {
  try {
    const signature = req.headers['x-outpero-signature'];
    const webhookSecret = process.env.OUTPERO_WEBHOOK_SECRET;
    if (webhookSecret && signature !== webhookSecret) {
      return res.status(401).json({ success: false, error: 'INVALID_WEBHOOK_SIGNATURE' });
    }

    const body = req.body || {};
    const customFields = body.custom_fields || body.lead?.custom_fields || body.variables || {};
    const capturedFields = body.captured_fields || body.capturedFields || body;

    const callId = body.callId || body.call_id || `op_${Date.now()}`;
    const appointmentId =
      body.appointmentId || body.appointment_id || customFields.appointmentId || customFields.appointment_id;
    const bookingReference =
      body.bookingReference || body.booking_reference || customFields.bookingReference || customFields.booking_reference || '';
    const durationSeconds = Number(body.durationSeconds || body.duration_seconds || 0) || 0;
    const language = body.language || 'te';
    const retryCount = Number(body.retryCount || 0) || 0;

    // Normalize Outpero confirmation_status or label outcome
    const rawStatus = String(
      body.callOutcome ||
      capturedFields.confirmation_status ||
      body.confirmation_status ||
      body.outcome ||
      ''
    ).trim().toLowerCase();

    const normalizedOutcome =
      rawStatus === 'confirmed' || rawStatus === 'qualified'
        ? 'confirmed'
        : rawStatus === 'declined' || rawStatus === 'not interested' || rawStatus === 'not_interested'
          ? 'declined'
          : 'no_answer';

    if (!appointmentId) {
      return res.status(400).json({ success: false, error: 'MISSING_APPOINTMENT_ID' });
    }

    const aptRef = db.collection('appointments').doc(String(appointmentId));

    await db.runTransaction(async (transaction) => {
      const aptDoc = await transaction.get(aptRef);
      if (!aptDoc.exists) {
        throw new Error('APPOINTMENT_NOT_FOUND');
      }

      const aptData = aptDoc.data()!;
      if (aptData.status === 'confirmed' || aptData.status === 'declined') {
        return;
      }

      if (normalizedOutcome === 'confirmed') {
        transaction.update(aptRef, {
          status: 'confirmed',
          holdExpiresAt: admin.firestore.FieldValue.delete(),
          'aiConfirmation.outcome': 'confirmed',
          'aiConfirmation.providerCallId': callId,
          'aiConfirmation.durationSeconds': durationSeconds,
          'aiConfirmation.confirmedAt': admin.firestore.FieldValue.serverTimestamp(),
          updatedAt: admin.firestore.FieldValue.serverTimestamp(),
        });

        if (aptData.slotId) {
          const slotRef = db.collection('slotInventory').doc(aptData.slotId);
          transaction.update(slotRef, {
            status: 'confirmed',
            holdExpiresAt: admin.firestore.FieldValue.delete(),
          });
        }
      } else if (normalizedOutcome === 'declined') {
        transaction.update(aptRef, {
          status: 'declined',
          holdExpiresAt: admin.firestore.FieldValue.delete(),
          'aiConfirmation.outcome': 'declined',
          'aiConfirmation.providerCallId': callId,
          updatedAt: admin.firestore.FieldValue.serverTimestamp(),
        });

        if (aptData.slotId) {
          const slotRef = db.collection('slotInventory').doc(aptData.slotId);
          transaction.update(slotRef, {
            status: 'available',
            appointmentId: admin.firestore.FieldValue.delete(),
            holdExpiresAt: admin.firestore.FieldValue.delete(),
          });
        }
      }

      const callLogRef = db.collection('callLogs').doc();
      transaction.set(callLogRef, {
        callId: callLogRef.id,
        callType: 'outbound_confirmation',
        providerCallId: callId,
        appointmentId,
        bookingReference: bookingReference || aptData.bookingReference || '',
        outcome: normalizedOutcome,
        durationSeconds,
        language,
        retryCount,
        createdAt: admin.firestore.FieldValue.serverTimestamp(),
      });
    });

    return res.status(200).json({ success: true, processed: true });
  } catch (error: any) {
    return res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * 3. WAY 2 DISCOVERY: FETCH HOSPITALS, DOCTORS & TAKEN SLOTS FOR INBOUND AI VOICE AGENT
 */
app.get('/api/ai/availability', async (req: Request, res: Response) => {
  try {
    const { hospitalId, doctorId, slotDateKey } = req.query;

    const hospitalsSnap = await db.collection('hospitals').get();
    const doctorsSnap = await db.collection('doctors').get();
    const appointmentsSnap = await db.collection('appointments').get();

    const hospitals = hospitalsSnap.docs.map((d) => d.data());
    let doctors = doctorsSnap.docs.map((d) => d.data());

    if (typeof hospitalId === 'string' && hospitalId) {
      doctors = doctors.filter((d) => d.hospitalId === hospitalId || d.clinicId === hospitalId);
    }
    if (typeof doctorId === 'string' && doctorId) {
      doctors = doctors.filter((d) => d.doctorId === doctorId);
    }

    const blockedSlots = appointmentsSnap.docs
      .map((d) => d.data())
      .filter((a) => {
        if (['cancelled', 'declined', 'expired', 'completed'].includes(a.status)) return false;
        if (typeof doctorId === 'string' && doctorId && a.doctorId !== doctorId) return false;
        if (typeof slotDateKey === 'string' && slotDateKey && (a.slotDateKey || a.slotDate) !== slotDateKey) {
          return false;
        }
        return true;
      })
      .map((a) => ({
        doctorId: a.doctorId,
        slotDateKey: a.slotDateKey || a.slotDate,
        slotTime: a.slotTime,
        status: a.status,
      }));

    return res.status(200).json({
      success: true,
      hospitals,
      doctors,
      blockedSlots,
    });
  } catch (error: any) {
    return res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * 4. WAY 2: INBOUND AI VOICE APPOINTMENT BOOKING
 * Called by the Voice AI agent after collecting Hospital, Doctor, Date, Slot & Patient Details on the helpline call
 */
app.post('/api/ai/inbound-book', async (req: Request, res: Response) => {
  try {
    const {
      callId,
      hospitalId,
      hospitalName,
      doctorId,
      doctorName,
      doctorSpeciality,
      patientName,
      patientPhone,
      patientAge,
      patientGender,
      problemDesc,
      slotDate,
      slotDateKey,
      calendarDate,
      slotTime,
      feeAmount,
      preferredLanguage,
      durationSeconds,
    } = req.body;

    if (!doctorId || !slotTime || !patientName || !patientPhone) {
      return res.status(400).json({
        success: false,
        error: 'doctorId, slotTime, patientName, and patientPhone are required.',
      });
    }

    const effectiveDateKey = slotDateKey || slotDate || new Date().toISOString().slice(0, 10);
    const effectiveSlotId = `${doctorId}_${effectiveDateKey}_${slotTime}`;
    const slotRef = db.collection('slotInventory').doc(effectiveSlotId);
    const appointmentRef = db.collection('appointments').doc();
    const callLogRef = db.collection('callLogs').doc();

    const result = await db.runTransaction(async (transaction) => {
      const slotDoc = await transaction.get(slotRef);
      if (slotDoc.exists && (slotDoc.data()?.status === 'held' || slotDoc.data()?.status === 'confirmed')) {
        throw new Error('SLOT_UNAVAILABLE: This 10-minute slot is already held or booked.');
      }

      const bookingReference = `TS-VEM-${Math.floor(1000 + Math.random() * 9000)}`;
      const confirmedIso = new Date().toISOString();

      transaction.set(slotRef, {
        hospitalId: hospitalId || '',
        clinicId: hospitalId || '',
        doctorId,
        slotDate: slotDate || effectiveDateKey,
        slotDateKey: effectiveDateKey,
        slotTime,
        status: 'confirmed',
        appointmentId: appointmentRef.id,
        updatedAt: admin.firestore.FieldValue.serverTimestamp(),
      });

      transaction.set(appointmentRef, {
        appointmentId: appointmentRef.id,
        bookingReference,
        slotId: effectiveSlotId,
        patientName,
        patientPhone,
        bookedByPhone: patientPhone,
        patientAge: parseInt(String(patientAge || 30), 10) || 30,
        patientGender: patientGender || 'Male',
        hospitalId: hospitalId || '',
        clinicId: hospitalId || '',
        hospitalName: hospitalName || '',
        clinicName: hospitalName || '',
        doctorId,
        doctorName: doctorName || '',
        doctorSpeciality: doctorSpeciality || '',
        slotDate: slotDate || effectiveDateKey,
        slotDateKey: effectiveDateKey,
        calendarDate: calendarDate || '',
        slotTime,
        problemDesc: problemDesc || 'Booked via TRUESLOT Inbound AI Call',
        feeAmount: Number(feeAmount) || 0,
        paymentMode: 'hospital_counter',
        paymentStatus: 'unpaid',
        status: 'confirmed',
        bookingSource: 'inbound_ai_call',
        preferredLanguage: preferredLanguage || 'te',
        aiConfirmation: {
          provider: 'outpero_inbound_ai',
          providerCallId: callId || `op_inb_${Date.now()}`,
          language: preferredLanguage || 'te',
          outcome: 'confirmed',
          callDurationSeconds: Number(durationSeconds) || 45,
          confirmedAt: confirmedIso,
        },
        createdAt: confirmedIso,
      });

      transaction.set(callLogRef, {
        callId: callLogRef.id,
        callType: 'inbound_booking',
        providerCallId: callId || `op_inb_${Date.now()}`,
        appointmentId: appointmentRef.id,
        bookingReference,
        hospitalName: hospitalName || '',
        doctorName: doctorName || '',
        patientName,
        patientPhoneMasked: String(patientPhone).slice(0, 8) + '****',
        outcome: 'confirmed',
        durationSeconds: Number(durationSeconds) || 45,
        language: preferredLanguage === 'en' ? 'English' : 'Telugu',
        createdAt: admin.firestore.FieldValue.serverTimestamp(),
      });

      return { appointmentId: appointmentRef.id, bookingReference };
    });

    return res.status(200).json({
      success: true,
      message: 'Appointment booked and confirmed via TRUESLOT AI Voice Call.',
      data: result,
    });
  } catch (error: any) {
    return res.status(400).json({ success: false, error: error.message });
  }
});

export const api = functions.https.onRequest(app);

/**
 * 5. SCHEDULED CLEANUP OF EXPIRED SLOTS
 * Runs every 5 minutes to release holds whose 15 minutes expired
 */
export const releaseExpiredSlots = functions.pubsub
  .schedule('every 5 minutes')
  .onRun(async () => {
    const now = admin.firestore.Timestamp.now();
    const expiredHolds = await db
      .collection('slotInventory')
      .where('status', '==', 'held')
      .where('holdExpiresAt', '<', now)
      .get();

    const batch = db.batch();
    expiredHolds.forEach((doc) => {
      batch.update(doc.ref, {
        status: 'available',
        appointmentId: admin.firestore.FieldValue.delete(),
        holdExpiresAt: admin.firestore.FieldValue.delete(),
      });
    });

    await batch.commit();
    console.log(`Released ${expiredHolds.size} expired slots.`);
  });
