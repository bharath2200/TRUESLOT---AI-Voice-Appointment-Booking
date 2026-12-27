import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { COLLECTIONS, subscribeToCollection, saveDocument } from '../services/firestoreService';

const ROLES = {
  PATIENT: 'patient',
  DOCTOR: 'doctor',
  HOSPITAL_ADMIN: 'hospital_admin',
  CLINIC_ADMIN: 'hospital_admin',
  PLATFORM_ADMIN: 'platform_admin',
};

const AuthContext = createContext();

/**
 * Normalize Indian phone numbers to last 10 digits for reliable matching
 */
export function normalizePhoneDigits(phone = '') {
  const digits = String(phone).replace(/\D+/g, '');
  if (digits.length >= 10) {
    return digits.slice(-10);
  }
  return digits;
}

/**
 * Check whether an appointment belongs to a signed-in patient
 */
export function doesAppointmentBelongToPatient(apt, patient) {
  if (!apt || !patient) return false;
  if (patient.patientId && (apt.userId === patient.patientId || apt.patientId === patient.patientId)) {
    return true;
  }
  const myPhone = normalizePhoneDigits(patient.phone);
  if (myPhone) {
    if (normalizePhoneDigits(apt.bookedByPhone) === myPhone) return true;
    if (normalizePhoneDigits(apt.patientPhone) === myPhone) return true;
  }
  return false;
}

/**
 * Return the most recent completed appointment for this patient that hasn't been rated yet
 */
export function getUnratedCompletedAppointment(appointments, patient) {
  if (!patient || !Array.isArray(appointments)) return null;
  return (
    appointments.find(
      (apt) =>
        doesAppointmentBelongToPatient(apt, patient) &&
        apt.status === 'completed' &&
        !(Number(apt.patientRating) >= 1)
    ) || null
  );
}

/**
 * Hash password with SHA-256 when Web Crypto is available, with deterministic fallback
 */
async function hashPassword(password) {
  const raw = `trueslot_v1_${String(password)}`;
  try {
    if (typeof window !== 'undefined' && window.crypto?.subtle) {
      const encoder = new TextEncoder();
      const data = encoder.encode(raw);
      const hashBuffer = await window.crypto.subtle.digest('SHA-256', data);
      const hashArray = Array.from(new Uint8Array(hashBuffer));
      return hashArray.map((b) => b.toString(16).padStart(2, '0')).join('');
    }
  } catch {
    // Fallback below
  }
  let hash = 0;
  for (let i = 0; i < raw.length; i += 1) {
    hash = ((hash << 5) - hash + raw.charCodeAt(i)) | 0;
  }
  return `fb_${Math.abs(hash).toString(16)}`;
}

