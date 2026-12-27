import {
  collection,
  doc,
  setDoc,
  getDocs,
  deleteDoc,
  onSnapshot,
} from 'firebase/firestore';
import { db } from './firebase';

export const COLLECTIONS = {
  HOSPITALS: 'hospitals',
  DOCTORS: 'doctors',
  APPOINTMENTS: 'appointments',
  CALL_LOGS: 'callLogs',
  STAFF: 'hospitalStaff',
  SLOTS: 'slotInventory',
  PLANS: 'subscriptionPlans',
  PATIENTS: 'patients',
};

// Default seed data for TRUESLOT (Empty - no auto-generated mock data)
export const DEFAULT_SEED_HOSPITALS = [];
export const DEFAULT_SEED_DOCTORS = [];

// Default subscription plans moved to Firebase Firestore
export const DEFAULT_SUBSCRIPTION_PLANS = [
  {
    planId: 'plan-starter',
    name: 'Starter',
    priceRupees: 499,
    pricePaise: 49900,
    billingInterval: 'month',
    features: [
      'Public Hospital & Doctor Directory Listing',
      'Basic Online Appointment Booking',
      'Direct Hospital Counter Payment Support',
      'Daily Booking Summary'
    ],
    callAllowanceMinutes: 0,
    badge: 'Popular for Community Hospitals',
  },
  {
    planId: 'plan-pro',
    name: 'Professional',
    priceRupees: 999,
    pricePaise: 99900,
    billingInterval: 'month',
    features: [
      'Everything in Starter',
      'Schedule, Leaves & Breaks Management',
      'Staff Access & Multi-Doctor Coordination',
      'WhatsApp & SMS Notifications',
      'Exportable Excel Reports'
    ],
    callAllowanceMinutes: 50,
    badge: 'Most Popular',
  },
  {
    planId: 'plan-ai',
    name: 'AI Receptionist',
    priceRupees: 1999,
    pricePaise: 199900,
    billingInterval: 'month',
    features: [
      'Everything in Professional',
      'TRUESLOT Automated AI Phone Confirmation',
      'Bilingual Telugu & English AI Telecalling',
      'Automatic Rescheduling & Cancellation Handling',
      '200 Dedicated AI Calling Minutes Included',
      'Priority Phone Support for Hospital'
    ],
    callAllowanceMinutes: 200,
    badge: 'Recommended for High Patient Volume',
  }
];

/**
 * Real-time listener for any Firestore collection
 */
export function subscribeToCollection(collectionName, onData, onError) {
  try {
    const colRef = collection(db, collectionName);
    const unsubscribe = onSnapshot(
      colRef,
      (snapshot) => {
        const items = [];
        snapshot.forEach((docSnap) => {
          items.push({ ...docSnap.data(), id: docSnap.id });
        });
        onData(items);
      },
      (err) => {
        console.warn(`[Firestore] Real-time listener error for "${collectionName}":`, err.message || err);
        if (onError) onError(err);
      }
    );
    return unsubscribe;
  } catch (err) {
    console.warn(`[Firestore] Failed to attach listener for "${collectionName}":`, err);
    if (onError) onError(err);
    return () => {};
  }
}

/**
 * Fetch collection once
 */
export async function fetchCollectionOnce(collectionName) {
  try {
    const colRef = collection(db, collectionName);
    const snapshot = await getDocs(colRef);
    const items = [];
    snapshot.forEach((docSnap) => {
      items.push({ ...docSnap.data(), id: docSnap.id });
    });
    return items;
  } catch (err) {
    console.warn(`[Firestore] Error fetching collection "${collectionName}":`, err);
    throw err;
  }
}

/**
 * Upsert single document to Firestore
 */
export async function saveDocument(collectionName, docId, data) {
  if (!docId) throw new Error('Missing docId for saveDocument');
  try {
    const docRef = doc(db, collectionName, String(docId));
    await setDoc(docRef, data, { merge: true });
    return true;
  } catch (err) {
    console.error(`[Firestore] Error saving document to ${collectionName}/${docId}:`, err);
    throw err;
  }
}

/**
 * Delete single document from Firestore
 */
export async function deleteDocument(collectionName, docId) {
  if (!docId) return;
  try {
    const docRef = doc(db, collectionName, String(docId));
    await deleteDoc(docRef);
    return true;
  } catch (err) {
    console.warn(`[Firestore] Error deleting document from ${collectionName}/${docId}:`, err);
    return false;
  }
}

