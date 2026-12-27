import { initializeApp, getApps, getApp } from 'firebase/app';
import {
  getFirestore,
  collection,
  doc,
  getDoc,
  getDocs,
  runTransaction,
  query,
  where,
  deleteField,
} from 'firebase/firestore';

const firebaseConfig = {
  apiKey: process.env.VITE_FIREBASE_API_KEY || process.env.FIREBASE_API_KEY || 'AIzaSyDqZ2NL6EkN1DTOWSORc8a7_t336gwjJLE',
  authDomain: process.env.VITE_FIREBASE_AUTH_DOMAIN || 'medqueue-237c8.firebaseapp.com',
  projectId: process.env.VITE_FIREBASE_PROJECT_ID || process.env.FIREBASE_PROJECT_ID || 'medqueue-237c8',
  storageBucket: process.env.VITE_FIREBASE_STORAGE_BUCKET || 'medqueue-237c8.firebasestorage.app',
  messagingSenderId: process.env.VITE_FIREBASE_MESSAGING_SENDER_ID || '652156512135',
  appId: process.env.VITE_FIREBASE_APP_ID || '1:652156512135:web:4c72676418badb74fc1522',
};

const app = !getApps().length ? initializeApp(firebaseConfig) : getApp();
const db = getFirestore(app);

function normalizePhone10(phone = '') {
  const digits = String(phone).replace(/\D+/g, '');
  return digits.length >= 10 ? digits.slice(-10) : digits;
}

async function readJsonBody(req) {
  if (req.body && typeof req.body === 'object') return req.body;
  if (typeof req.body === 'string') {
    try {
      return JSON.parse(req.body);
    } catch {
      return {};
    }
  }
  const chunks = [];
  for await (const chunk of req) {
    chunks.push(typeof chunk === 'string' ? Buffer.from(chunk) : chunk);
  }
  const raw = Buffer.concat(chunks).toString('utf8').trim();
  if (!raw) return {};
  try {
    return JSON.parse(raw);
  } catch {
    return {};
  }
}

function getRoutePath(req) {
  if (Array.isArray(req.query?.route) && req.query.route.length > 0) {
    return '/' + req.query.route.join('/');
  }
  const cleanUrl = String(req.url || '/').split('?')[0];
  return cleanUrl.replace(/^\/api(?=\/|$)/, '') || '/';
}

async function dispatchOutperoOutboundCall(payload) {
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
        const data = await resp.json().catch(() => ({}));
        return { dispatched: true, provider: 'outpero_lead_intake', data };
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
        const data = await resp.json().catch(() => ({}));
        return { dispatched: true, provider: 'outpero_api', data };
      }
    }
  } catch (err) {
    console.warn('[Outpero] Dispatch notice:', err?.message || err);
  }
  return { dispatched: false };
}

