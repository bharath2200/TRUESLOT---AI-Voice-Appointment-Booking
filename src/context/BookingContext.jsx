import React, { createContext, useContext, useState, useEffect, useRef } from 'react';
import confetti from 'canvas-confetti';
import { generateDoctor10MinSlots, toLocalDateKey, isAppointmentBlockingSlot } from '../utils/slotHelper';
import { useAuth, getUnratedCompletedAppointment } from './AuthContext';
import {
  COLLECTIONS,
  DEFAULT_SEED_DOCTORS,
  DEFAULT_SEED_HOSPITALS,
  DEFAULT_SUBSCRIPTION_PLANS,
  subscribeToCollection,
  saveDocument,
  deleteDocument,
  clearFirestoreCollection,
  deleteHospitalFromFirestore,
  deleteDoctorFromFirestore,
  seedInitialFirestoreData,
  syncLocalStateToFirestore,
} from '../services/firestoreService';
import { triggerOutperoCall, getOutperoStatus, fetchServerOutperoStatus } from '../services/outperoService';

const BookingContext = createContext();

export const BookingProvider = ({ children }) => {
  const {
    authenticatedPatient,
    isPatientAuthenticated,
    authenticatedHospital,
    authenticatedStaff,
    currentRole,
    ROLES,
    openPatientAuthModal,
  } = useAuth();

  // Firebase status tracking
  const [firebaseStatus, setFirebaseStatus] = useState('connecting'); // 'connecting' | 'connected' | 'permission_denied' | 'error'
  const [firebaseError, setFirebaseError] = useState(null);
  const [isSyncing, setIsSyncing] = useState(false);
  const initialCheckDoneRef = useRef(false);

  // Doctors state (Admin creates Doctors)
  const [doctors, setDoctors] = useState(() => {
    try {
      const saved = localStorage.getItem('trueslot_doctors');
      if (saved !== null) {
        return JSON.parse(saved);
      }
    } catch {
      // Fallback
    }
    return [];
  });

  // Hospitals state (created when Admin assigns or adds doctor)
  const [hospitals, setHospitals] = useState(() => {
    try {
      const saved = localStorage.getItem('trueslot_hospitals');
      if (saved !== null) {
        return JSON.parse(saved);
      }
    } catch {
      // Fallback
    }
    return [];
  });

  const clinics = hospitals; // Alias for backward compatibility

  // Hospital Staff state
  const [hospitalStaff, setHospitalStaff] = useState(() => {
    try {
      const saved = localStorage.getItem('trueslot_hospital_staff');
      return saved !== null ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  // Appointments state
  const [appointments, setAppointments] = useState(() => {
    try {
      const saved = localStorage.getItem('trueslot_appointments');
      return saved !== null ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  // Call logs state
  const [callLogs, setCallLogs] = useState(() => {
    try {
      const saved = localStorage.getItem('trueslot_call_logs');
      return saved !== null ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  // Active AI Call Simulator Modal State
  const [activeAiCall, setActiveAiCall] = useState(null);
  const [outperoStatus, setOutperoStatus] = useState(() => getOutperoStatus());

  useEffect(() => {
    fetchServerOutperoStatus().then((status) => {
      if (status) setOutperoStatus(status);
    });
  }, []);

  // Active Booking Form Modal State (for booking directly from doctor cards)
  const [selectedDoctorForBooking, setSelectedDoctorForBooking] = useState(null);

  // Active Hospital Pass / Receipt Modal State
  const [activeReceiptAppointment, setActiveReceiptAppointment] = useState(null);

  // Forced Previous Hospital Rating Modal State
  const [pendingRatingPrompt, setPendingRatingPrompt] = useState(null);

  // Interactive AI Voice Appointment Booking Modal State (Way 2: AI books directly)
  const [isAiBookingModalOpen, setIsAiBookingModalOpen] = useState(false);

  // Settings
  const [systemPolicies, setSystemPolicies] = useState({
    holdTimeoutMinutes: 15,
    firstCallDelaySeconds: 15,
    retryDelayMinutes: 5,
    maxRetries: 3,
    aiCallingEnabled: true,
  });

  // Monetization Subscription Plans state (stored in Firebase Firestore)
  const [subscriptionPlans, setSubscriptionPlans] = useState(() => {
    try {
      const saved = localStorage.getItem('trueslot_subscription_plans');
      if (saved) return JSON.parse(saved);
    } catch { }
    return DEFAULT_SUBSCRIPTION_PLANS;
  });

  // Save changes to localStorage cache
  useEffect(() => {
    localStorage.setItem('trueslot_doctors', JSON.stringify(doctors));
  }, [doctors]);

  useEffect(() => {
    localStorage.setItem('trueslot_hospitals', JSON.stringify(hospitals));
  }, [hospitals]);

  useEffect(() => {
    localStorage.setItem('trueslot_hospital_staff', JSON.stringify(hospitalStaff));
  }, [hospitalStaff]);

  useEffect(() => {
    localStorage.setItem('trueslot_appointments', JSON.stringify(appointments));
  }, [appointments]);

  useEffect(() => {
    localStorage.setItem('trueslot_call_logs', JSON.stringify(callLogs));
  }, [callLogs]);

  useEffect(() => {
    localStorage.setItem('trueslot_subscription_plans', JSON.stringify(subscriptionPlans));
  }, [subscriptionPlans]);

  // Firestore Real-time Synchronization & Auto-Seeding
  useEffect(() => {
    let unsubHospitals = () => { };
    let unsubDoctors = () => { };
    let unsubAppointments = () => { };
    let unsubCallLogs = () => { };
    let unsubStaff = () => { };
    let unsubPlans = () => { };

    const handleFirestoreError = (err) => {
      console.warn('[Firebase TRUESLOT] Firestore sync notice:', err.message || err);
      if (err?.code === 'permission-denied' || String(err?.message).includes('Missing or insufficient permissions')) {
        setFirebaseStatus('permission_denied');
        setFirebaseError('Firestore rules block access. Please publish the read/write rule in Firebase Console.');
      } else {
        setFirebaseStatus('error');
        setFirebaseError(err.message || 'Firebase sync failed');
      }
    };

    try {
      // 1. Subscribe to Hospitals
      unsubHospitals = subscribeToCollection(
        COLLECTIONS.HOSPITALS,
        (items) => {
          setFirebaseStatus('connected');
          setFirebaseError(null);
          if (items) {
            setHospitals(items);
            try {
              localStorage.setItem('trueslot_hospitals', JSON.stringify(items));
            } catch { }
          }
        },
        handleFirestoreError
      );

      // 2. Subscribe to Doctors
      unsubDoctors = subscribeToCollection(
        COLLECTIONS.DOCTORS,
        (items) => {
          setFirebaseStatus('connected');
          setFirebaseError(null);
          if (items) {
            setDoctors(items);
            try {
              localStorage.setItem('trueslot_doctors', JSON.stringify(items));
            } catch {
              // ignore
            }
          }
        },
        handleFirestoreError
      );

      // 3. Subscribe to Appointments
      unsubAppointments = subscribeToCollection(
        COLLECTIONS.APPOINTMENTS,
        (items) => {
          setFirebaseStatus('connected');
          setFirebaseError(null);
          if (items) {
            // Sort by createdAt descending
            const sorted = [...items].sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));
            setAppointments(sorted);
            try {
              localStorage.setItem('trueslot_appointments', JSON.stringify(sorted));
            } catch { }
          }
        },
        handleFirestoreError
      );

      // 4. Subscribe to Call Logs
      unsubCallLogs = subscribeToCollection(
        COLLECTIONS.CALL_LOGS,
        (items) => {
          setFirebaseStatus('connected');
          setFirebaseError(null);
          if (items) {
            const sorted = [...items].sort((a, b) => new Date(b.callStartTime || 0) - new Date(a.callStartTime || 0));
            setCallLogs(sorted);
            try {
              localStorage.setItem('trueslot_call_logs', JSON.stringify(sorted));
            } catch { }
          }
        },
        handleFirestoreError
      );

      // 5. Subscribe to Hospital Staff
      unsubStaff = subscribeToCollection(
        COLLECTIONS.STAFF,
        (items) => {
          setFirebaseStatus('connected');
          setFirebaseError(null);
          if (items) {
            setHospitalStaff(items);
            try {
              localStorage.setItem('trueslot_hospital_staff', JSON.stringify(items));
            } catch { }
          }
        },
        handleFirestoreError
      );

      // 6. Subscribe to Subscription Plans (Firestore Cloud Sync)
      unsubPlans = subscribeToCollection(
        COLLECTIONS.PLANS,
        async (items) => {
          setFirebaseStatus('connected');
          setFirebaseError(null);
          if (items && items.length > 0) {
            setSubscriptionPlans(items);
            try {
              localStorage.setItem('trueslot_subscription_plans', JSON.stringify(items));
            } catch { }
          } else {
            // First time seeding default plans to Firestore collection
            try {
              for (const plan of DEFAULT_SUBSCRIPTION_PLANS) {
                await saveDocument(COLLECTIONS.PLANS, plan.planId, plan);
              }
            } catch (seedErr) {
              console.warn('[Firebase] Plans seeding note:', seedErr);
            }
          }
        },
        handleFirestoreError
      );
    } catch (err) {
      handleFirestoreError(err);
    }

    return () => {
      unsubHospitals();
      unsubDoctors();
      unsubAppointments();
      unsubCallLogs();
      unsubStaff();
      unsubPlans();
    };
  }, []);

  // Check and expire holds past timeout
  useEffect(() => {
    const interval = setInterval(() => {
      const now = Date.now();
      setAppointments(prev =>
        prev.map(apt => {
          if (apt.status === 'pending_ai_confirmation' && apt.holdExpiresAt && apt.holdExpiresAt < now) {
            const updated = {
              ...apt,
              status: 'expired',
              expiredReason: '15-minute confirmation hold window elapsed without patient confirmation.'
            };
            // Async sync to Firestore
            saveDocument(COLLECTIONS.APPOINTMENTS, updated.appointmentId, updated).catch(() => { });
            return updated;
          }
          return apt;
        })
      );
    }, 10000);
    return () => clearInterval(interval);
  }, []);

  /**
   * Sound effect generator using Web Audio API
   */
  const playRingtone = () => {
    try {
      const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(440, audioCtx.currentTime); // A4
      osc.frequency.setValueAtTime(480, audioCtx.currentTime + 0.2); // Dial tone
      gain.gain.setValueAtTime(0.1, audioCtx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + 0.8);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start();
      osc.stop(audioCtx.currentTime + 0.8);
    } catch {
      // AudioContext unavailable or blocked
    }
  };

  /**
   * Step 4: Create temporary booking and initiate TRUESLOT AI Confirmation Call
   * Saves directly to Firebase Firestore
   */
  const initiateBooking = async (bookingData) => {
    const bookingRef = `TS-VEM-${Math.floor(1000 + Math.random() * 9000)}`;
    const appointmentId = `apt-${Date.now()}`;
    const holdExpiresAt = Date.now() + systemPolicies.holdTimeoutMinutes * 60 * 1000;

    // Trigger Outpero AI Telecalling API with Live Key
    let outperoResult = null;
    try {
      outperoResult = await triggerOutperoCall({
        appointmentId,
        bookingReference: bookingRef,
        patientName: bookingData.patientName,
        patientPhone: bookingData.patientPhone,
        doctorName: bookingData.doctorName,
        hospitalName: bookingData.hospitalName || bookingData.clinicName,
        slotDate: bookingData.slotDate,
        slotTime: bookingData.slotTime,
        preferredLanguage: bookingData.preferredLanguage || 'te',
      });
      console.log('[Outpero AI] Telecalling initiated:', outperoResult);
    } catch (err) {
      console.warn('[Outpero AI] Call trigger notice:', err.message);
    }

    const bookingDateObj = new Date();
    if (bookingData.slotDate === 'Tomorrow') bookingDateObj.setDate(bookingDateObj.getDate() + 1);
    else if (bookingData.slotDate === 'Day After') bookingDateObj.setDate(bookingDateObj.getDate() + 2);
    const slotDateKey = bookingData.slotDateKey || toLocalDateKey(bookingDateObj);
    const calendarDate = bookingData.calendarDate || bookingDateObj.toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });

    const newAppointment = {
      appointmentId,
      bookingReference: bookingRef,
      userId: bookingData.userId || bookingData.patientId || null,
      bookedByName: bookingData.bookedByName || bookingData.patientName,
      bookedByPhone: bookingData.bookedByPhone || bookingData.patientPhone,
      patientId: bookingData.patientId || bookingData.userId || `pat-${Date.now()}`,
      patientName: bookingData.patientName,
      patientPhone: bookingData.patientPhone,
      patientAge: bookingData.patientAge,
      patientGender: bookingData.patientGender,
      hospitalId: bookingData.hospitalId || bookingData.clinicId,
      clinicId: bookingData.hospitalId || bookingData.clinicId,
      hospitalName: bookingData.hospitalName || bookingData.clinicName,
      clinicName: bookingData.hospitalName || bookingData.clinicName,
      hospitalAddress: bookingData.hospitalAddress || '',
      doctorId: bookingData.doctorId,
      doctorName: bookingData.doctorName,
      doctorSpeciality: bookingData.doctorSpeciality,
      doctorRoomNo: bookingData.doctorRoomNo || '',
      slotDate: bookingData.slotDate,
      slotDateKey,
      calendarDate,
      slotTime: bookingData.slotTime,
      problemDesc: bookingData.problemDesc,
      status: 'pending_ai_confirmation',
      bookingSource: bookingData.bookingSource || 'website',
      paymentMode: bookingData.paymentMode || 'hospital_counter',
      paymentStatus: bookingData.paymentMode === 'online' ? 'paid' : 'unpaid',
      feeAmount: bookingData.feeAmount,
      holdExpiresAt,
      preferredLanguage: bookingData.preferredLanguage || 'te',
      aiConfirmation: {
        provider: 'outpero_live',
        providerCallId: outperoResult?.callId || `op_live_${Math.random().toString(36).substring(2, 9)}`,
        language: bookingData.preferredLanguage || 'te',
        outcome: 'queued',
        callDurationSeconds: 0,
      },
      createdAt: new Date().toISOString(),
    };

    // Prepend to appointments
    setAppointments(prev => [newAppointment, ...prev]);

    // Save directly to Firebase Firestore collection 'appointments'
    try {
      await saveDocument(COLLECTIONS.APPOINTMENTS, newAppointment.appointmentId, newAppointment);
      console.log('[Firebase] Appointment saved to Firestore:', newAppointment.appointmentId);
    } catch (err) {
      console.warn('[Firebase] Saved to local state, Firestore write error:', err.message);
    }

    // Close booking modal
    setSelectedDoctorForBooking(null);

    // Launch TRUESLOT AI Phone Simulation Call Modal
    playRingtone();
    setActiveAiCall({
      appointment: newAppointment,
      callStartTime: Date.now(),
      status: 'ringing', // 'ringing', 'in_call', 'confirmed', 'declined'
      outperoCallId: newAppointment.aiConfirmation.providerCallId,
    });

    return newAppointment;
  };

  /**
   * Confirm appointment via AI or Manual Admin
   * Updates Firestore appointment and records call log in Firestore
   */
  const confirmAppointment = async (appointmentId) => {
    let updatedAppointment = null;

    setAppointments(prev =>
      prev.map(apt => {
        if (apt.appointmentId === appointmentId) {
          updatedAppointment = {
            ...apt,
            status: 'confirmed',
            holdExpiresAt: null,
            aiConfirmation: {
              ...apt.aiConfirmation,
              outcome: 'confirmed',
              callDurationSeconds: 38,
              confirmedAt: new Date().toISOString(),
            }
          };
          return updatedAppointment;
        }
        return apt;
      })
    );

    // Record Call Log
    const apt = updatedAppointment || appointments.find(a => a.appointmentId === appointmentId);
    if (apt) {
      const newLog = {
        callId: `call-${Date.now()}`,
        providerCallId: apt.aiConfirmation?.providerCallId || `trueslot-${Date.now()}`,
        appointmentId: apt.appointmentId,
        bookingReference: apt.bookingReference,
        hospitalName: apt.hospitalName || apt.clinicName,
        clinicName: apt.hospitalName || apt.clinicName,
        doctorName: apt.doctorName,
        patientPhoneMasked: (apt.patientPhone || '').slice(0, 8) + '****',
        patientName: apt.patientName,
        callStartTime: new Date().toISOString().replace('T', ' ').slice(0, 19),
        durationSeconds: 38,
        language: apt.preferredLanguage === 'te' ? 'Telugu' : 'English',
        outcome: 'confirmed',
        patientConfirmationStatus: 'Confirmed via TRUESLOT voice keypad (Key 1)',
        appointmentStatus: 'confirmed',
        retryCount: 0,
        estimatedCostPaise: 160,
        recordingUrl: 'https://trueslot.ai/recordings/verified-booking.mp3',
        followUpRequired: false,
      };
      setCallLogs(prev => [newLog, ...prev]);

      // Write to Firestore collections
      try {
        if (updatedAppointment) {
          await saveDocument(COLLECTIONS.APPOINTMENTS, updatedAppointment.appointmentId, updatedAppointment);
        }
        await saveDocument(COLLECTIONS.CALL_LOGS, newLog.callId, newLog);
      } catch (err) {
        console.warn('[Firebase] Firestore update warning:', err.message);
      }
    }

    // Trigger celebration confetti
    try {
      confetti({
        particleCount: 100,
        spread: 70,
        origin: { y: 0.6 }
      });
    } catch {
      // Ignored if confetti fails
    }
  };

  /**
   * Decline appointment
   */
  const declineAppointment = async (appointmentId) => {
    let updatedAppointment = null;

    setAppointments(prev =>
      prev.map(apt => {
        if (apt.appointmentId === appointmentId) {
          updatedAppointment = {
            ...apt,
            status: 'declined',
            holdExpiresAt: null,
            aiConfirmation: {
              ...apt.aiConfirmation,
              outcome: 'declined',
              callDurationSeconds: 24,
            }
          };
          return updatedAppointment;
        }
        return apt;
      })
    );

    const apt = updatedAppointment || appointments.find(a => a.appointmentId === appointmentId);
    if (apt) {
      const newLog = {
        callId: `call-${Date.now()}`,
        providerCallId: apt.aiConfirmation?.providerCallId || `trueslot-${Date.now()}`,
        appointmentId: apt.appointmentId,
        bookingReference: apt.bookingReference,
        hospitalName: apt.hospitalName || apt.clinicName,
        clinicName: apt.hospitalName || apt.clinicName,
        doctorName: apt.doctorName,
        patientPhoneMasked: (apt.patientPhone || '').slice(0, 8) + '****',
        patientName: apt.patientName,
        callStartTime: new Date().toISOString().replace('T', ' ').slice(0, 19),
        durationSeconds: 24,
        language: apt.preferredLanguage === 'te' ? 'Telugu' : 'English',
        outcome: 'declined',
        patientConfirmationStatus: 'Declined by patient during AI call (Key 3)',
        appointmentStatus: 'declined',
        retryCount: 0,
        estimatedCostPaise: 110,
        recordingUrl: 'https://trueslot.ai/recordings/declined-booking.mp3',
        followUpRequired: false,
      };
      setCallLogs(prev => [newLog, ...prev]);

      try {
        if (updatedAppointment) {
          await saveDocument(COLLECTIONS.APPOINTMENTS, updatedAppointment.appointmentId, updatedAppointment);
        }
        await saveDocument(COLLECTIONS.CALL_LOGS, newLog.callId, newLog);
      } catch (err) {
        console.warn('[Firebase] Firestore update warning:', err.message);
      }
    }
  };

  /**
   * Cancel Appointment by Patient or Doctor
   */
  const cancelAppointment = async (appointmentId) => {
    let updated = null;
    setAppointments(prev =>
      prev.map(apt => {
        if (apt.appointmentId === appointmentId) {
          updated = { ...apt, status: 'cancelled', holdExpiresAt: null };
          return updated;
        }
        return apt;
      })
    );

    if (updated) {
      try {
        await saveDocument(COLLECTIONS.APPOINTMENTS, updated.appointmentId, updated);
      } catch (err) {
        console.warn('[Firebase] Cancel appointment sync:', err.message);
      }
    }
  };

  /**
   * Mark Completed by Doctor
   */
  const markCompleted = async (appointmentId) => {
    let updated = null;
    setAppointments(prev =>
      prev.map(apt => {
        if (apt.appointmentId === appointmentId) {
          updated = { ...apt, status: 'completed', paymentStatus: 'paid' };
          return updated;
        }
        return apt;
      })
    );

    if (updated) {
      try {
        await saveDocument(COLLECTIONS.APPOINTMENTS, updated.appointmentId, updated);
      } catch (err) {
        console.warn('[Firebase] Mark completed sync:', err.message);
      }
    }
  };

  /**
   * Check-in patient by hospital staff
   */
  const checkInPatient = async (appointmentId) => {
    let updated = null;
    setAppointments(prev =>
      prev.map(apt => {
        if (apt.appointmentId === appointmentId) {
          updated = { ...apt, checkedIn: true, checkInTime: new Date().toLocaleTimeString() };
          return updated;
        }
        return apt;
      })
    );

    if (updated) {
      try {
        await saveDocument(COLLECTIONS.APPOINTMENTS, updated.appointmentId, updated);
      } catch (err) {
        console.warn('[Firebase] Check-in sync:', err.message);
      }
    }
  };

  /**
   * Admin Action: Add New Doctor
   * Requirement: Admin must add Hospital first.
   * Doctors can only be added to an existing registered hospital.
   * Maximum 5 doctors allowed per hospital.
   */
  const addDoctor = async (doctorData) => {
    if (!hospitals || hospitals.length === 0) {
      throw new Error('Initially doctors cannot be added without a registered hospital. Please add a Partner Hospital first.');
    }

    const docId = `doc-${Date.now()}`;
    const hospId = doctorData.hospitalId || doctorData.clinicId;
    const hospName = doctorData.hospitalName?.trim() || '';

    // Find the target hospital from already added hospitals
    const targetHospital = hospitals.find(h =>
      (hospId && (h.hospitalId === hospId || h.clinicId === hospId || h.id === hospId)) ||
      (hospName && h.name.toLowerCase() === hospName.toLowerCase())
    );

    if (!targetHospital) {
      throw new Error('Please select an existing registered hospital. Doctors cannot be added without a hospital.');
    }

    // Check maximum 5 doctors limit for this hospital
    const targetHospId = targetHospital.hospitalId || targetHospital.clinicId || targetHospital.id;
    const existingDoctorsForHospital = doctors.filter(d =>
      d.hospitalId === targetHospId ||
      d.clinicId === targetHospId ||
      d.hospitalName?.toLowerCase() === targetHospital.name.toLowerCase()
    );

    if (existingDoctorsForHospital.length >= 5) {
      throw new Error(`Hospital "${targetHospital.name}" has reached the maximum capacity of 5 doctors (5/5).`);
    }

    const assignedHospId = targetHospital.hospitalId || targetHospital.clinicId;
    const newDoc = {
      doctorId: docId,
      userId: `user-${docId}`,
      name: doctorData.name,
      nameTelugu: doctorData.nameTelugu || '',
      speciality: doctorData.speciality || 'General Medicine',
      specialityTelugu: doctorData.specialityTelugu || '',
      subSpeciality: doctorData.subSpeciality || '',
      qualifications: doctorData.qualifications || 'MBBS',
      experienceYears: parseInt(doctorData.experienceYears, 10) || 5,
      languages: doctorData.languages && doctorData.languages.length > 0 ? doctorData.languages : ['Telugu', 'English'],
      consultationFee: parseInt(doctorData.consultationFee, 10) || 300,
      consultationFeePaise: (parseInt(doctorData.consultationFee, 10) || 300) * 100,
      durationMinutes: 10, // Strictly max 10 mins per consultation
      rating: 5.0,
      reviewsCount: 0,
      avatar: doctorData.avatar || 'https://images.unsplash.com/photo-1622253692010-333f2da6031d?auto=format&fit=crop&w=400&q=80',
      hospitalId: assignedHospId,
      clinicId: assignedHospId,
      hospitalName: targetHospital.name,
      clinicName: targetHospital.name,
      hospitalAddress: `${targetHospital.address}, ${targetHospital.area || ''}`,
      clinicAddress: `${targetHospital.address}, ${targetHospital.area || ''}`,
      roomNo: doctorData.roomNo || 'OPD Room 101',
      phone: doctorData.phone || '+91 98480 00000',
      password: doctorData.password || '1234',
      email: doctorData.email || '',
      verificationStatus: 'verified',
      published: true,
      bio: doctorData.bio || 'Consultant Specialist at TRUESLOT.',
      availableDays: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
      morningShift: { start: '09:00 AM', end: '01:00 PM', enabled: true },
      afternoonShift: { start: '02:00 PM', end: '05:00 PM', enabled: true },
      eveningShift: { start: '05:30 PM', end: '09:30 PM', enabled: true },
      timing: '09:00 AM - 01:00 PM, 02:00 PM - 05:00 PM, 05:30 PM - 09:30 PM',
      maxAllotment: 60,
      onBreak: false,
      createdAt: new Date().toISOString(),
    };

    setDoctors(prev => {
      const next = [newDoc, ...prev];
      try {
        localStorage.setItem('trueslot_doctors', JSON.stringify(next));
      } catch (e) {
        console.warn('LocalStorage error saving doctor', e);
      }
      return next;
    });

    // Save Doctor to Firestore
    try {
      await saveDocument(COLLECTIONS.DOCTORS, newDoc.doctorId, newDoc);
      console.log('[Firebase] Doctor successfully created in Firestore:', newDoc.doctorId);
    } catch (err) {
      console.warn('[Firebase] Saved to local state, Firestore write error:', err.message);
    }

    return newDoc;
  };

  /**
   * Doctor Action: Doctor creates Hospital Staff for their hospital
   */
  const addHospitalStaff = async (staffData) => {
    const newStaff = {
      staffId: `staff-${Date.now()}`,
      name: staffData.name,
      role: staffData.role || 'Receptionist',
      phone: staffData.phone,
      password: staffData.password || '1234',
      hospitalId: staffData.hospitalId,
      hospitalName: staffData.hospitalName,
      createdByDoctorId: staffData.createdByDoctorId,
      createdByDoctorName: staffData.createdByDoctorName,
      createdAt: new Date().toISOString(),
    };
    setHospitalStaff(prev => [newStaff, ...prev]);

    // Save to Firestore
    try {
      await saveDocument(COLLECTIONS.STAFF, newStaff.staffId, newStaff);
    } catch (err) {
      console.warn('[Firebase] Save staff to Firestore:', err.message);
    }

    return newStaff;
  };

  /**
   * Delete Hospital Staff
   */
  const deleteHospitalStaff = async (staffId) => {
    setHospitalStaff(prev => prev.filter(s => s.staffId !== staffId));
    try {
      await deleteDocument(COLLECTIONS.STAFF, staffId);
    } catch (err) {
      console.warn('[Firebase] Delete staff from Firestore:', err.message);
    }
  };

  /**
   * Doctor Action: Doctor sets their own timings, shifts, and slot allotments
   */
  const updateDoctorTimings = async (doctorId, timingData) => {
    let updated = null;
    setDoctors(prev =>
      prev.map(doc => {
        if (doc.doctorId === doctorId) {
          const morning = timingData.morningShift !== undefined ? timingData.morningShift : doc.morningShift;
          const afternoon = timingData.afternoonShift !== undefined ? timingData.afternoonShift : doc.afternoonShift;
          const evening = timingData.eveningShift !== undefined ? timingData.eveningShift : doc.eveningShift;

          const parts = [];
          if (morning?.enabled && morning.start && morning.end) {
            parts.push(`${morning.start} - ${morning.end}`);
          }
          if (afternoon?.enabled && afternoon.start && afternoon.end) {
            parts.push(`${afternoon.start} - ${afternoon.end}`);
          }
          if (evening?.enabled && evening.start && evening.end) {
            parts.push(`${evening.start} - ${evening.end}`);
          }
          const formattedTiming = parts.length > 0 ? parts.join(', ') : 'By Appointment Only';

          updated = {
            ...doc,
            ...timingData,
            morningShift: morning,
            afternoonShift: afternoon,
            eveningShift: evening,
            durationMinutes: 10,
            timing: formattedTiming,
          };
          return updated;
        }
        return doc;
      })
    );

    if (updated) {
      try {
        await saveDocument(COLLECTIONS.DOCTORS, doctorId, updated);
      } catch (err) {
        console.warn('[Firebase] Update doctor timings in Firestore:', err.message);
      }
    }
  };

  /**
   * Admin Action: Update Doctor
   */
  const updateDoctor = async (doctorId, updatedData) => {
    let updatedDoc = null;
    setDoctors(prev => {
      const next = prev.map(doc => {
        if (doc.doctorId === doctorId || doc.id === doctorId) {
          updatedDoc = {
            ...doc,
            ...updatedData,
            doctorId: doc.doctorId || doctorId,
          };
          return updatedDoc;
        }
        return doc;
      });
      try {
        localStorage.setItem('trueslot_doctors', JSON.stringify(next));
      } catch { }
      return next;
    });

    if (updatedDoc) {
      try {
        await saveDocument(COLLECTIONS.DOCTORS, doctorId, updatedDoc);
      } catch (err) {
        console.warn('[Firebase] Update doctor in Firestore:', err.message);
      }
    }
    return updatedDoc;
  };

  /**
   * Delete Doctor (Admin cleanup)
   */
  const deleteDoctor = async (doctorId) => {
    setDoctors(prev => {
      const updated = prev.filter(d => d.doctorId !== doctorId && d.id !== doctorId);
      try {
        localStorage.setItem('trueslot_doctors', JSON.stringify(updated));
      } catch {
        // ignore
      }
      return updated;
    });

    try {
      await deleteDoctorFromFirestore(doctorId);
    } catch (err) {
      console.warn('[Firebase] Delete doctor error:', err.message);
    }
  };

  /**
   * Normalize a hospital rating to 1.0 - 5.0 (1 decimal)
   */
  const normalizeRatingValue = (val, fallback = 5.0) => {
    const parsed = parseFloat(val);
    if (Number.isNaN(parsed)) return fallback;
    const clamped = Math.min(5.0, Math.max(1.0, parsed));
    return Math.round(clamped * 10) / 10;
  };

  /**
   * Admin Action: Add Hospital
   */
  const addHospital = async (hospitalData) => {
    const hospId = hospitalData.hospitalId || `hosp-${Date.now()}`;
    const initialRating = normalizeRatingValue(hospitalData.rating, 5.0);
    const newHospital = {
      hospitalId: hospId,
      clinicId: hospId,
      name: hospitalData.name?.trim() || 'New Hospital',
      address: hospitalData.address?.trim() || '',
      area: hospitalData.area?.trim() || hospitalData.address?.split(',')[0] || 'Main Road',
      district: hospitalData.district?.trim() || 'Vemulawada',
      state: hospitalData.state?.trim() || 'Telangana',
      phone: hospitalData.phone?.trim() || '+91 8723 000000',
      rating: initialRating,
      adminBaseRating: initialRating,
      patientRatingsSum: 0,
      totalReviews: parseInt(hospitalData.totalReviews, 10) || 0,
      subscriptionPlan: hospitalData.subscriptionPlan || 'AI Receptionist',
      image: hospitalData.image?.trim() || 'https://images.unsplash.com/photo-1519494026892-80bbd2d6fd0d?auto=format&fit=crop&w=600&q=80',
      facilities: hospitalData.facilities && hospitalData.facilities.length > 0
        ? hospitalData.facilities
        : ['OPD Consultation', '10-Min Verified Slots', '24x7 Emergency Care'],
      verificationStatus: 'verified',
      published: true,
      createdAt: new Date().toISOString(),
    };

    setHospitals(prev => {
      const next = [...prev, newHospital];
      try {
        localStorage.setItem('trueslot_hospitals', JSON.stringify(next));
      } catch { }
      return next;
    });

    try {
      await saveDocument(COLLECTIONS.HOSPITALS, newHospital.hospitalId, newHospital);
    } catch (err) {
      console.warn('[Firebase] Save hospital to Firestore:', err.message);
    }

    return newHospital;
  };

  /**
   * Admin Action: Update Hospital
   */
  const updateHospital = async (hospitalId, updatedData) => {
    let updatedHosp = null;
    setHospitals(prev => {
      const next = prev.map(h => {
        if (h.hospitalId === hospitalId || h.clinicId === hospitalId) {
          const hasRatingChange =
            updatedData.rating !== undefined &&
            normalizeRatingValue(updatedData.rating, h.rating ?? 5.0) !== normalizeRatingValue(h.rating, 5.0);
          const nextRating =
            updatedData.rating !== undefined
              ? normalizeRatingValue(updatedData.rating, h.rating ?? 5.0)
              : h.rating ?? 5.0;

          updatedHosp = {
            ...h,
            ...updatedData,
            rating: nextRating,
            ...(hasRatingChange
              ? {
                  adminBaseRating: nextRating,
                  patientRatingsSum: 0,
                  totalReviews: 0,
                }
              : {}),
            hospitalId: h.hospitalId || hospitalId,
            clinicId: h.clinicId || hospitalId,
          };
          return updatedHosp;
        }
        return h;
      });
      try {
        localStorage.setItem('trueslot_hospitals', JSON.stringify(next));
      } catch { }
      return next;
    });

    // If hospital name or address changed, update linked doctors
    if (updatedData.name || updatedData.address || updatedData.area) {
      setDoctors(prev => {
        const next = prev.map(doc => {
          if (doc.hospitalId === hospitalId || doc.clinicId === hospitalId) {
            return {
              ...doc,
              ...(updatedData.name ? { hospitalName: updatedData.name, clinicName: updatedData.name } : {}),
              ...(updatedData.address ? { hospitalAddress: `${updatedData.address}, ${updatedData.area || ''}`, clinicAddress: `${updatedData.address}, ${updatedData.area || ''}` } : {}),
            };
          }
          return doc;
        });
        try {
          localStorage.setItem('trueslot_doctors', JSON.stringify(next));
        } catch { }
        return next;
      });
    }

    if (updatedHosp) {
      try {
        await saveDocument(COLLECTIONS.HOSPITALS, hospitalId, updatedHosp);
      } catch (err) {
        console.warn('[Firebase] Update hospital in Firestore:', err.message);
      }
    }
    return updatedHosp;
  };

  /**
   * Admin Action: Delete Hospital
   */
  const deleteHospital = async (hospitalId) => {
    setHospitals(prev => {
      const next = prev.filter(h => h.hospitalId !== hospitalId && h.clinicId !== hospitalId && h.id !== hospitalId);
      try {
        localStorage.setItem('trueslot_hospitals', JSON.stringify(next));
      } catch { }
      return next;
    });

    try {
      await deleteHospitalFromFirestore(hospitalId);
    } catch (err) {
      console.warn('[Firebase] Delete hospital error:', err.message);
    }
  };

  /**
   * Admin Action: Delete All Hospitals
   */
  const deleteAllHospitals = async () => {
    const toDelete = [...hospitals];
    setHospitals([]);
    try {
      localStorage.setItem('trueslot_hospitals', JSON.stringify([]));
    } catch { }

    try {
      await clearFirestoreCollection(COLLECTIONS.HOSPITALS);
      // Clean up legacy seed IDs
      for (const legacyId of ['hosp-apollo-vemulawada', 'hosp-sri-balaji-vemulawada', 'hosp-venkateshwara-sircilla']) {
        await deleteDocument(COLLECTIONS.HOSPITALS, legacyId).catch(() => { });
      }
      for (const hosp of toDelete) {
        const id = hosp.hospitalId || hosp.clinicId || hosp.id;
        if (id) {
          await deleteDocument(COLLECTIONS.HOSPITALS, id).catch(() => { });
        }
      }
    } catch (err) {
      console.warn('[Firebase] Delete all hospitals error:', err.message);
    }
  };

  /**
   * Admin Action: Delete All Doctors
   */
  const deleteAllDoctors = async () => {
    const toDelete = [...doctors];
    setDoctors([]);
    try {
      localStorage.setItem('trueslot_doctors', JSON.stringify([]));
    } catch { }

    try {
      await clearFirestoreCollection(COLLECTIONS.DOCTORS);
      // Clean up legacy seed IDs
      for (const legacyId of ['doc-rajesh-sharma', 'doc-sravani-pediatrician', 'doc-anand-ortho']) {
        await deleteDocument(COLLECTIONS.DOCTORS, legacyId).catch(() => { });
      }
      for (const docItem of toDelete) {
        const id = docItem.doctorId || docItem.id;
        if (id) {
          await deleteDocument(COLLECTIONS.DOCTORS, id).catch(() => { });
        }
      }
    } catch (err) {
      console.warn('[Firebase] Delete all doctors error:', err.message);
    }
  };

  /**
   * Admin Action: Completely Clear All Mock & Starter Data
   * Wipes hospitals, doctors, appointments, and call logs from both LocalStorage & Firestore
   */
  const clearAllMockData = async () => {
    setIsSyncing(true);
    setHospitals([]);
    setDoctors([]);
    setAppointments([]);
    setCallLogs([]);
    setHospitalStaff([]);

    try {
      localStorage.setItem('trueslot_hospitals', JSON.stringify([]));
      localStorage.setItem('trueslot_doctors', JSON.stringify([]));
      localStorage.setItem('trueslot_appointments', JSON.stringify([]));
      localStorage.setItem('trueslot_call_logs', JSON.stringify([]));
      localStorage.setItem('trueslot_hospital_staff', JSON.stringify([]));
    } catch { }

    try {
      await Promise.all([
        clearFirestoreCollection(COLLECTIONS.HOSPITALS),
        clearFirestoreCollection(COLLECTIONS.DOCTORS),
        clearFirestoreCollection(COLLECTIONS.APPOINTMENTS),
        clearFirestoreCollection(COLLECTIONS.CALL_LOGS),
        clearFirestoreCollection(COLLECTIONS.STAFF),
      ]);
      // Explicitly delete legacy IDs
      for (const legacyId of ['hosp-apollo-vemulawada', 'hosp-sri-balaji-vemulawada', 'hosp-venkateshwara-sircilla']) {
        await deleteDocument(COLLECTIONS.HOSPITALS, legacyId).catch(() => { });
      }
      for (const legacyId of ['doc-rajesh-sharma', 'doc-sravani-pediatrician', 'doc-anand-ortho']) {
        await deleteDocument(COLLECTIONS.DOCTORS, legacyId).catch(() => { });
      }
      return { success: true };
    } catch (err) {
      console.warn('[Firebase] Clear all mock data error:', err);
      return { success: false, error: err.message };
    } finally {
      setIsSyncing(false);
    }
  };

  /**
   * Manual push to sync all current local data into Firebase
   */
  const syncAllToFirebase = async () => {
    setIsSyncing(true);
    try {
      const count = await syncLocalStateToFirestore({
        doctors,
        hospitals,
        appointments,
        callLogs,
        hospitalStaff,
      });
      setFirebaseStatus('connected');
      setFirebaseError(null);
      return { success: true, count };
    } catch (err) {
      if (err?.code === 'permission-denied' || String(err?.message).includes('Missing or insufficient permissions')) {
        setFirebaseStatus('permission_denied');
        setFirebaseError('Firestore rules block access. Please publish the read/write rule in Firebase Console.');
      }
      throw err;
    } finally {
      setIsSyncing(false);
    }
  };

  /**
   * Seed Firebase with starter verified healthcare data
   */
  const seedFirebase = async () => {
    setIsSyncing(true);
    try {
      const res = await seedInitialFirestoreData();
      setFirebaseStatus('connected');
      setFirebaseError(null);
      return res;
    } catch (err) {
      if (err?.code === 'permission-denied' || String(err?.message).includes('Missing or insufficient permissions')) {
        setFirebaseStatus('permission_denied');
        setFirebaseError('Firestore rules block access. Please publish the read/write rule in Firebase Console.');
      }
      throw err;
    } finally {
      setIsSyncing(false);
    }
  };

  /**
   * Update a Subscription Monetization Plan in Firebase Firestore
   */
  const updateSubscriptionPlan = async (planId, planData) => {
    await saveDocument(COLLECTIONS.PLANS, planId, planData);
    setSubscriptionPlans(prev => {
      const exists = prev.some(p => p.planId === planId);
      const updated = exists
        ? prev.map(p => (p.planId === planId ? { ...p, ...planData } : p))
        : [...prev, { planId, ...planData }];
      try {
        localStorage.setItem('trueslot_subscription_plans', JSON.stringify(updated));
      } catch { }
      return updated;
    });
  };

  /**
   * Patient Action: Submit rating for a completed appointment & update Hospital's live rating
   */
  const submitHospitalRating = async (appointmentId, stars, reviewText = '') => {
    const cleanStars = Math.min(5, Math.max(1, Math.round(Number(stars) || 5)));
    const cleanReview = String(reviewText || '').trim();
    const ratedAt = new Date().toISOString();

    let ratedApt = null;
    const nextAppointments = appointments.map((apt) => {
      if (apt.appointmentId === appointmentId) {
        ratedApt = {
          ...apt,
          patientRating: cleanStars,
          patientReview: cleanReview,
          ratedAt,
        };
        return ratedApt;
      }
      return apt;
    });

    setAppointments(nextAppointments);
    try {
      localStorage.setItem('trueslot_appointments', JSON.stringify(nextAppointments));
    } catch { }

    if (ratedApt) {
      try {
        await saveDocument(COLLECTIONS.APPOINTMENTS, ratedApt.appointmentId, ratedApt);
      } catch (err) {
        console.warn('[Firebase] Rating save on appointment notice:', err.message);
      }

      // Update the target hospital's aggregate rating while preserving admin initial baseline
      let updatedHosp = null;
      const hospId = ratedApt.hospitalId || ratedApt.clinicId;
      const hospName = (ratedApt.hospitalName || ratedApt.clinicName || '').toLowerCase();

      setHospitals((prev) => {
        const next = prev.map((h) => {
          const matchesId = hospId && (h.hospitalId === hospId || h.clinicId === hospId);
          const matchesName = hospName && h.name?.toLowerCase() === hospName;
          if (matchesId || matchesName) {
            const base = normalizeRatingValue(h.adminBaseRating ?? h.rating, 5.0);
            const prevCount = parseInt(h.totalReviews, 10) || 0;
            const prevSum =
              typeof h.patientRatingsSum === 'number'
                ? h.patientRatingsSum
                : prevCount * normalizeRatingValue(h.rating, base);
            const nextCount = prevCount + 1;
            const nextSum = prevSum + cleanStars;
            const nextRating = normalizeRatingValue((base + nextSum) / (1 + nextCount), base);

            updatedHosp = {
              ...h,
              adminBaseRating: base,
              patientRatingsSum: nextSum,
              totalReviews: nextCount,
              rating: nextRating,
              lastRatedAt: ratedAt,
            };
            return updatedHosp;
          }
          return h;
        });
        try {
          localStorage.setItem('trueslot_hospitals', JSON.stringify(next));
        } catch { }
        return next;
      });

      if (updatedHosp) {
        const targetId = updatedHosp.hospitalId || updatedHosp.clinicId;
        try {
          await saveDocument(COLLECTIONS.HOSPITALS, targetId, updatedHosp);
        } catch (err) {
          console.warn('[Firebase] Rating save on hospital notice:', err.message);
        }
      }
    }

    // If we are inside the forced rating flow, check if any more unrated completed visits exist; otherwise continue booking
    if (pendingRatingPrompt) {
      const nextDoctor = pendingRatingPrompt.nextDoctor;
      const nextAiBooking = Boolean(pendingRatingPrompt.nextAiBooking);
      const remainingUnrated = getUnratedCompletedAppointment(nextAppointments, authenticatedPatient);
      if (remainingUnrated) {
        setPendingRatingPrompt({ appointment: remainingUnrated, nextDoctor, nextAiBooking });
      } else {
        setPendingRatingPrompt(null);
        if (nextDoctor) {
          setSelectedDoctorForBooking(nextDoctor);
        } else if (nextAiBooking) {
          setIsAiBookingModalOpen(true);
        }
      }
    }

    return ratedApt;
  };

  /**
   * Way 2: AI Appointment Booking (Patient calls AI Helpline / AI Voice Receptionist collects details & books directly)
   */
  const createAiVoiceBooking = async (bookingData) => {
    const bookingDateObj = new Date();
    if (bookingData.slotDate === 'Tomorrow') bookingDateObj.setDate(bookingDateObj.getDate() + 1);
    else if (bookingData.slotDate === 'Day After') bookingDateObj.setDate(bookingDateObj.getDate() + 2);
    const slotDateKey = bookingData.slotDateKey || toLocalDateKey(bookingDateObj);
    const calendarDate =
      bookingData.calendarDate ||
      bookingDateObj.toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      });

    // Guard against double booking
    const conflict = appointments.some(
      (a) =>
        (a.doctorId === bookingData.doctorId || a.doctorName === bookingData.doctorName) &&
        isAppointmentBlockingSlot(a, slotDateKey, bookingData.slotTime)
    );
    if (conflict) {
      throw new Error(`Slot ${bookingData.slotTime} on ${calendarDate} was just booked. Please select another slot.`);
    }

    const bookingRef = `TS-VEM-${Math.floor(1000 + Math.random() * 9000)}`;
    const appointmentId = `apt-${Date.now()}`;
    const providerCallId = `op_inb_${Math.random().toString(36).substring(2, 9)}`;
    const confirmedAt = new Date().toISOString();
    const durationSecs = bookingData.callDurationSeconds || 48;

    const newAppointment = {
      appointmentId,
      bookingReference: bookingRef,
      userId: bookingData.userId || bookingData.patientId || null,
      bookedByName: bookingData.bookedByName || bookingData.patientName,
      bookedByPhone: bookingData.bookedByPhone || bookingData.patientPhone,
      patientId: bookingData.patientId || bookingData.userId || `pat-${Date.now()}`,
      patientName: bookingData.patientName,
      patientPhone: bookingData.patientPhone,
      patientAge: bookingData.patientAge || 30,
      patientGender: bookingData.patientGender || 'Male',
      hospitalId: bookingData.hospitalId || bookingData.clinicId,
      clinicId: bookingData.hospitalId || bookingData.clinicId,
      hospitalName: bookingData.hospitalName || bookingData.clinicName,
      clinicName: bookingData.hospitalName || bookingData.clinicName,
      hospitalAddress: bookingData.hospitalAddress || '',
      doctorId: bookingData.doctorId,
      doctorName: bookingData.doctorName,
      doctorSpeciality: bookingData.doctorSpeciality,
      doctorRoomNo: bookingData.doctorRoomNo || '',
      slotDate: bookingData.slotDate,
      slotDateKey,
      calendarDate,
      slotTime: bookingData.slotTime,
      problemDesc: bookingData.problemDesc || 'Booked via TRUESLOT AI Voice Call',
      status: 'confirmed',
      bookingSource: 'ai_voice_booking',
      paymentMode: bookingData.paymentMode || 'hospital_counter',
      paymentStatus: bookingData.paymentMode === 'online' ? 'paid' : 'unpaid',
      feeAmount: bookingData.feeAmount,
      holdExpiresAt: null,
      preferredLanguage: bookingData.preferredLanguage || 'te',
      aiConfirmation: {
        provider: 'outpero_inbound_ai',
        providerCallId,
        language: bookingData.preferredLanguage || 'te',
        outcome: 'confirmed',
        callDurationSeconds: durationSecs,
        confirmedAt,
      },
      createdAt: confirmedAt,
    };

    const newLog = {
      callId: `call-${Date.now()}`,
      providerCallId,
      callType: 'inbound_booking',
      appointmentId: newAppointment.appointmentId,
      bookingReference: newAppointment.bookingReference,
      hospitalName: newAppointment.hospitalName,
      clinicName: newAppointment.clinicName,
      doctorName: newAppointment.doctorName,
      patientPhoneMasked: (newAppointment.patientPhone || '').slice(0, 8) + '****',
      patientName: newAppointment.patientName,
      callStartTime: confirmedAt.replace('T', ' ').slice(0, 19),
      durationSeconds: durationSecs,
      language: newAppointment.preferredLanguage === 'te' ? 'Telugu' : 'English',
      outcome: 'confirmed',
      patientConfirmationStatus: 'Booked & confirmed directly via AI Voice Receptionist',
      appointmentStatus: 'confirmed',
      retryCount: 0,
      estimatedCostPaise: 220,
      recordingUrl: 'https://trueslot.ai/recordings/inbound-ai-booking.mp3',
      followUpRequired: false,
    };

    setAppointments((prev) => [newAppointment, ...prev]);
    setCallLogs((prev) => [newLog, ...prev]);

    try {
      await saveDocument(COLLECTIONS.APPOINTMENTS, newAppointment.appointmentId, newAppointment);
      await saveDocument(COLLECTIONS.CALL_LOGS, newLog.callId, newLog);
    } catch (err) {
      console.warn('[Firebase] AI voice booking sync notice:', err.message);
    }

    try {
      confetti({
        particleCount: 100,
        spread: 70,
        origin: { y: 0.6 },
      });
    } catch {
      // Ignore confetti errors
    }

    return newAppointment;
  };

  /**
   * Open AI Voice Appointment Booking Modal with Patient Login + Forced Rating Gates
   */
  const openAiVoiceBooking = () => {
    if (!isPatientAuthenticated) {
      openPatientAuthModal({
        mode: 'login',
        pendingAiBooking: true,
        prompt: 'Sign in or create a patient account to book an appointment via TRUESLOT AI Voice Call and save your Hospital Pass.',
      });
      return;
    }

    const unratedCompleted = getUnratedCompletedAppointment(appointments, authenticatedPatient);
    if (unratedCompleted) {
      setPendingRatingPrompt({ appointment: unratedCompleted, nextDoctor: null, nextAiBooking: true });
      return;
    }

    setIsAiBookingModalOpen(true);
  };

  /**
   * Unified entry point for booking a doctor slot:
   * 1. Hospital staff walk-ins open BookingModal directly.
   * 2. Unauthenticated patients are prompted to sign in first.
   * 3. Returning patients with an unrated completed appointment must rate their previous hospital first.
   */
  const openDoctorBooking = (doctor, { isWalkIn = false } = {}) => {
    if (!doctor) return;

    const staffActive = Boolean(
      isWalkIn || ((authenticatedHospital || authenticatedStaff) && currentRole === ROLES.HOSPITAL_ADMIN)
    );
    if (staffActive) {
      setSelectedDoctorForBooking(doctor);
      return;
    }

    if (!isPatientAuthenticated) {
      openPatientAuthModal({ mode: 'login', pendingDoctor: doctor });
      return;
    }

    const unratedCompleted = getUnratedCompletedAppointment(appointments, authenticatedPatient);
    if (unratedCompleted) {
      setPendingRatingPrompt({ appointment: unratedCompleted, nextDoctor: doctor });
      return;
    }

    setSelectedDoctorForBooking(doctor);
  };

  return (
    <BookingContext.Provider
      value={{
        doctors,
        hospitals,
        clinics,
        addDoctor,
        updateDoctor,
        updateDoctorTimings,
        deleteDoctor,
        deleteAllDoctors,
        addHospital,
        updateHospital,
        deleteHospital,
        deleteAllHospitals,
        clearAllMockData,
        hospitalStaff,
        addHospitalStaff,
        deleteHospitalStaff,
        // Monetization Plans in Firebase Firestore
        subscriptionPlans,
        updateSubscriptionPlan,
        appointments,
        callLogs,
        activeAiCall,
        setActiveAiCall,
        selectedDoctorForBooking,
        setSelectedDoctorForBooking,
        openDoctorBooking,
        isAiBookingModalOpen,
        setIsAiBookingModalOpen,
        openAiVoiceBooking,
        createAiVoiceBooking,
        activeReceiptAppointment,
        setActiveReceiptAppointment,
        pendingRatingPrompt,
        setPendingRatingPrompt,
        submitHospitalRating,
        systemPolicies,
        setSystemPolicies,
        initiateBooking,
        confirmAppointment,
        declineAppointment,
        cancelAppointment,
        markCompleted,
        checkInPatient,
        playRingtone,
        // Firebase Cloud State
        firebaseStatus,
        firebaseError,
        isSyncing,
        syncAllToFirebase,
        seedFirebase,
        // Outpero AI Telecalling
        outperoStatus,
        triggerOutperoCall,
      }}
    >
      {children}
    </BookingContext.Provider>
  );
};

export const useBooking = () => useContext(BookingContext);