/**
 * Clear all documents from a Firestore collection
 */
export async function clearFirestoreCollection(collectionName) {
  try {
    const colRef = collection(db, collectionName);
    const snapshot = await getDocs(colRef);
    const deletions = [];
    snapshot.forEach((docSnap) => {
      deletions.push(deleteDoc(docSnap.ref));
    });
    if (deletions.length > 0) {
      await Promise.all(deletions);
    }
    return snapshot.size;
  } catch (err) {
    console.warn(`[Firestore] Failed to clear collection "${collectionName}":`, err);
    return 0;
  }
}

/**
 * Thoroughly delete hospital from Firestore by checking both docId and data fields
 */
export async function deleteHospitalFromFirestore(hospitalId) {
  if (!hospitalId) return;
  try {
    await deleteDocument(COLLECTIONS.HOSPITALS, hospitalId);
    const colRef = collection(db, COLLECTIONS.HOSPITALS);
    const snapshot = await getDocs(colRef);
    const deletions = [];
    snapshot.forEach((docSnap) => {
      const data = docSnap.data();
      if (docSnap.id === hospitalId || data.hospitalId === hospitalId || data.clinicId === hospitalId) {
        deletions.push(deleteDoc(docSnap.ref));
      }
    });
    if (deletions.length > 0) {
      await Promise.all(deletions);
    }
    return true;
  } catch (err) {
    console.warn('[Firestore] Error deleting hospital from Firestore:', err);
    return false;
  }
}

/**
 * Thoroughly delete doctor from Firestore by checking docId and doctorId
 */
export async function deleteDoctorFromFirestore(doctorId) {
  if (!doctorId) return;
  try {
    await deleteDocument(COLLECTIONS.DOCTORS, doctorId);
    const colRef = collection(db, COLLECTIONS.DOCTORS);
    const snapshot = await getDocs(colRef);
    const deletions = [];
    snapshot.forEach((docSnap) => {
      const data = docSnap.data();
      if (docSnap.id === doctorId || data.doctorId === doctorId) {
        deletions.push(deleteDoc(docSnap.ref));
      }
    });
    if (deletions.length > 0) {
      await Promise.all(deletions);
    }
    return true;
  } catch (err) {
    console.warn('[Firestore] Error deleting doctor from Firestore:', err);
    return false;
  }
}

/**
 * Seed starter verified data to Firestore so data exists in Firebase Console immediately
 */
export async function seedInitialFirestoreData() {
  const results = { hospitals: 0, doctors: 0 };
  
  // 1. Seed hospitals
  for (const hospital of DEFAULT_SEED_HOSPITALS) {
    const id = hospital.hospitalId;
    await saveDocument(COLLECTIONS.HOSPITALS, id, hospital);
    results.hospitals += 1;
  }

  // 2. Seed doctors
  for (const doctor of DEFAULT_SEED_DOCTORS) {
    const id = doctor.doctorId;
    await saveDocument(COLLECTIONS.DOCTORS, id, doctor);
    results.doctors += 1;
  }

  return results;
}

/**
 * Push all current local state to Firestore collections
 */
export async function syncLocalStateToFirestore(data) {
  const { doctors = [], hospitals = [], appointments = [], callLogs = [], hospitalStaff = [] } = data;
  let synced = 0;

  for (const hosp of hospitals) {
    const id = hosp.hospitalId || hosp.clinicId;
    if (id) {
      await saveDocument(COLLECTIONS.HOSPITALS, id, hosp);
      synced += 1;
    }
  }

  for (const docItem of doctors) {
    if (docItem.doctorId) {
      await saveDocument(COLLECTIONS.DOCTORS, docItem.doctorId, docItem);
      synced += 1;
    }
  }

  for (const apt of appointments) {
    if (apt.appointmentId) {
      await saveDocument(COLLECTIONS.APPOINTMENTS, apt.appointmentId, apt);
      synced += 1;
    }
  }

  for (const log of callLogs) {
    if (log.callId) {
      await saveDocument(COLLECTIONS.CALL_LOGS, log.callId, log);
      synced += 1;
    }
  }

  for (const staff of hospitalStaff) {
    if (staff.staffId) {
      await saveDocument(COLLECTIONS.STAFF, staff.staffId, staff);
      synced += 1;
    }
  }

  return synced;
}