async function resolveAppointmentRef(body, customFields) {
  const appointmentId =
    body.appointmentId || body.appointment_id || customFields.appointmentId || customFields.appointment_id;
  if (appointmentId) {
    const ref = doc(db, 'appointments', String(appointmentId));
    const snap = await getDoc(ref);
    if (snap.exists()) return ref;
  }

  const bookingReference =
    body.bookingReference || body.booking_reference || customFields.bookingReference || customFields.booking_reference;
  if (bookingReference) {
    const q = query(collection(db, 'appointments'), where('bookingReference', '==', String(bookingReference)));
    const snap = await getDocs(q);
    if (!snap.empty) {
      return snap.docs[0].ref;
    }
  }

  const callerPhone = normalizePhone10(
    body.phone || body.patientPhone || body.to || body.from || body.lead?.phone || ''
  );
  if (callerPhone.length === 10) {
    const allPendingSnap = await getDocs(
      query(collection(db, 'appointments'), where('status', '==', 'pending_ai_confirmation'))
    );
    const matching = allPendingSnap.docs
      .filter((d) => {
        const data = d.data();
        return (
          normalizePhone10(data.patientPhone) === callerPhone ||
          normalizePhone10(data.bookedByPhone) === callerPhone
        );
      })
      .sort((a, b) => new Date(b.data().createdAt || 0) - new Date(a.data().createdAt || 0));
    if (matching.length > 0) {
      return matching[0].ref;
    }
  }

  return null;
}

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader(
    'Access-Control-Allow-Headers',
    'Content-Type, Authorization, X-Outpero-Signature, X-Outpero-Lead-Secret'
  );

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  const routePath = getRoutePath(req);

  try {
    // 1. Health Check
    if (req.method === 'GET' && (routePath === '/' || routePath === '/health')) {
      const outperoConfigured = Boolean(
        process.env.OUTPERO_LEAD_INTAKE_URL || process.env.OUTPERO_API_KEY
      );
      const outperoMode = process.env.OUTPERO_LEAD_INTAKE_URL
        ? 'lead_intake'
        : process.env.OUTPERO_API_KEY
          ? 'api_key'
          : 'unconfigured';

      return res.status(200).json({
        success: true,
        service: 'TRUESLOT Serverless API (Free Spark + Vercel)',
        projectId: firebaseConfig.projectId,
        outperoConfigured,
        outperoMode,
        endpoints: [
          'GET /api/health',
          'POST /api/outpero/trigger',
          'POST /api/bookings/hold',
          'POST /api/webhooks/outpero',
          'GET /api/ai/availability',
          'POST /api/ai/inbound-book',
        ],
      });
    }

    // 2. Server-side proxy to trigger Outpero Instant Lead Call
    if (req.method === 'POST' && routePath === '/outpero/trigger') {
      const body = await readJsonBody(req);
      const result = await dispatchOutperoOutboundCall(body);
      return res.status(200).json({
        success: true,
        callId: result?.data?.callId || result?.data?.id || `op_live_${Date.now()}`,
        dispatched: Boolean(result?.dispatched),
      });
    }

    // 3. Way 1: Atomic Slot Hold + Outbound AI Call Trigger
    if (req.method === 'POST' && routePath === '/bookings/hold') {
      const body = await readJsonBody(req);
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
      } = body;

      if (!doctorId || !slotTime || !patientName || !patientPhone) {
        return res.status(400).json({
          success: false,
          error: 'doctorId, slotTime, patientName, and patientPhone are required.',
        });
      }

      const effectiveHospId = hospitalId || clinicId || '';
      const effectiveDateKey = slotDateKey || slotDate || new Date().toISOString().slice(0, 10);
      const effectiveSlotId = slotId || `${doctorId}_${effectiveDateKey}_${slotTime}`;
      const slotRef = doc(db, 'slotInventory', effectiveSlotId);
      const appointmentId = `apt-${Date.now()}`;
      const appointmentRef = doc(db, 'appointments', appointmentId);
      const holdExpiresAt = Date.now() + 15 * 60 * 1000;
      const bookingReference = `TS-VEM-${Math.floor(1000 + Math.random() * 9000)}`;

      await runTransaction(db, async (transaction) => {
        const slotDoc = await transaction.get(slotRef);
        if (slotDoc.exists()) {
          const s = slotDoc.data();
          if (s.status === 'confirmed') {
            throw new Error('SLOT_BOOKED: This slot is already booked.');
          }
          if (s.status === 'held' && s.holdExpiresAt && s.holdExpiresAt > Date.now()) {
            throw new Error('SLOT_ALREADY_HELD: Another patient is currently holding this slot.');
          }
        }

        transaction.set(slotRef, {
          hospitalId: effectiveHospId,
          clinicId: effectiveHospId,
          doctorId,
          slotDate: slotDate || effectiveDateKey,
          slotDateKey: effectiveDateKey,
          slotTime,
          status: 'held',
          holdExpiresAt,
          appointmentId,
          updatedAt: new Date().toISOString(),
        });

        transaction.set(appointmentRef, {
          appointmentId,
          bookingReference,
          slotId: effectiveSlotId,
          patientId: patientId || `pat-${Date.now()}`,
          patientName,
          patientPhone,
          bookedByPhone: patientPhone,
          hospitalId: effectiveHospId,
          clinicId: effectiveHospId,
          hospitalName: hospitalName || '',
          clinicName: hospitalName || '',
          doctorId,
          doctorName: doctorName || '',
          slotDate: slotDate || effectiveDateKey,
          slotDateKey: effectiveDateKey,
          calendarDate: calendarDate || '',
          slotTime,
          status: 'pending_ai_confirmation',
          bookingSource: 'website',
          holdExpiresAt,
          preferredLanguage: preferredLanguage || 'te',
          createdAt: new Date().toISOString(),
        });
      });

      await dispatchOutperoOutboundCall({
        appointmentId,
        bookingReference,
        patientName,
        patientPhone,
        doctorName,
        hospitalName,
        slotDate: slotDate || effectiveDateKey,
        slotTime,
        preferredLanguage,
      });

      return res.status(200).json({
        success: true,
        message: 'Slot held for 15 minutes pending Outpero AI confirmation call.',
        data: { appointmentId, bookingReference },
      });
    }

    // 4. Way 1: Outpero Post-Call Webhook
    if (req.method === 'POST' && routePath === '/webhooks/outpero') {
      const signature = req.headers['x-outpero-signature'];
      const webhookSecret = process.env.OUTPERO_WEBHOOK_SECRET;
      if (webhookSecret && signature !== webhookSecret) {
        return res.status(401).json({ success: false, error: 'INVALID_WEBHOOK_SIGNATURE' });
      }

      const body = await readJsonBody(req);
      const customFields = body.custom_fields || body.lead?.custom_fields || body.variables || {};
      const capturedFields = body.captured_fields || body.capturedFields || body;

      const callId = body.callId || body.call_id || `op_${Date.now()}`;
      const durationSeconds = Number(body.durationSeconds || body.duration_seconds || 0) || 0;
      const language = body.language || 'te';
      const retryCount = Number(body.retryCount || 0) || 0;

      const rawStatus = String(
        body.callOutcome ||
          capturedFields.confirmation_status ||
          body.confirmation_status ||
          body.outcome ||
          ''
      )
        .trim()
        .toLowerCase();

      const normalizedOutcome =
        rawStatus === 'confirmed' || rawStatus === 'qualified'
          ? 'confirmed'
          : rawStatus === 'declined' || rawStatus === 'not interested' || rawStatus === 'not_interested'
            ? 'declined'
            : 'no_answer';

      const aptRef = await resolveAppointmentRef(body, customFields);
      if (!aptRef) {
        return res.status(200).json({
          success: true,
          processed: false,
          note: 'Webhook received, no matching pending appointment found.',
        });
      }

      await runTransaction(db, async (transaction) => {
        const aptDoc = await transaction.get(aptRef);
        if (!aptDoc.exists()) {
          throw new Error('APPOINTMENT_NOT_FOUND');
        }
        const aptData = aptDoc.data();
        if (aptData.status === 'confirmed' || aptData.status === 'declined') {
          return;
        }

        const nowIso = new Date().toISOString();
        if (normalizedOutcome === 'confirmed') {
          transaction.update(aptRef, {
            status: 'confirmed',
            holdExpiresAt: deleteField(),
            'aiConfirmation.outcome': 'confirmed',
            'aiConfirmation.providerCallId': callId,
            'aiConfirmation.callDurationSeconds': durationSeconds,
            'aiConfirmation.confirmedAt': nowIso,
            updatedAt: nowIso,
          });
          if (aptData.slotId) {
            transaction.update(doc(db, 'slotInventory', aptData.slotId), {
              status: 'confirmed',
              holdExpiresAt: deleteField(),
            });
          }
        } else if (normalizedOutcome === 'declined') {
          transaction.update(aptRef, {
            status: 'declined',
            holdExpiresAt: deleteField(),
            'aiConfirmation.outcome': 'declined',
            'aiConfirmation.providerCallId': callId,
            updatedAt: nowIso,
          });
          if (aptData.slotId) {
            transaction.update(doc(db, 'slotInventory', aptData.slotId), {
              status: 'available',
              appointmentId: deleteField(),
              holdExpiresAt: deleteField(),
            });
          }
        }

        const callLogId = `call-${Date.now()}`;
        transaction.set(doc(db, 'callLogs', callLogId), {
          callId: callLogId,
          callType: 'outbound_confirmation',
          providerCallId: callId,
          appointmentId: aptData.appointmentId || aptRef.id,
          bookingReference: aptData.bookingReference || '',
          hospitalName: aptData.hospitalName || aptData.clinicName || '',
          doctorName: aptData.doctorName || '',
          patientName: aptData.patientName || '',
          patientPhoneMasked: String(aptData.patientPhone || '').slice(0, 8) + '****',
          callStartTime: nowIso.replace('T', ' ').slice(0, 19),
          outcome: normalizedOutcome,
          durationSeconds,
          language: language === 'en' ? 'English' : 'Telugu',
          retryCount,
          estimatedCostPaise: normalizedOutcome === 'confirmed' ? 160 : 110,
          createdAt: nowIso,
        });
      });

      return res.status(200).json({ success: true, processed: true, outcome: normalizedOutcome });
    }

    // 5. Way 2 Discovery: Availability for Inbound AI Voice Agent
    if (req.method === 'GET' && routePath === '/ai/availability') {
      const { hospitalId, doctorId, slotDateKey } = req.query || {};
      const [hospitalsSnap, doctorsSnap, appointmentsSnap] = await Promise.all([
        getDocs(collection(db, 'hospitals')),
        getDocs(collection(db, 'doctors')),
        getDocs(collection(db, 'appointments')),
      ]);

      const hospitals = hospitalsSnap.docs.map((d) => d.data());
      let doctors = doctorsSnap.docs.map((d) => d.data());
      if (typeof hospitalId === 'string' && hospitalId) {
        doctors = doctors.filter((d) => d.hospitalId === hospitalId || d.clinicId === hospitalId);
      }
      if (typeof doctorId === 'string' && doctorId) {
        doctors = doctors.filter((d) => d.doctorId === doctorId);
      }

      const nowMs = Date.now();
      const blockedSlots = appointmentsSnap.docs
        .map((d) => d.data())
        .filter((a) => {
          if (['cancelled', 'declined', 'expired', 'completed'].includes(a.status)) return false;
          if (a.status === 'pending_ai_confirmation' && a.holdExpiresAt && a.holdExpiresAt < nowMs) {
            return false;
          }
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

      return res.status(200).json({ success: true, hospitals, doctors, blockedSlots });
    }

    // 6. Way 2: Inbound AI Voice Appointment Booking
    if (req.method === 'POST' && routePath === '/ai/inbound-book') {
      const body = await readJsonBody(req);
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
      } = body;

      if (!doctorId || !slotTime || !patientName || !patientPhone) {
        return res.status(400).json({
          success: false,
          error: 'doctorId, slotTime, patientName, and patientPhone are required.',
        });
      }

      const effectiveDateKey = slotDateKey || slotDate || new Date().toISOString().slice(0, 10);
      const effectiveSlotId = `${doctorId}_${effectiveDateKey}_${slotTime}`;
      const slotRef = doc(db, 'slotInventory', effectiveSlotId);
      const appointmentId = `apt-${Date.now()}`;
      const appointmentRef = doc(db, 'appointments', appointmentId);
      const callLogId = `call-${Date.now()}`;
      const callLogRef = doc(db, 'callLogs', callLogId);
      const bookingReference = `TS-VEM-${Math.floor(1000 + Math.random() * 9000)}`;
      const confirmedIso = new Date().toISOString();

      await runTransaction(db, async (transaction) => {
        const slotDoc = await transaction.get(slotRef);
        if (slotDoc.exists()) {
          const s = slotDoc.data();
          if (s.status === 'confirmed' || (s.status === 'held' && s.holdExpiresAt && s.holdExpiresAt > Date.now())) {
            throw new Error('SLOT_UNAVAILABLE: This 10-minute slot is already held or booked.');
          }
        }

        transaction.set(slotRef, {
          hospitalId: hospitalId || '',
          clinicId: hospitalId || '',
          doctorId,
          slotDate: slotDate || effectiveDateKey,
          slotDateKey: effectiveDateKey,
          slotTime,
          status: 'confirmed',
          appointmentId,
          updatedAt: confirmedIso,
        });

        transaction.set(appointmentRef, {
          appointmentId,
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
          callId: callLogId,
          callType: 'inbound_booking',
          providerCallId: callId || `op_inb_${Date.now()}`,
          appointmentId,
          bookingReference,
          hospitalName: hospitalName || '',
          doctorName: doctorName || '',
          patientName,
          patientPhoneMasked: String(patientPhone).slice(0, 8) + '****',
          callStartTime: confirmedIso.replace('T', ' ').slice(0, 19),
          outcome: 'confirmed',
          durationSeconds: Number(durationSeconds) || 45,
          language: preferredLanguage === 'en' ? 'English' : 'Telugu',
          estimatedCostPaise: 220,
          createdAt: confirmedIso,
        });
      });

      return res.status(200).json({
        success: true,
        message: 'Appointment booked and confirmed via TRUESLOT AI Voice Call.',
        data: { appointmentId, bookingReference },
      });
    }

    return res.status(404).json({ success: false, error: `Route not found: ${routePath}` });
  } catch (error) {
    return res.status(400).json({ success: false, error: error?.message || 'Request failed' });
  }
}