export const AuthProvider = ({ children }) => {
  const [currentRole, setCurrentRole] = useState(ROLES.PATIENT);

  // Registered Patients directory (synced with Firestore 'patients' + localStorage)
  const [patients, setPatients] = useState(() => {
    try {
      const saved = localStorage.getItem('trueslot_patients');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  // Track authenticated Patient
  const [authenticatedPatient, setAuthenticatedPatient] = useState(() => {
    try {
      const saved = localStorage.getItem('trueslot_auth_patient');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  // Patient Auth Modal state
  const [patientAuthModal, setPatientAuthModal] = useState({
    isOpen: false,
    mode: 'login', // 'login' | 'register'
    prompt: '',
    pendingDoctor: null,
    pendingAiBooking: false,
    redirectTo: null,
  });

  // Track Admin Login state separately for security
  const [isAdminAuthenticated, setIsAdminAuthenticated] = useState(() => {
    return localStorage.getItem('trueslot_admin_auth') === 'true';
  });

  // Track specific authenticated Doctor
  const [authenticatedDoctor, setAuthenticatedDoctor] = useState(() => {
    try {
      const saved = localStorage.getItem('trueslot_auth_doctor');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  // Track specific authenticated Hospital Staff
  const [authenticatedStaff, setAuthenticatedStaff] = useState(() => {
    try {
      const saved = localStorage.getItem('trueslot_auth_staff');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  // Track specific authenticated Hospital
  const [authenticatedHospital, setAuthenticatedHospital] = useState(() => {
    try {
      const saved = localStorage.getItem('trueslot_auth_hospital');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  // Sync patients collection with Firestore
  useEffect(() => {
    let unsub = () => {};
    try {
      unsub = subscribeToCollection(
        COLLECTIONS.PATIENTS,
        (items) => {
          if (items && items.length > 0) {
            setPatients(items);
            try {
              localStorage.setItem('trueslot_patients', JSON.stringify(items));
            } catch {
              // ignore storage errors
            }
          }
        },
        () => {
          // Non-fatal: continue with localStorage cache
        }
      );
    } catch {
      // ignore
    }
    return () => unsub();
  }, []);

  // Computed user object based on active role
  const user = authenticatedDoctor && currentRole === ROLES.DOCTOR
    ? {
        uid: authenticatedDoctor.userId || authenticatedDoctor.doctorId,
        doctorId: authenticatedDoctor.doctorId,
        name: authenticatedDoctor.name,
        phone: authenticatedDoctor.phone,
        email: authenticatedDoctor.email,
        role: ROLES.DOCTOR,
        speciality: authenticatedDoctor.speciality,
        hospitalId: authenticatedDoctor.hospitalId,
        hospitalName: authenticatedDoctor.hospitalName,
      }
    : authenticatedStaff && (currentRole === ROLES.HOSPITAL_ADMIN || currentRole === ROLES.CLINIC_ADMIN)
    ? {
        uid: authenticatedStaff.staffId,
        name: authenticatedStaff.name,
        phone: authenticatedStaff.phone,
        role: ROLES.HOSPITAL_ADMIN,
        staffRole: authenticatedStaff.role,
        hospitalId: authenticatedStaff.hospitalId,
        hospitalName: authenticatedStaff.hospitalName,
      }
    : authenticatedHospital && (currentRole === ROLES.HOSPITAL_ADMIN || currentRole === ROLES.CLINIC_ADMIN)
    ? {
        uid: authenticatedHospital.hospitalId || authenticatedHospital.clinicId,
        name: authenticatedHospital.name,
        phone: authenticatedHospital.phone,
        role: ROLES.HOSPITAL_ADMIN,
        staffRole: 'Hospital Admin',
        hospitalId: authenticatedHospital.hospitalId,
        hospitalName: authenticatedHospital.name,
      }
    : authenticatedPatient
    ? {
        uid: authenticatedPatient.patientId,
        patientId: authenticatedPatient.patientId,
        name: authenticatedPatient.name,
        phone: authenticatedPatient.phone,
        email: authenticatedPatient.email || '',
        age: authenticatedPatient.age || '',
        gender: authenticatedPatient.gender || 'Male',
        role: ROLES.PATIENT,
        isAuthenticated: true,
      }
    : {
        uid: 'guest-patient',
        name: 'Patient Guest',
        role: ROLES.PATIENT,
        isAuthenticated: false,
      };

  const switchRole = (role) => {
    if (role === ROLES.DOCTOR) {
      setCurrentRole(ROLES.DOCTOR);
    } else if (role === ROLES.HOSPITAL_ADMIN || role === ROLES.CLINIC_ADMIN) {
      setCurrentRole(ROLES.HOSPITAL_ADMIN);
    } else {
      setCurrentRole(ROLES.PATIENT);
    }
  };

  const openPatientAuthModal = useCallback((options = {}) => {
    setPatientAuthModal({
      isOpen: true,
      mode: options.mode || 'login',
      prompt: options.prompt || '',
      pendingDoctor: options.pendingDoctor || null,
      pendingAiBooking: Boolean(options.pendingAiBooking),
      redirectTo: options.redirectTo || null,
    });
  }, []);

  const closePatientAuthModal = useCallback(() => {
    setPatientAuthModal((prev) => ({
      ...prev,
      isOpen: false,
      pendingDoctor: null,
      pendingAiBooking: false,
      redirectTo: null,
      prompt: '',
    }));
  }, []);

  const loginPatient = useCallback((patientData) => {
    const safeProfile = {
      patientId: patientData.patientId,
      name: patientData.name,
      phone: patientData.phone,
      email: patientData.email || '',
      age: patientData.age || '',
      gender: patientData.gender || 'Male',
      createdAt: patientData.createdAt || new Date().toISOString(),
    };
    setAuthenticatedPatient(safeProfile);
    try {
      localStorage.setItem('trueslot_auth_patient', JSON.stringify(safeProfile));
    } catch {
      // ignore
    }
    setCurrentRole(ROLES.PATIENT);
    return safeProfile;
  }, []);

  const registerPatient = useCallback(async ({ name, phone, email = '', age = '', gender = 'Male', password }) => {
    const cleanName = (name || '').trim();
    const phoneDigits = normalizePhoneDigits(phone);
    const cleanEmail = (email || '').trim().toLowerCase();

    if (!cleanName || cleanName.length < 2) {
      throw new Error('Please enter your full name.');
    }
    if (phoneDigits.length !== 10) {
      throw new Error('Please enter a valid 10-digit mobile number.');
    }
    if (!password || password.length < 4) {
      throw new Error('Password must be at least 4 characters.');
    }

    // Check existing account by phone or email
    const existing = patients.find((p) => {
      const pDigits = normalizePhoneDigits(p.phone);
      if (pDigits && pDigits === phoneDigits) return true;
      if (cleanEmail && p.email && p.email.toLowerCase() === cleanEmail) return true;
      return false;
    });

    if (existing) {
      throw new Error('An account with this mobile number or email already exists. Please Sign In instead.');
    }

    const passwordHash = await hashPassword(password);
    const patientId = `pat-${phoneDigits}-${Date.now().toString(36)}`;
    const newPatient = {
      patientId,
      name: cleanName,
      phone: phoneDigits,
      email: cleanEmail,
      age: age ? String(age).trim() : '',
      gender: gender || 'Male',
      passwordHash,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    setPatients((prev) => {
      const next = [newPatient, ...prev];
      try {
        localStorage.setItem('trueslot_patients', JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });

    try {
      await saveDocument(COLLECTIONS.PATIENTS, patientId, newPatient);
    } catch (err) {
      console.warn('[Firebase] Patient saved locally, Firestore sync notice:', err?.message);
    }

    return loginPatient(newPatient);
  }, [patients, loginPatient]);

  const loginPatientWithCredentials = useCallback(async ({ identifier, password }) => {
    const query = (identifier || '').trim();
    const rawPassword = password || '';

    if (!query) {
      throw new Error('Please enter your registered mobile number or email.');
    }
    if (!rawPassword) {
      throw new Error('Please enter your password.');
    }

    const qDigits = normalizePhoneDigits(query);
    const qLower = query.toLowerCase();

    const matched = patients.find((p) => {
      const pDigits = normalizePhoneDigits(p.phone);
      if (qDigits.length === 10 && pDigits === qDigits) return true;
      if (p.email && p.email.toLowerCase() === qLower) return true;
      return false;
    });

    if (!matched) {
      throw new Error('No patient account found with this mobile number or email. Please create an account first.');
    }

    const inputHash = await hashPassword(rawPassword);
    const valid = matched.passwordHash
      ? matched.passwordHash === inputHash
      : matched.password === rawPassword;

    if (!valid) {
      throw new Error('Incorrect password. Please try again.');
    }

    return loginPatient(matched);
  }, [patients, loginPatient]);

  const logoutPatient = useCallback(() => {
    setAuthenticatedPatient(null);
    try {
      localStorage.removeItem('trueslot_auth_patient');
    } catch {
      // ignore
    }
  }, []);

  const loginDoctor = (doctor) => {
    setAuthenticatedDoctor(doctor);
    localStorage.setItem('trueslot_auth_doctor', JSON.stringify(doctor));
    setCurrentRole(ROLES.DOCTOR);
  };

  const logoutDoctor = () => {
    setAuthenticatedDoctor(null);
    localStorage.removeItem('trueslot_auth_doctor');
    setCurrentRole(ROLES.PATIENT);
  };

  const loginStaff = (staff) => {
    setAuthenticatedStaff(staff);
    localStorage.setItem('trueslot_auth_staff', JSON.stringify(staff));
    setCurrentRole(ROLES.HOSPITAL_ADMIN);
  };

  const logoutStaff = () => {
    setAuthenticatedStaff(null);
    localStorage.removeItem('trueslot_auth_staff');
    setCurrentRole(ROLES.PATIENT);
  };

  const loginHospital = (hospital) => {
    setAuthenticatedHospital(hospital);
    localStorage.setItem('trueslot_auth_hospital', JSON.stringify(hospital));
    setCurrentRole(ROLES.HOSPITAL_ADMIN);
  };

  const logoutHospital = () => {
    setAuthenticatedHospital(null);
    localStorage.removeItem('trueslot_auth_hospital');
    setCurrentRole(ROLES.PATIENT);
  };

  const loginAdmin = () => {
    setIsAdminAuthenticated(true);
    localStorage.setItem('trueslot_admin_auth', 'true');
    setCurrentRole(ROLES.PLATFORM_ADMIN);
  };

  const logoutAdmin = () => {
    setIsAdminAuthenticated(false);
    localStorage.removeItem('trueslot_admin_auth');
    setCurrentRole(ROLES.PATIENT);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        currentRole,
        switchRole,
        ROLES,
        isAdminAuthenticated,
        loginAdmin,
        logoutAdmin,
        authenticatedPatient,
        isPatientAuthenticated: Boolean(authenticatedPatient),
        patients,
        registerPatient,
        loginPatientWithCredentials,
        loginPatient,
        logoutPatient,
        patientAuthModal,
        openPatientAuthModal,
        closePatientAuthModal,
        authenticatedDoctor,
        loginDoctor,
        logoutDoctor,
        authenticatedStaff,
        loginStaff,
        logoutStaff,
        authenticatedHospital,
        loginHospital,
        logoutHospital,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
