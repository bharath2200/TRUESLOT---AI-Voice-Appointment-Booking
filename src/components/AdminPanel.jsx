import React, { useState } from 'react';
import {
  LayoutDashboard, UserPlus, Users, Calendar, PhoneCall, Building2,
  CreditCard, Settings, FileSpreadsheet, Download, LogOut, CheckCircle2,
  XCircle, Clock, AlertTriangle, Search, Sparkles, ExternalLink, ArrowRight,
  Shield, Stethoscope, ChevronRight, Menu, X, Plus, Filter, Trash2, Globe, Eye,
  Database, RefreshCw, Copy, Check, Pencil, MapPin, Phone, Activity
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useBooking } from '../context/BookingContext';
import { useLanguage } from '../context/LanguageContext';
import { useAuth } from '../context/AuthContext';
import { exportAiCallsExcel, exportAppointmentsExcel } from '../services/excelService';
import { getErrorLogs, subscribeTelemetry } from '../services/telemetryService';
import WebsitePerformanceTab from './WebsitePerformanceTab';
import trueslotLogo from '../assets/TRUESLOT.png';

export default function AdminPanel() {
  const navigate = useNavigate();
  const {
    doctors,
    hospitals,
    clinics,
    addDoctor,
    updateDoctor,
    deleteDoctor,
    deleteAllDoctors,
    addHospital,
    updateHospital,
    deleteHospital,
    deleteAllHospitals,
    subscriptionPlans,
    updateSubscriptionPlan,
    appointments,
    callLogs,
    hospitalStaff,
    confirmAppointment,
    declineAppointment,
    systemPolicies,
    setSystemPolicies,
    firebaseStatus,
    firebaseError,
    isSyncing,
    syncAllToFirebase,
    seedFirebase,
    outperoStatus,
  } = useBooking();
  const { logoutAdmin } = useAuth();
  const { t } = useLanguage();

  const isFirebaseWorking = firebaseStatus === 'connected';
  const isOutperoWorking = Boolean(outperoStatus?.isLive);

  const [copiedRules, setCopiedRules] = useState(false);
  const [syncMessage, setSyncMessage] = useState(null);
  const [perfErrorCount, setPerfErrorCount] = useState(() =>
    getErrorLogs().filter((l) => l.level !== 'warn').length
  );

  React.useEffect(() => {
    const syncCount = () => {
      setPerfErrorCount(getErrorLogs().filter((l) => l.level !== 'warn').length);
    };
    return subscribeTelemetry(syncCount);
  }, []);

  // Active Navigation Tab
  // 'overview' | 'add-doctor' | 'doctors' | 'appointments' | 'calls' | 'hospitals' | 'subscriptions' | 'settings'
  const [activeTab, setActiveTab] = useState('overview');
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [isExporting, setIsExporting] = useState(false);
  const [webhookMessage, setWebhookMessage] = useState('');
  const [addDoctorSuccess, setAddDoctorSuccess] = useState(null);

  // Custom in-app Confirmation Dialog (replaces window.confirm)
  const [confirmDialog, setConfirmDialog] = useState(null);

  // New Doctor Form State (Admin configures Doctor profile & credentials)
  const initialDoctorForm = {
    name: '',
    nameTelugu: '',
    speciality: 'General Medicine',
    subSpeciality: '',
    qualifications: '',
    experienceYears: '8',
    hospitalId: hospitals[0]?.hospitalId || hospitals[0]?.clinicId || '',
    hospitalName: hospitals[0]?.name || '',
    hospitalAddress: hospitals[0]?.address ? `${hospitals[0]?.address}, ${hospitals[0]?.area || ''}` : '',
    roomNo: 'OPD Cabin 101',
    phone: '',
    password: '',
    email: '',
    consultationFee: '300',
    languages: ['Telugu', 'English'],
    avatar: 'https://images.unsplash.com/photo-1622253692010-333f2da6031d?auto=format&fit=crop&w=400&q=80',
    bio: '',
  };
  const [doctorForm, setDoctorForm] = useState(initialDoctorForm);
  const [formErrors, setFormErrors] = useState({});

  // Helper to open Add Doctor pre-selected for a specific hospital
  const openAddDoctorForHospital = (hospital) => {
    const hId = hospital.hospitalId || hospital.clinicId;
    setDoctorForm({
      ...initialDoctorForm,
      hospitalId: hId,
      hospitalName: hospital.name,
      hospitalAddress: hospital.address ? `${hospital.address}, ${hospital.area || ''}` : '',
    });
    setFormErrors({});
    setActiveTab('add-doctor');
  };

  // Hospital Management State
  const initialHospitalForm = {
    name: '',
    address: '',
    area: 'Temple Road',
    district: 'Vemulawada',
    state: 'Telangana',
    phone: '+91 8723 234567',
    rating: '5.0',
    subscriptionPlan: 'AI Receptionist',
    image: 'https://images.unsplash.com/photo-1519494026892-80bbd2d6fd0d?auto=format&fit=crop&w=600&q=80',
    facilities: ['OPD Consultation', '10-Min Verified Slots', '24x7 Emergency Care'],
  };
  const [hospitalForm, setHospitalForm] = useState(initialHospitalForm);
  const [editingHospital, setEditingHospital] = useState(null);
  const [isHospitalModalOpen, setIsHospitalModalOpen] = useState(false);
  const [hospitalSuccessMsg, setHospitalSuccessMsg] = useState('');
  const [hospitalErrorMsg, setHospitalErrorMsg] = useState('');
  const [hospitalSearchTerm, setHospitalSearchTerm] = useState('');

  // Doctor Edit State
  const [editingDoctor, setEditingDoctor] = useState(null);
  const [editDoctorForm, setEditDoctorForm] = useState(null);
  const [editDoctorErrors, setEditDoctorErrors] = useState({});

  // Preset hospital images
  const hospitalImagePresets = [
    { label: 'Multi-Speciality Hospital', url: 'https://images.unsplash.com/photo-1519494026892-80bbd2d6fd0d?auto=format&fit=crop&w=600&q=80' },
    { label: 'Mother & Child Care', url: 'https://images.unsplash.com/photo-1586773860418-d37222d8fce3?auto=format&fit=crop&w=600&q=80' },
    { label: 'Ortho & Trauma Center', url: 'https://images.unsplash.com/photo-1516549655169-df83a0774514?auto=format&fit=crop&w=600&q=80' },
    { label: 'City Health Clinic', url: 'https://images.unsplash.com/photo-1587351021759-3e566b6af7cc?auto=format&fit=crop&w=600&q=80' },
  ];

  const commonHospitalFacilities = [
    'OPD Consultation',
    '10-Min Verified Slots',
    '24x7 Emergency Care',
    'In-house Pharmacy',
    'Lab Diagnostics',
    'Pediatric Care',
    'Digital X-Ray',
  ];

  // Hospital Handlers
  const openAddHospitalModal = () => {
    setHospitalForm({
      name: '',
      address: '',
      area: 'Main Road',
      district: 'Vemulawada',
      state: 'Telangana',
      phone: '+91 8723 234567',
      rating: '5.0',
      subscriptionPlan: 'AI Receptionist',
      image: hospitalImagePresets[0].url,
      facilities: ['OPD Consultation', '10-Min Verified Slots', '24x7 Emergency Care'],
    });
    setEditingHospital(null);
    setHospitalErrorMsg('');
    setIsHospitalModalOpen(true);
  };

  const openEditHospitalModal = (hosp) => {
    setEditingHospital(hosp);
    setHospitalForm({
      name: hosp.name || '',
      address: hosp.address || '',
      area: hosp.area || '',
      district: hosp.district || 'Vemulawada',
      state: hosp.state || 'Telangana',
      phone: hosp.phone || '',
      rating: String(hosp.rating ?? '5.0'),
      subscriptionPlan: hosp.subscriptionPlan || 'AI Receptionist',
      image: hosp.image || hospitalImagePresets[0].url,
      facilities: hosp.facilities && hosp.facilities.length > 0
        ? hosp.facilities
        : ['OPD Consultation', '10-Min Verified Slots'],
    });
    setHospitalErrorMsg('');
    setIsHospitalModalOpen(true);
  };

  const handleSaveHospital = async (e) => {
    e.preventDefault();
    if (!hospitalForm.name.trim()) {
      setHospitalErrorMsg('Hospital name is required.');
      return;
    }
    if (!hospitalForm.address.trim()) {
      setHospitalErrorMsg('Hospital address is required.');
      return;
    }
    if (!hospitalForm.phone.trim()) {
      setHospitalErrorMsg('Contact phone number is required.');
      return;
    }

    try {
      if (editingHospital) {
        await updateHospital(editingHospital.hospitalId || editingHospital.clinicId, hospitalForm);
        setHospitalSuccessMsg(`Hospital "${hospitalForm.name}" updated successfully!`);
      } else {
        await addHospital(hospitalForm);
        setHospitalSuccessMsg(`Hospital "${hospitalForm.name}" added successfully!`);
      }
      setIsHospitalModalOpen(false);
      setTimeout(() => setHospitalSuccessMsg(''), 5000);
    } catch (err) {
      setHospitalErrorMsg(err.message || 'Error saving hospital.');
    }
  };

  const handleDeleteHospital = (hospitalId, hospitalName) => {
    setConfirmDialog({
      title: `Delete Hospital: ${hospitalName}?`,
      message: `Are you sure you want to delete "${hospitalName}"? This will permanently remove it from the partner hospitals directory and Firestore.`,
      confirmText: 'Yes, Delete Hospital',
      isDanger: true,
      onConfirm: async () => {
        try {
          await deleteHospital(hospitalId);
          setHospitalSuccessMsg(`Hospital "${hospitalName}" deleted successfully.`);
          setTimeout(() => setHospitalSuccessMsg(''), 5000);
        } catch (err) {
          setHospitalErrorMsg(err.message || 'Error deleting hospital.');
        }
      }
    });
  };

  const toggleFacility = (facility) => {
    setHospitalForm(prev => {
      const exists = prev.facilities.includes(facility);
      return {
        ...prev,
        facilities: exists
          ? prev.facilities.filter(f => f !== facility)
          : [...prev.facilities, facility],
      };
    });
  };

  // Doctor Edit Handlers
  const openEditDoctorModal = (doc) => {
    setEditingDoctor(doc);
    setEditDoctorForm({
      name: doc.name || '',
      nameTelugu: doc.nameTelugu || '',
      speciality: doc.speciality || 'General Medicine',
      subSpeciality: doc.subSpeciality || '',
      qualifications: doc.qualifications || 'MBBS',
      experienceYears: String(doc.experienceYears || '5'),
      hospitalId: doc.hospitalId || doc.clinicId || (hospitals[0]?.hospitalId || hospitals[0]?.clinicId || ''),
      hospitalName: doc.hospitalName || doc.clinicName || (hospitals[0]?.name || ''),
      hospitalAddress: doc.hospitalAddress || doc.clinicAddress || (hospitals[0]?.address || ''),
      roomNo: doc.roomNo || 'OPD Cabin 101',
      phone: doc.phone || '',
      password: doc.password || '1234',
      email: doc.email || '',
      consultationFee: String(doc.consultationFee || '300'),
      avatar: doc.avatar || 'https://images.unsplash.com/photo-1622253692010-333f2da6031d?auto=format&fit=crop&w=400&q=80',
      bio: doc.bio || '',
    });
    setEditDoctorErrors({});
  };

  const handleSaveDoctorEdit = async (e) => {
    e.preventDefault();
    if (!editDoctorForm.name.trim()) {
      setEditDoctorErrors(prev => ({ ...prev, name: 'Doctor name is required' }));
      return;
    }
    if (!editDoctorForm.phone.trim() || editDoctorForm.phone.length < 10) {
      setEditDoctorErrors(prev => ({ ...prev, phone: 'Valid 10-digit mobile number required' }));
      return;
    }

    // Check max 5 doctors limit if hospital is changed
    const currentHospId = editingDoctor.hospitalId || editingDoctor.clinicId;
    if (editDoctorForm.hospitalId && editDoctorForm.hospitalId !== currentHospId) {
      const targetHospitalDocs = doctors.filter(d => 
        (d.hospitalId === editDoctorForm.hospitalId || d.clinicId === editDoctorForm.hospitalId) &&
        (d.doctorId !== editingDoctor.doctorId && d.id !== editingDoctor.doctorId)
      );
      if (targetHospitalDocs.length >= 5) {
        setEditDoctorErrors(prev => ({ ...prev, general: 'Selected hospital already has the maximum allowed 5 doctors (5/5).' }));
        return;
      }
    }

    try {
      const targetHospital = hospitals.find(h => 
        (editDoctorForm.hospitalId && (h.hospitalId === editDoctorForm.hospitalId || h.clinicId === editDoctorForm.hospitalId)) ||
        h.name.toLowerCase() === editDoctorForm.hospitalName.toLowerCase()
      );

      const updatedPayload = {
        name: editDoctorForm.name,
        nameTelugu: editDoctorForm.nameTelugu,
        speciality: editDoctorForm.speciality,
        subSpeciality: editDoctorForm.subSpeciality,
        qualifications: editDoctorForm.qualifications,
        experienceYears: parseInt(editDoctorForm.experienceYears, 10) || 5,
        hospitalId: targetHospital ? (targetHospital.hospitalId || targetHospital.clinicId) : editDoctorForm.hospitalId,
        clinicId: targetHospital ? (targetHospital.hospitalId || targetHospital.clinicId) : editDoctorForm.hospitalId,
        hospitalName: targetHospital ? targetHospital.name : editDoctorForm.hospitalName,
        clinicName: targetHospital ? targetHospital.name : editDoctorForm.hospitalName,
        hospitalAddress: targetHospital ? `${targetHospital.address}, ${targetHospital.area || ''}` : editDoctorForm.hospitalAddress,
        clinicAddress: targetHospital ? `${targetHospital.address}, ${targetHospital.area || ''}` : editDoctorForm.hospitalAddress,
        roomNo: editDoctorForm.roomNo,
        phone: editDoctorForm.phone,
        password: editDoctorForm.password,
        email: editDoctorForm.email,
        consultationFee: parseInt(editDoctorForm.consultationFee, 10) || 300,
        consultationFeePaise: (parseInt(editDoctorForm.consultationFee, 10) || 300) * 100,
        avatar: editDoctorForm.avatar,
        bio: editDoctorForm.bio,
      };

      await updateDoctor(editingDoctor.doctorId || editingDoctor.id, updatedPayload);
      setEditingDoctor(null);
      setAddDoctorSuccess({
        name: updatedPayload.name,
        hospitalName: updatedPayload.hospitalName,
        roomNo: updatedPayload.roomNo,
        phone: updatedPayload.phone,
        password: updatedPayload.password,
        isEdit: true,
      });
      setTimeout(() => setAddDoctorSuccess(null), 8000);
    } catch (err) {
      setEditDoctorErrors(prev => ({ ...prev, general: err.message || 'Error updating doctor' }));
    }
  };

  const handleDeleteDoctorConfirm = (doctorId, doctorName) => {
    setConfirmDialog({
      title: `Remove Doctor: ${doctorName}?`,
      message: `Are you sure you want to remove "${doctorName}" from the doctor registry?`,
      confirmText: 'Yes, Remove Doctor',
      isDanger: true,
      onConfirm: async () => {
        await deleteDoctor(doctorId);
      }
    });
  };

  // Real Metric Calculations
  const totalAppointments = appointments.length;
  const confirmedCount = appointments.filter(a => a.status === 'confirmed').length;
  const pendingCount = appointments.filter(a => a.status === 'pending_ai_confirmation').length;
  const declinedCount = appointments.filter(a => a.status === 'declined' || a.status === 'cancelled').length;
  const completedCount = appointments.filter(a => a.status === 'completed').length;
  const totalCalls = callLogs.length;
  const successfulCalls = callLogs.filter(c => c.outcome === 'confirmed').length;
  const aiConfirmationRate = totalCalls > 0 ? ((successfulCalls / totalCalls) * 100).toFixed(1) : '100.0';

  // Calculate MRR from clinics subscriptions
  const totalMRR = clinics.reduce((acc, clinic) => {
    if (clinic.subscriptionPlan === 'AI Receptionist') return acc + 1999;
    if (clinic.subscriptionPlan === 'Professional') return acc + 999;
    return acc + 499;
  }, 0);

  // Export handlers
  const handleExportAiCalls = async () => {
    setIsExporting(true);
    try {
      await exportAiCallsExcel(callLogs);
    } finally {
      setIsExporting(false);
    }
  };

  const handleExportAppointments = async () => {
    setIsExporting(true);
    try {
      await exportAppointmentsExcel(appointments);
    } finally {
      setIsExporting(false);
    }
  };

  const handleManualSync = async () => {
    try {
      const res = await syncAllToFirebase();
      setSyncMessage(`Successfully pushed ${res.count} records directly to Firebase Firestore!`);
      setTimeout(() => setSyncMessage(null), 5000);
    } catch (err) {
      setSyncMessage(`Sync notice: ${err.message || 'Permission denied in Firebase Console'}`);
      setTimeout(() => setSyncMessage(null), 6000);
    }
  };

  const handleSeedFirebase = async () => {
    try {
      const res = await seedFirebase();
      setSyncMessage(`Successfully seeded ${res.doctors} doctors and ${res.hospitals} hospitals into Firebase Firestore!`);
      setTimeout(() => setSyncMessage(null), 5000);
    } catch (err) {
      setSyncMessage(`Seed notice: ${err.message || 'Permission denied in Firebase Console'}`);
      setTimeout(() => setSyncMessage(null), 6000);
    }
  };

  const copyRulesToClipboard = () => {
    const rulesText = `rules_version = '2';\nservice cloud.firestore {\n  match /databases/{database}/documents {\n    match /{document=**} {\n      allow read, write: if true;\n    }\n  }\n}`;
    navigator.clipboard.writeText(rulesText);
    setCopiedRules(true);
    setTimeout(() => setCopiedRules(false), 3000);
  };

  // Simulate TRUESLOT AI Webhook incoming
  const triggerSimulatedWebhook = (outcome) => {
    const pendingApt = appointments.find(a => a.status === 'pending_ai_confirmation');
    if (!pendingApt) {
      setWebhookMessage('No appointment is currently in pending_ai_confirmation hold status. Book an appointment first.');
      setTimeout(() => setWebhookMessage(''), 4000);
      return;
    }

    if (outcome === 'confirmed') {
      confirmAppointment(pendingApt.appointmentId);
      setWebhookMessage(`TRUESLOT AI Webhook Received: Successfully confirmed booking ${pendingApt.bookingReference}`);
    } else {
      declineAppointment(pendingApt.appointmentId);
      setWebhookMessage(`TRUESLOT AI Webhook Received: Declined booking ${pendingApt.bookingReference}`);
    }
    setTimeout(() => setWebhookMessage(''), 5000);
  };

  // Handle Add Doctor Submit
  const handleAddDoctorSubmit = async (e) => {
    e.preventDefault();
    const errors = {};
    if (!doctorForm.name.trim()) errors.name = 'Doctor name is required';
    if (!doctorForm.qualifications.trim()) errors.qualifications = 'Qualifications are required';
    if (!doctorForm.consultationFee || isNaN(doctorForm.consultationFee)) errors.consultationFee = 'Valid fee is required';
    if (!doctorForm.phone.trim() || doctorForm.phone.length < 10) errors.phone = 'Valid 10-digit phone number is required';
    if (!doctorForm.password.trim() || doctorForm.password.length < 4) errors.password = 'PIN / Password is required (min 4 characters)';

    if (!hospitals || hospitals.length === 0) {
      errors.hospitalId = 'No registered hospitals found. Please add a Partner Hospital first.';
    } else if (!doctorForm.hospitalId && !doctorForm.hospitalName) {
      errors.hospitalId = 'Please select a registered hospital';
    } else {
      const selectedHosp = hospitals.find(h => 
        (doctorForm.hospitalId && (h.hospitalId === doctorForm.hospitalId || h.clinicId === doctorForm.hospitalId)) ||
        (doctorForm.hospitalName && h.name.toLowerCase() === doctorForm.hospitalName.toLowerCase())
      );
      if (!selectedHosp) {
        errors.hospitalId = 'Selected hospital does not exist. Please pick from the registered hospitals list.';
      } else {
        const hId = selectedHosp.hospitalId || selectedHosp.clinicId;
        const currentCount = doctors.filter(d => 
          d.hospitalId === hId || 
          d.clinicId === hId || 
          d.hospitalName?.toLowerCase() === selectedHosp.name.toLowerCase()
        ).length;
        if (currentCount >= 5) {
          errors.hospitalId = `Hospital "${selectedHosp.name}" already has the maximum allowed 5 doctors (5/5).`;
        }
      }
    }

    if (Object.keys(errors).length > 0) {
      setFormErrors(errors);
      return;
    }
    setFormErrors({});

    try {
      const newDoc = await addDoctor(doctorForm);
      setAddDoctorSuccess(newDoc);
      setDoctorForm({
        ...initialDoctorForm,
        hospitalId: hospitals[0]?.hospitalId || hospitals[0]?.clinicId || '',
        hospitalName: hospitals[0]?.name || '',
        hospitalAddress: hospitals[0]?.address ? `${hospitals[0]?.address}, ${hospitals[0]?.area || ''}` : '',
      });
      setTimeout(() => setAddDoctorSuccess(null), 15000);
    } catch (err) {
      setFormErrors({ general: err.message || 'Error creating doctor profile.' });
    }
  };

  // Preset avatar choices
  const avatarPresets = [
    { label: 'Male Doctor 1', url: 'https://images.unsplash.com/photo-1622253692010-333f2da6031d?auto=format&fit=crop&w=400&q=80' },
    { label: 'Female Doctor 1', url: 'https://images.unsplash.com/photo-1594824813627-8490a0715975?auto=format&fit=crop&w=400&q=80' },
    { label: 'Male Doctor 2', url: 'https://images.unsplash.com/photo-1612349317150-e413f6a5b16d?auto=format&fit=crop&w=400&q=80' },
    { label: 'Female Doctor 2', url: 'https://images.unsplash.com/photo-1559839734-2b71ea197ec2?auto=format&fit=crop&w=400&q=80' },
    { label: 'Senior Doctor', url: 'https://images.unsplash.com/photo-1537368910025-700350fe46c7?auto=format&fit=crop&w=400&q=80' },
  ];

  // Specialities list
  const specialitiesList = [
    'General Medicine', 'Pediatrics', 'Orthopedics', 'Gynecology',
    'Cardiology', 'Dermatology', 'ENT Specialist', 'Ophthalmology',
    'Neurology', 'General Surgery', 'Dental Care'
  ];

  // Sidebar Menu Items
  const navItems = [
    { id: 'overview', label: 'Platform Overview', icon: LayoutDashboard },
    { id: 'add-doctor', label: 'Add Doctor', icon: UserPlus, highlight: true },
    { id: 'doctors', label: 'Doctors Directory', icon: Stethoscope, badge: doctors.length },
    { id: 'appointments', label: 'Bookings & Slots', icon: Calendar, badge: appointments.length },
    { id: 'calls', label: 'Smart AI Telecaller', icon: PhoneCall, badge: callLogs.length },
    { id: 'hospitals', label: 'Partner Hospitals', icon: Building2, badge: (hospitals || []).length },
    { id: 'subscriptions', label: 'Subscriptions & MRR', icon: CreditCard },
    { id: 'performance', label: 'Website Performance', icon: Activity, badge: perfErrorCount > 0 ? perfErrorCount : undefined },
    { id: 'settings', label: 'Policies & Timeouts', icon: Settings },
  ];

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 flex font-sans antialiased">
      {/* 1. Mobile Sidebar Backdrop */}
      {mobileSidebarOpen && (
        <div
          onClick={() => setMobileSidebarOpen(false)}
          className="fixed inset-0 z-40 bg-black/80 backdrop-blur-sm lg:hidden"
        />
      )}

      {/* 2. Admin Left Sidebar */}
      <aside
        className={`fixed top-0 bottom-0 left-0 z-50 w-72 bg-white border-r border-slate-200 shadow-sm flex flex-col justify-between transition-transform duration-300 ease-in-out ${mobileSidebarOpen ? 'translate-x-0 shadow-2xl' : '-translate-x-full lg:translate-x-0'
          }`}
      >
        <div>
          {/* Brand & Admin Badge */}
          <div className="p-5 border-b border-slate-200 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <img
                src={trueslotLogo}
                alt="TRUESLOT Logo"
                className="w-10 h-10 object-contain rounded-xl drop-shadow-md"
              />
              <div>
                <div className="flex items-center gap-1.5">
                  <h1 className="text-base font-bold text-slate-900 tracking-tight">TRUESLOT</h1>
                  <span className="px-1.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400 text-[10px] font-bold">
                    Admin
                  </span>
                </div>
                <p className="text-[11px] text-slate-400">Operations Control</p>
              </div>
            </div>

            <button
              onClick={() => setMobileSidebarOpen(false)}
              className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 lg:hidden"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Quick System Status Indicators */}
          <div className="px-3 py-2.5 bg-slate-50 border-b border-slate-200 flex items-center gap-2">
            <button
              onClick={handleManualSync}
              disabled={isSyncing}
              title={isFirebaseWorking ? 'Firebase Connected (Click to sync)' : 'Firebase Offline / Error (Click to retry)'}
              className={`flex-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 border transition shadow-2xs ${
                isFirebaseWorking
                  ? 'bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border-emerald-300'
                  : 'bg-rose-50 hover:bg-rose-100 text-rose-800 border-rose-300'
              }`}
            >
              <span className={`w-2 h-2 rounded-full flex-shrink-0 ${isFirebaseWorking ? 'bg-emerald-500 animate-pulse' : 'bg-rose-500'}`} />
              <span className="truncate">Firebase</span>
            </button>

            <button
              onClick={() => {
                setWebhookMessage(isOutperoWorking ? 'Outpero AI Telecaller is Live and Active.' : 'Outpero AI is Not Configured / Inactive.');
                setTimeout(() => setWebhookMessage(''), 4000);
              }}
              title={isOutperoWorking ? 'Outpero Live & Active' : 'Outpero Offline / Inactive'}
              className={`flex-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 border transition shadow-2xs ${
                isOutperoWorking
                  ? 'bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border-emerald-300'
                  : 'bg-rose-50 hover:bg-rose-100 text-rose-800 border-rose-300'
              }`}
            >
              <span className={`w-2 h-2 rounded-full flex-shrink-0 ${isOutperoWorking ? 'bg-emerald-500 animate-pulse' : 'bg-rose-500'}`} />
              <span className="truncate">Outpero</span>
            </button>
          </div>

          {/* Navigation Links */}
          <nav className="p-3 space-y-1.5 overflow-y-auto max-h-[calc(100vh-250px)]">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;

              return (
                <button
                  key={item.id}
                  onClick={() => {
                    setActiveTab(item.id);
                    setMobileSidebarOpen(false);
                  }}
                  className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-semibold transition ${isActive
                    ? 'bg-gradient-to-r from-emerald-600 to-teal-600 text-white shadow-md shadow-emerald-600/30 font-bold'
                    : item.highlight
                      ? 'bg-emerald-50 text-emerald-800 border border-emerald-300 hover:bg-emerald-100 font-bold'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100 font-medium'
                    }`}
                >
                  <div className="flex items-center gap-3">
                    <Icon className={`w-4 h-4 ${isActive ? 'text-white' : item.highlight ? 'text-emerald-700' : 'text-slate-500'}`} />
                    <span>{item.label}</span>
                  </div>

                  {item.badge !== undefined && (
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-mono font-bold ${isActive
                        ? 'bg-white/20 text-white'
                        : 'bg-slate-100 text-slate-700 border border-slate-200'
                        }`}
                    >
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Sidebar Footer: Admin Profile & Sign Out */}
        <div className="p-4 border-t border-slate-200 bg-slate-50 space-y-3">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-indigo-100 border border-indigo-200 flex items-center justify-center text-indigo-700 font-bold text-xs">
              SA
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-xs font-bold text-slate-900 truncate">SuperAdmin</p>
              <p className="text-[10px] text-slate-500 truncate">admin@trueslot.in</p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2 pt-1">
            <button
              onClick={() => navigate('/')}
              className="py-1.5 px-2 rounded-lg bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 text-[11px] font-semibold text-center transition flex items-center justify-center gap-1 shadow-xs"
              title="Open Patient Portal"
            >
              <Globe className="w-3 h-3 text-emerald-600" />
              Patient View
            </button>

            <button
              onClick={logoutAdmin}
              className="py-1.5 px-2 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-[11px] font-semibold text-center transition flex items-center justify-center gap-1"
              title="Sign out of Admin Panel"
            >
              <LogOut className="w-3 h-3 text-rose-600" />
              Sign Out
            </button>
          </div>
        </div>
      </aside>

      {/* 3. Main Admin Workspace (Offset for desktop sidebar) */}
      <div className="flex-1 lg:pl-72 flex flex-col min-h-screen">
        {/* Top Navbar */}
        <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-xl border-b border-slate-200 shadow-xs px-4 sm:px-8 py-3.5 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setMobileSidebarOpen(true)}
              className="p-2 rounded-xl bg-slate-900 text-slate-300 border border-slate-800 lg:hidden"
            >
              <Menu className="w-5 h-5" />
            </button>

            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs text-slate-400">Admin Panel /</span>
                <span className="text-sm font-bold text-slate-900 capitalize">
                  {navItems.find(i => i.id === activeTab)?.label || 'Overview'}
                </span>
              </div>
            </div>
          </div>

          {/* Quick Actions & Status Indicators */}
          <div className="flex items-center gap-2 flex-wrap">
            {/* Firebase Status Button */}
            <button
              onClick={handleManualSync}
              disabled={isSyncing}
              title={isFirebaseWorking ? 'Firebase: Connected & Live (Click to sync)' : 'Firebase: Not Working (Click to retry)'}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-2 border transition shadow-xs ${
                isFirebaseWorking
                  ? 'bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border-emerald-300'
                  : 'bg-rose-50 hover:bg-rose-100 text-rose-800 border-rose-300'
              }`}
            >
              <span className={`w-2.5 h-2.5 rounded-full flex-shrink-0 ${isFirebaseWorking ? 'bg-emerald-500 animate-pulse' : 'bg-rose-500'}`} />
              <Database className={`w-3.5 h-3.5 text-emerald-700 ${isSyncing ? 'animate-spin' : ''}`} />
              <span>{isSyncing ? 'Syncing...' : 'Firebase'}</span>
            </button>

            {/* Outpero Status Button */}
            <button
              onClick={() => {
                setWebhookMessage(isOutperoWorking ? 'Outpero AI Telecaller is Live and Active.' : 'Outpero AI is Not Configured / Inactive.');
                setTimeout(() => setWebhookMessage(''), 4000);
              }}
              title={isOutperoWorking ? 'Outpero AI: Live & Active' : 'Outpero AI: Not Working / Inactive'}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-2 border transition shadow-xs ${
                isOutperoWorking
                  ? 'bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border-emerald-300'
                  : 'bg-rose-50 hover:bg-rose-100 text-rose-800 border-rose-300'
              }`}
            >
              <span className={`w-2.5 h-2.5 rounded-full flex-shrink-0 ${isOutperoWorking ? 'bg-emerald-500 animate-pulse' : 'bg-rose-500'}`} />
              <PhoneCall className="w-3.5 h-3.5 text-emerald-700" />
              <span>Outpero</span>
            </button>

            <div className="h-5 w-px bg-slate-200 hidden sm:block mx-1" />

            {activeTab !== 'add-doctor' && (
              <button
                onClick={() => setActiveTab('add-doctor')}
                className="px-3.5 py-2 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-bold text-xs flex items-center gap-1.5 shadow-md transition"
              >
                <Plus className="w-4 h-4" />
                <span>Add Doctor</span>
              </button>
            )}

            <button
              onClick={handleExportAiCalls}
              disabled={isExporting}
              className="hidden sm:flex px-3 py-2 rounded-xl bg-white hover:bg-slate-50 text-slate-700 font-semibold text-xs items-center gap-1.5 border border-slate-200 shadow-xs transition disabled:opacity-50"
            >
              <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-400" />
              Export Calls
            </button>

            <button
              onClick={handleExportAppointments}
              disabled={isExporting}
              className="hidden sm:flex px-3 py-2 rounded-xl bg-white hover:bg-slate-50 text-slate-700 font-semibold text-xs items-center gap-1.5 border border-slate-200 shadow-xs transition disabled:opacity-50"
            >
              <Download className="w-3.5 h-3.5 text-teal-400" />
              Export Bookings
            </button>
          </div>
        </header>

        {/* Workspace Body */}
        <main className="flex-1 p-4 sm:p-8 space-y-6">
          {/* Toast / Webhook Feedback */}
          {webhookMessage && (
            <div className="p-4 rounded-2xl bg-indigo-950/80 border border-indigo-500/40 text-xs text-indigo-200 flex items-center gap-2 shadow-lg animate-fadeIn">
              <Sparkles className="w-4 h-4 text-indigo-400 flex-shrink-0" />
              <span>{webhookMessage}</span>
            </div>
          )}

          {/* Sync Feedback Message */}
          {syncMessage && (
            <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-300 text-xs text-emerald-800 flex items-center justify-between gap-2 shadow-xs animate-fadeIn">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                <span className="font-semibold">{syncMessage}</span>
              </div>
              <button onClick={() => setSyncMessage(null)} className="text-emerald-700 hover:text-emerald-950 p-1">
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* If Permission Denied: Show Exact Fix Instructions */}
          {firebaseStatus === 'permission_denied' && (
            <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-300 text-xs text-amber-900 space-y-2">
              <div className="flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 text-amber-600 flex-shrink-0 mt-0.5" />
                <div>
                  <span className="font-bold text-amber-950">Action Required in Firebase Console:</span>
                  <p className="text-[11px] text-amber-800 mt-0.5">
                    Firestore is blocking writes because default security rules are denying access. Update the rule in Firebase Console to allow your web app to store data:
                  </p>
                </div>
              </div>

              <div className="bg-slate-900 p-2.5 rounded-lg border border-slate-800 font-mono text-[11px] text-emerald-400 flex items-center justify-between gap-2 overflow-x-auto">
                <code>allow read, write: if true;</code>
                <button
                  onClick={copyRulesToClipboard}
                  className="px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 text-[10px] font-sans font-semibold flex items-center gap-1 flex-shrink-0"
                >
                  {copiedRules ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3 text-slate-400" />}
                  <span>{copiedRules ? 'Copied!' : 'Copy Rule'}</span>
                </button>
              </div>

              <div className="flex items-center justify-between text-[11px] text-amber-800 pt-1">
                <span>Go to Firebase Console &gt; Firestore Database &gt; Rules tab &gt; Paste &amp; click <strong>Publish</strong></span>
                <a
                  href="https://console.firebase.google.com/project/medqueue-237c8/firestore/rules"
                  target="_blank"
                  rel="noreferrer"
                  className="text-emerald-700 hover:underline flex items-center gap-1 font-semibold"
                >
                  Open Firebase Rules <ExternalLink className="w-3 h-3" />
                </a>
              </div>
            </div>
          )}

          {/* ----------------- TAB 1: OVERVIEW ----------------- */}
          {activeTab === 'overview' && (
            <div className="space-y-6">
              {/* Executive Metrics Grid */}
              {/* Executive Metrics Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3.5">
                <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-sm">
                  <span className="text-[11px] text-slate-500 block font-bold uppercase tracking-wider">Registered Doctors</span>
                  <span className="text-2xl font-bold text-slate-900 mt-1 block">{doctors.length}</span>
                  <span className="text-[10px] text-emerald-700 font-semibold">10-Min Slots Protocol</span>
                </div>

                <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-sm">
                  <span className="text-[11px] text-slate-500 block font-bold uppercase tracking-wider">Partner Clinics</span>
                  <span className="text-2xl font-bold text-slate-900 mt-1 block">{clinics.length}</span>
                  <span className="text-[10px] text-slate-600 font-semibold">100% Verified</span>
                </div>

                <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-sm">
                  <span className="text-[11px] text-slate-500 block font-bold uppercase tracking-wider">Total Bookings</span>
                  <span className="text-2xl font-bold text-slate-900 mt-1 block">{totalAppointments}</span>
                  <span className="text-[10px] text-teal-700 font-semibold">{confirmedCount} Confirmed</span>
                </div>

                <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-sm">
                  <span className="text-[11px] text-slate-500 block font-bold uppercase tracking-wider">Pending 15m Holds</span>
                  <span className="text-2xl font-bold text-amber-600 mt-1 block">{pendingCount}</span>
                  <span className="text-[10px] text-amber-700 font-semibold">Auto-Call Ringing</span>
                </div>

                <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-sm">
                  <span className="text-[11px] text-slate-500 block font-bold uppercase tracking-wider">AI Confirm Rate</span>
                  <span className="text-2xl font-bold text-emerald-600 mt-1 block">{aiConfirmationRate}%</span>
                  <span className="text-[10px] text-emerald-700 font-semibold">Telugu & English</span>
                </div>

                <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-sm">
                  <span className="text-[11px] text-slate-500 block font-bold uppercase tracking-wider">Platform MRR</span>
                  <span className="text-2xl font-bold text-indigo-600 mt-1 block">₹{totalMRR.toLocaleString()}</span>
                  <span className="text-[10px] text-indigo-700 font-semibold">Clinic Plans</span>
                </div>
              </div>

              {/* Overview Details (Health & Quick Actions) */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* AI Telecalling Engine Box */}
                <div className="p-6 rounded-2xl bg-white border border-slate-200 shadow-sm space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                      <PhoneCall className="w-4 h-4 text-emerald-600" />
                      Outpero AI Telecalling Engine
                    </h3>
                    <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-semibold">
                      Live Key Active
                    </span>
                  </div>

                  <div className="space-y-2 text-xs text-slate-600">
                    <div className="flex justify-between py-1.5 border-b border-slate-200">
                      <span className="text-slate-500">Provider & Key:</span>
                      <span className="font-mono text-emerald-700 font-semibold">{outperoStatus?.keyMasked || 'op_live_LonBP6h0...'}</span>
                    </div>
                    <div className="flex justify-between py-1.5 border-b border-slate-200">
                      <span className="text-slate-500">Languages:</span>
                      <span className="font-semibold text-slate-900">Telugu (te-IN) & English (en-IN)</span>
                    </div>
                    <div className="flex justify-between py-1.5 border-b border-slate-200">
                      <span className="text-slate-500">First Call Delay:</span>
                      <span className="font-semibold text-slate-900">{systemPolicies.firstCallDelaySeconds}s delay</span>
                    </div>
                    <div className="flex justify-between py-1.5 border-b border-slate-200">
                      <span className="text-slate-500">Hold Expiry Policy:</span>
                      <span className="font-semibold text-slate-900">{systemPolicies.holdTimeoutMinutes} Mins Hard Timeout</span>
                    </div>
                    <div className="flex justify-between py-1.5">
                      <span className="text-slate-500">Max Retry Attempts:</span>
                      <span className="font-semibold text-slate-900">{systemPolicies.maxRetries} Retries</span>
                    </div>
                  </div>

                  <div className="pt-2 border-t border-slate-200">
                    <p className="text-[11px] font-semibold text-slate-600 uppercase mb-2">Simulate AI Webhook</p>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        onClick={() => triggerSimulatedWebhook('confirmed')}
                        className="py-2 px-3 rounded-xl bg-emerald-50 hover:bg-emerald-600 hover:text-white text-emerald-700 border border-emerald-300 text-xs font-semibold transition text-center"
                      >
                        Webhook: Confirm
                      </button>
                      <button
                        onClick={() => triggerSimulatedWebhook('declined')}
                        className="py-2 px-3 rounded-xl bg-rose-50 hover:bg-rose-600 hover:text-white text-rose-700 border border-rose-300 text-xs font-semibold transition text-center"
                      >
                        Webhook: Decline
                      </button>
                    </div>
                  </div>
                </div>

                {/* Conversion & Doctors Summary */}
                <div className="p-6 rounded-2xl bg-white border border-slate-200 shadow-sm space-y-4 lg:col-span-2">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                      <Calendar className="w-4 h-4 text-emerald-600" />
                      Appointments Pipeline & Slot Conversions
                    </h3>
                    <button
                      onClick={() => setActiveTab('appointments')}
                      className="text-xs text-emerald-700 hover:text-emerald-800 font-semibold"
                    >
                      View All Bookings &rarr;
                    </button>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
                    <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                      <span className="text-xs text-slate-600 block font-bold">Pending 15m Hold</span>
                      <span className="text-xl font-bold text-amber-600 mt-1 block">{pendingCount}</span>
                    </div>
                    <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                      <span className="text-xs text-slate-600 block font-bold">AI Confirmed</span>
                      <span className="text-xl font-bold text-emerald-600 mt-1 block">{confirmedCount}</span>
                    </div>
                    <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                      <span className="text-xs text-slate-600 block font-bold">Completed Consults</span>
                      <span className="text-xl font-bold text-teal-600 mt-1 block">{completedCount}</span>
                    </div>
                    <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                      <span className="text-xs text-slate-600 block font-bold">Declined / Expired</span>
                      <span className="text-xl font-bold text-rose-600 mt-1 block">{declinedCount}</span>
                    </div>
                  </div>

                  {/* Operational Architecture Clarification */}
                  <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-700 space-y-2">
                    <div className="flex items-center gap-2 text-slate-900 font-bold">
                      <Shield className="w-4 h-4 text-emerald-600" />
                      Platform Role Architecture:
                    </div>
                    <p className="text-slate-600 leading-relaxed">
                      • <strong className="text-slate-900">Admin Responsibility:</strong> Admins can only add doctors and manage central clinic verification.
                    </p>
                    <p className="text-slate-600 leading-relaxed">
                      • <strong className="text-slate-900">Doctor Responsibility:</strong> Doctors independently select their own morning/evening timings, days of practice, and slot allotment caps in the Doctor Portal.
                    </p>
                    <p className="text-slate-600 leading-relaxed">
                      • <strong className="text-slate-900">Patient Experience:</strong> Every doctor consultation takes max 10 minutes. Patients see these exact 10-minute slots and book with atomic 15-minute phone confirmation holds.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ----------------- TAB 2: ADD DOCTOR (Admins can ONLY add doctors) ----------------- */}
          {activeTab === 'add-doctor' && (
            <div className="space-y-6 max-w-4xl">
              {/* Policy Banner */}
              <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-start gap-3">
                <Shield className="w-5 h-5 text-emerald-600 flex-shrink-0 mt-0.5" />
                <div>
                  <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                    Admin Doctor Onboarding
                    <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-mono font-bold">
                      Role Separation Enforced
                    </span>
                  </h3>
                  <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                    Doctors must be assigned to a registered partner hospital (max 5 doctors per hospital). Doctors will independently manage their own consultation shift timings, working days, and slot allotments in their Doctor Portal. Every doctor consultation adheres strictly to the <strong className="text-slate-900">max 10-minute rule</strong>.
                  </p>
                </div>
              </div>

              {(!hospitals || hospitals.length === 0) ? (
                <div className="p-8 sm:p-12 rounded-3xl bg-white border border-slate-200 shadow-sm text-center max-w-2xl mx-auto space-y-5">
                  <div className="w-16 h-16 rounded-2xl bg-amber-50 text-amber-600 border border-amber-200 flex items-center justify-center mx-auto shadow-2xs">
                    <Building2 className="w-8 h-8" />
                  </div>
                  <div className="space-y-2">
                    <h3 className="text-xl font-bold text-slate-900">Partner Hospital Required First</h3>
                    <p className="text-xs sm:text-sm text-slate-600 max-w-lg mx-auto leading-relaxed">
                      Initially doctors cannot be added without a registered hospital. Firstly, add a Hospital. Once a hospital is added, you can add up to 5 doctors to that hospital.
                    </p>
                  </div>
                  <div className="pt-2">
                    <button
                      onClick={() => {
                        setActiveTab('hospitals');
                        openAddHospitalModal();
                      }}
                      className="px-6 py-3 rounded-2xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-bold text-xs sm:text-sm shadow-md shadow-emerald-600/20 transition flex items-center gap-2 mx-auto"
                    >
                      <Plus className="w-4 h-4" />
                      Add Partner Hospital First
                    </button>
                  </div>
                </div>
              ) : (
                <>
                  {/* Success Notification with Doctor Credentials */}
                  {addDoctorSuccess && (
                    <div className="p-5 rounded-2xl bg-emerald-50 border border-emerald-300 text-xs text-emerald-900 space-y-3 shadow-md">
                      <div className="flex items-center justify-between gap-4">
                        <div className="flex items-center gap-2.5">
                          <CheckCircle2 className="w-5 h-5 text-emerald-600 flex-shrink-0" />
                          <div>
                            <p className="font-bold text-slate-900 text-sm">
                              {addDoctorSuccess.name} registered successfully!
                            </p>
                            <p className="text-emerald-700 text-xs mt-0.5">
                              Assigned to {addDoctorSuccess.hospitalName} • {addDoctorSuccess.roomNo}
                            </p>
                          </div>
                        </div>
                        <button
                          onClick={() => navigate('/doctor')}
                          className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-xs whitespace-nowrap shadow"
                        >
                          Open Doctor Portal &rarr;
                        </button>
                      </div>

                      <div className="p-3.5 rounded-xl bg-white border border-emerald-200 grid grid-cols-2 sm:grid-cols-4 gap-3 font-mono text-[11px]">
                        <div>
                          <span className="text-slate-500 block text-[10px] uppercase tracking-wider font-sans font-semibold">Doctor ID:</span>
                          <strong className="text-emerald-700 text-xs">{addDoctorSuccess.doctorId}</strong>
                        </div>
                        <div>
                          <span className="text-slate-500 block text-[10px] uppercase tracking-wider font-sans font-semibold">Login Mobile:</span>
                          <strong className="text-slate-900 text-xs">{addDoctorSuccess.phone}</strong>
                        </div>
                        <div>
                          <span className="text-slate-500 block text-[10px] uppercase tracking-wider font-sans font-semibold">Login Password:</span>
                          <strong className="text-emerald-700 text-xs">{addDoctorSuccess.password}</strong>
                        </div>
                        <div>
                          <span className="text-slate-500 block text-[10px] uppercase tracking-wider font-sans font-semibold">Hospital:</span>
                          <strong className="text-slate-900 truncate block text-xs font-sans">{addDoctorSuccess.hospitalName}</strong>
                        </div>
                      </div>
                      <p className="text-[11px] text-slate-600">
                        Hand these login credentials to the doctor. The doctor will log in at <code className="bg-emerald-100 px-1 py-0.5 rounded text-emerald-800">/doctor</code> to set their own timings, shift allotments, and create hospital staff.
                      </p>
                    </div>
                  )}

                  {/* Add Doctor Form Card */}
                  <div className="rounded-3xl bg-white border border-slate-200 shadow-sm p-6 sm:p-8">
                    <form onSubmit={handleAddDoctorSubmit} className="space-y-6">
                      {formErrors.general && (
                        <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 font-semibold text-xs flex items-center gap-2">
                          <AlertTriangle className="w-4 h-4 text-rose-600 flex-shrink-0" />
                          <span>{formErrors.general}</span>
                        </div>
                      )}
                      {/* Section 1: Basic Information */}
                      <div>
                        <h4 className="text-xs font-bold text-emerald-700 uppercase tracking-wider mb-4 flex items-center gap-2">
                      <Stethoscope className="w-4 h-4" />
                      1. Doctor Profile & Credentials
                    </h4>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                      <div>
                        <label className="block text-slate-700 font-semibold mb-1.5">
                          Doctor Full Name (English) *
                        </label>
                        <input
                          type="text"
                          required
                          value={doctorForm.name}
                          onChange={(e) => setDoctorForm({ ...doctorForm, name: e.target.value })}
                          placeholder="e.g. Dr. Rajeshwar Rao, MD"
                          className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-300 text-slate-900 focus:bg-white focus:border-emerald-500 focus:outline-none focus:border-emerald-500"
                        />
                        {formErrors.name && <p className="text-rose-500 text-[10px] mt-1 font-semibold">{formErrors.name}</p>}
                      </div>

                      <div>
                        <label className="block text-slate-700 font-semibold mb-1.5">
                          Doctor Name in Telugu (Optional)
                        </label>
                        <input
                          type="text"
                          value={doctorForm.nameTelugu}
                          onChange={(e) => setDoctorForm({ ...doctorForm, nameTelugu: e.target.value })}
                          placeholder="ఉదా: డా. రాజేశ్వర్ రావు"
                          className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-300 text-slate-900 focus:bg-white focus:border-emerald-500 focus:outline-none focus:border-emerald-500"
                        />
                      </div>

                      <div>
                        <label className="block text-slate-700 font-semibold mb-1.5">
                          Specialization & Department *
                        </label>
                        <select
                          value={doctorForm.speciality}
                          onChange={(e) => setDoctorForm({ ...doctorForm, speciality: e.target.value })}
                          className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-300 text-slate-900 focus:bg-white focus:border-emerald-500 focus:outline-none focus:border-emerald-500"
                        >
                          {specialitiesList.map(s => (
                            <option key={s} value={s}>{s}</option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label className="block text-slate-700 font-semibold mb-1.5">
                          Sub-Speciality / Focus
                        </label>
                        <input
                          type="text"
                          value={doctorForm.subSpeciality}
                          onChange={(e) => setDoctorForm({ ...doctorForm, subSpeciality: e.target.value })}
                          placeholder="e.g. Diabetology & Hypertension"
                          className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-300 text-slate-900 focus:bg-white focus:border-emerald-500 focus:outline-none focus:border-emerald-500"
                        />
                      </div>

                      <div>
                        <label className="block text-slate-700 font-semibold mb-1.5">
                          Medical Qualifications *
                        </label>
                        <input
                          type="text"
                          required
                          value={doctorForm.qualifications}
                          onChange={(e) => setDoctorForm({ ...doctorForm, qualifications: e.target.value })}
                          placeholder="e.g. MBBS, MD (General Medicine - Osmania)"
                          className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-300 text-slate-900 focus:bg-white focus:border-emerald-500 focus:outline-none focus:border-emerald-500"
                        />
                        {formErrors.qualifications && <p className="text-rose-500 text-[10px] mt-1 font-semibold">{formErrors.qualifications}</p>}
                      </div>

                      <div>
                        <label className="block text-slate-700 font-semibold mb-1.5">
                          Experience (Years)
                        </label>
                        <input
                          type="number"
                          min="1"
                          max="50"
                          value={doctorForm.experienceYears}
                          onChange={(e) => setDoctorForm({ ...doctorForm, experienceYears: e.target.value })}
                          className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-300 text-slate-900 focus:bg-white focus:border-emerald-500 focus:outline-none focus:border-emerald-500"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Section 2: Hospital Assignment & Credentials */}
                  <div className="pt-5 border-t border-slate-200">
                    <h4 className="text-xs font-bold text-teal-700 uppercase tracking-wider mb-4 flex items-center gap-2">
                      <Building2 className="w-4 h-4" />
                      2. Hospital Assignment & Doctor Login Credentials
                    </h4>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                      <div>
                        <div className="flex items-center justify-between mb-1.5">
                          <label className="block text-slate-700 font-semibold">
                            Assigned Partner Hospital *
                          </label>
                          <span className="text-[10px] text-teal-700 font-semibold">Max 5 Doctors / Hospital</span>
                        </div>
                        <select
                          required
                          value={doctorForm.hospitalId}
                          onChange={(e) => {
                            const selected = hospitals.find(h => (h.hospitalId === e.target.value || h.clinicId === e.target.value));
                            if (selected) {
                              setDoctorForm(prev => ({
                                ...prev,
                                hospitalId: selected.hospitalId || selected.clinicId,
                                hospitalName: selected.name,
                                hospitalAddress: selected.address ? `${selected.address}, ${selected.area || ''}` : '',
                              }));
                            } else {
                              setDoctorForm(prev => ({ ...prev, hospitalId: '', hospitalName: '', hospitalAddress: '' }));
                            }
                          }}
                          className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-300 text-slate-900 focus:bg-white focus:border-emerald-500 focus:outline-none"
                        >
                          <option value="">-- Choose Registered Hospital --</option>
                          {hospitals.map((hosp) => {
                            const hId = hosp.hospitalId || hosp.clinicId;
                            const count = doctors.filter(d => d.hospitalId === hId || d.clinicId === hId || d.hospitalName === hosp.name).length;
                            const isFull = count >= 5;
                            return (
                              <option key={hId} value={hId} disabled={isFull}>
                                {hosp.name} ({count}/5 Doctors){isFull ? ' - [MAX 5 REACHED]' : ''}
                              </option>
                            );
                          })}
                        </select>
                        {formErrors.hospitalId && <p className="text-rose-500 text-[10px] mt-1 font-semibold">{formErrors.hospitalId}</p>}
                        {doctorForm.hospitalId && (() => {
                          const count = doctors.filter(d => d.hospitalId === doctorForm.hospitalId || d.clinicId === doctorForm.hospitalId).length;
                          return (
                            <p className={`text-[11px] mt-1.5 font-semibold ${count >= 5 ? 'text-rose-600' : 'text-emerald-700'}`}>
                              {count >= 5 ? '⚠️ Hospital is at maximum capacity (5/5 Doctors)' : `Capacity: ${count} of 5 doctors assigned (${5 - count} slots available)`}
                            </p>
                          );
                        })()}
                      </div>

                      <div>
                        <label className="block text-slate-700 font-semibold mb-1.5">
                          Hospital Address / Area (Auto-Assigned)
                        </label>
                        <input
                          type="text"
                          readOnly
                          value={doctorForm.hospitalAddress || 'Select a hospital above'}
                          className="w-full px-3.5 py-2.5 rounded-xl bg-slate-100 border border-slate-200 text-slate-600 cursor-not-allowed text-xs"
                        />
                      </div>

                      <div>
                        <label className="block text-slate-700 font-semibold mb-1.5">
                          Consultation Room / Cabin No *
                        </label>
                        <input
                          type="text"
                          required
                          value={doctorForm.roomNo}
                          onChange={(e) => setDoctorForm({ ...doctorForm, roomNo: e.target.value })}
                          placeholder="e.g. OPD Cabin 104"
                          className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-300 text-slate-900 focus:bg-white focus:border-emerald-500 focus:outline-none focus:border-emerald-500"
                        />
                      </div>

                      <div>
                        <label className="block text-slate-700 font-semibold mb-1.5">
                          Consultation Fee (₹ INR) *
                        </label>
                        <input
                          type="number"
                          required
                          value={doctorForm.consultationFee}
                          onChange={(e) => setDoctorForm({ ...doctorForm, consultationFee: e.target.value })}
                          placeholder="e.g. 300"
                          className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-300 text-slate-900 focus:bg-white focus:border-emerald-500 focus:outline-none focus:border-emerald-500 font-mono"
                        />
                        <span className="text-[10px] text-slate-500 mt-1 block">Patient pays at hospital counter or online</span>
                      </div>

                      <div>
                        <label className="block text-slate-700 font-semibold mb-1.5">
                          Doctor Login Mobile Number *
                        </label>
                        <input
                          type="tel"
                          required
                          value={doctorForm.phone}
                          onChange={(e) => setDoctorForm({ ...doctorForm, phone: e.target.value })}
                          placeholder="e.g. 9848012345"
                          className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-300 text-slate-900 focus:bg-white focus:border-emerald-500 focus:outline-none focus:border-emerald-500 font-mono"
                        />
                        {formErrors.phone && <p className="text-rose-500 text-[10px] mt-1 font-semibold">{formErrors.phone}</p>}
                        <span className="text-[10px] text-slate-500 mt-1 block">Credential: Doctor uses this phone to log in</span>
                      </div>

                      <div>
                        <label className="block text-slate-700 font-semibold mb-1.5">
                          Doctor Login Password / PIN *
                        </label>
                        <input
                          type="text"
                          required
                          value={doctorForm.password}
                          onChange={(e) => setDoctorForm({ ...doctorForm, password: e.target.value })}
                          placeholder="e.g. 1234 or doc@pass"
                          className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-300 text-slate-900 focus:bg-white focus:border-emerald-500 focus:outline-none focus:border-emerald-500 font-mono"
                        />
                        {formErrors.password && <p className="text-rose-500 text-[10px] mt-1 font-semibold">{formErrors.password}</p>}
                        <span className="text-[10px] text-slate-500 mt-1 block">Credential: Doctor uses this PIN to log in</span>
                      </div>
                    </div>
                  </div>

                  {/* Section 3: Photo Presets & Bio */}
                  <div className="pt-5 border-t border-slate-200">
                    <h4 className="text-xs font-bold text-indigo-700 uppercase tracking-wider mb-4 flex items-center gap-2">
                      <Users className="w-4 h-4" />
                      3. Doctor Avatar & Professional Bio
                    </h4>

                    <div className="space-y-4 text-xs">
                      <div>
                        <label className="block text-slate-700 font-semibold mb-2">
                          Select Avatar Preset (or paste image URL)
                        </label>
                        <div className="flex items-center gap-3 overflow-x-auto pb-2">
                          {avatarPresets.map((preset, idx) => (
                            <button
                              type="button"
                              key={idx}
                              onClick={() => setDoctorForm({ ...doctorForm, avatar: preset.url })}
                              className={`flex-shrink-0 p-1.5 rounded-2xl border transition flex flex-col items-center gap-1.5 ${doctorForm.avatar === preset.url
                                ? 'border-emerald-500 bg-emerald-50 ring-2 ring-emerald-500/30'
                                : 'border-slate-200 bg-slate-50 hover:border-slate-300'
                                }`}
                            >
                              <img
                                src={preset.url}
                                alt={preset.label}
                                className="w-12 h-12 rounded-xl object-cover"
                              />
                              <span className="text-[10px] text-slate-600 font-medium">{preset.label}</span>
                            </button>
                          ))}
                        </div>

                        <input
                          type="url"
                          value={doctorForm.avatar}
                          onChange={(e) => setDoctorForm({ ...doctorForm, avatar: e.target.value })}
                          placeholder="Or paste external image URL..."
                          className="w-full mt-2 px-3.5 py-2 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 text-xs font-mono"
                        />
                      </div>

                      <div>
                        <label className="block text-slate-700 font-semibold mb-1.5">
                          Professional Bio / Summary
                        </label>
                        <textarea
                          rows="3"
                          value={doctorForm.bio}
                          onChange={(e) => setDoctorForm({ ...doctorForm, bio: e.target.value })}
                          placeholder="Experienced physician treating local patients with personalized care..."
                          className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-300 text-slate-900 focus:bg-white focus:border-emerald-500 focus:outline-none focus:border-emerald-500 text-xs"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Submission Notice & Action */}
                  <div className="pt-5 border-t border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <p className="text-xs text-slate-600">
                      ⚡ Consultation Slot Interval: <strong className="text-emerald-700 font-bold">10 Minutes Max per Patient</strong>.
                    </p>

                    <button
                      type="submit"
                      className="py-3 px-6 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-bold text-xs shadow-md shadow-emerald-600/20 transition flex items-center justify-center gap-2"
                    >
                      <UserPlus className="w-4 h-4" />
                      Add Doctor to Registry
                    </button>
                  </div>
                </form>
              </div>
            </>
          )}
        </div>
      )}

          {/* ----------------- TAB 3: DOCTORS DIRECTORY ----------------- */}
          {activeTab === 'doctors' && (
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                    <Stethoscope className="w-4 h-4 text-emerald-400" />
                    Registered Doctors Roster ({doctors.length})
                  </h3>
                  <p className="text-xs text-slate-400">
                    Doctors configured in TRUESLOT. Each doctor sets their own timings and allotments.
                  </p>
                </div>

                <div className="flex items-center gap-2 flex-wrap">
                  {doctors.length > 0 && (
                    <button
                      onClick={async () => {
                        if (window.confirm('Are you sure you want to delete ALL doctors? This will remove all doctors from both local session and Firestore.')) {
                          await deleteAllDoctors();
                        }
                      }}
                      className="px-3.5 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 font-bold text-xs flex items-center gap-1.5 transition"
                      title="Wipe and delete all doctors"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      Delete All Doctors
                    </button>
                  )}

                  <button
                    onClick={() => setActiveTab('add-doctor')}
                    className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-xs flex items-center gap-1.5 self-start"
                  >
                    <Plus className="w-4 h-4" />
                    Add New Doctor
                  </button>
                </div>
              </div>

              {/* Doctors Table / Cards */}
              <div className="rounded-2xl overflow-hidden border border-slate-200 bg-white shadow-sm">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs text-slate-700">
                    <thead className="bg-slate-50 text-slate-700 font-bold uppercase text-[11px] tracking-wider border-b border-slate-200">
                      <tr>
                        <th className="py-3.5 px-4">Doctor</th>
                        <th className="py-3.5 px-4">Speciality</th>
                        <th className="py-3.5 px-4">Clinic & Cabin</th>
                        <th className="py-3.5 px-4">Timings (Doctor Managed)</th>
                        <th className="py-3.5 px-4">Consultation Fee</th>
                        <th className="py-3.5 px-4">Duration</th>
                        <th className="py-3.5 px-4 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {doctors.map((doc) => (
                        <tr key={doc.doctorId || doc.id} className="hover:bg-slate-50/80 transition">
                          <td className="py-3.5 px-4">
                            <div className="flex items-center gap-3">
                              <img
                                src={doc.avatar}
                                alt={doc.name}
                                className="w-10 h-10 rounded-xl object-cover border border-slate-200 shadow-xs"
                              />
                              <div>
                                <span className="font-bold text-slate-900 block">{doc.name}</span>
                                <span className="text-[11px] text-slate-500 font-medium">{doc.qualifications}</span>
                              </div>
                            </div>
                          </td>
                          <td className="py-3.5 px-4">
                            <span className="font-semibold text-emerald-700">{doc.speciality}</span>
                            <span className="text-[10px] text-slate-500 block">{doc.experienceYears} yrs exp</span>
                          </td>
                          <td className="py-3.5 px-4">
                            <span className="text-slate-900 block font-medium">{doc.hospitalName || doc.clinicName}</span>
                            <span className="text-[10px] text-teal-700 font-mono font-semibold">{doc.roomNo || 'OPD Cabin'}</span>
                          </td>
                          <td className="py-3.5 px-4 font-mono text-[11px] text-slate-700">
                            {doc.timing}
                          </td>
                          <td className="py-3.5 px-4 font-bold text-slate-900">
                            ₹{doc.consultationFee}
                          </td>
                          <td className="py-3.5 px-4">
                            <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-semibold">
                              10 Mins
                            </span>
                          </td>
                          <td className="py-3.5 px-4 text-right space-x-1.5 whitespace-nowrap">
                            <button
                              onClick={() => openEditDoctorModal(doc)}
                              className="px-2.5 py-1 rounded-lg bg-indigo-50 hover:bg-indigo-600 text-indigo-700 hover:text-white border border-indigo-200 text-[11px] font-semibold transition inline-flex items-center gap-1 shadow-2xs"
                              title="Edit doctor profile, fees, and hospital assignment"
                            >
                              <Pencil className="w-3 h-3" />
                              Edit
                            </button>

                            <button
                              onClick={() => navigate('/doctor')}
                              className="px-2.5 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-600 text-emerald-700 hover:text-white border border-emerald-200 text-[11px] font-semibold transition inline-flex items-center gap-1 shadow-2xs"
                              title="Open Doctor Portal to manage schedule"
                            >
                              <ExternalLink className="w-3 h-3" />
                              Doctor Portal
                            </button>

                            <button
                              onClick={() => handleDeleteDoctorConfirm(doc.doctorId || doc.id, doc.name)}
                              className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 border border-transparent hover:border-rose-200 transition inline-flex items-center"
                              title="Remove doctor from registry"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* ----------------- TAB 4: APPOINTMENTS REGISTRY ----------------- */}
          {activeTab === 'appointments' && (
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h3 className="text-base font-bold text-slate-900">Appointments & Slot Registry</h3>
                  <p className="text-xs text-slate-500">All bookings across TRUESLOT clinics with 10-minute slot intervals</p>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={handleExportAppointments}
                    className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-xs flex items-center gap-1.5 border border-slate-300"
                  >
                    <Download className="w-3.5 h-3.5 text-emerald-600" />
                    Download Excel (.xlsx)
                  </button>
                </div>
              </div>

              <div className="rounded-2xl overflow-hidden border border-slate-200 bg-white shadow-sm">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs text-slate-700">
                    <thead className="bg-slate-50 text-slate-700 font-bold uppercase text-[11px] tracking-wider border-b border-slate-200">
                      <tr>
                        <th className="py-3 px-4">Booking Ref</th>
                        <th className="py-3 px-4">Patient</th>
                        <th className="py-3 px-4">Doctor & Hospital</th>
                        <th className="py-3 px-4">Date & 10-Min Slot</th>
                        <th className="py-3 px-4">Status</th>
                        <th className="py-3 px-4">Payment</th>
                        <th className="py-3 px-4 text-right">Admin Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {appointments.map((apt) => (
                        <tr key={apt.appointmentId} className="hover:bg-slate-50/80">
                          <td className="py-3 px-4 font-mono font-bold text-emerald-700">
                            <span className="block">{apt.bookingReference}</span>
                            <span className={`inline-block mt-0.5 px-1.5 py-0.5 rounded text-[9px] font-sans font-bold ${
                              apt.bookingSource === 'ai_voice_booking' || apt.bookingSource === 'inbound_ai_call'
                                ? 'bg-indigo-50 text-indigo-700 border border-indigo-200'
                                : apt.bookingSource === 'hospital_walkin'
                                  ? 'bg-teal-50 text-teal-700 border border-teal-200'
                                  : 'bg-slate-100 text-slate-600 border border-slate-200'
                            }`}>
                              {apt.bookingSource === 'ai_voice_booking' || apt.bookingSource === 'inbound_ai_call'
                                ? 'AI Voice Book'
                                : apt.bookingSource === 'hospital_walkin'
                                  ? 'Walk-In'
                                  : 'Web + AI Confirm'}
                            </span>
                          </td>
                          <td className="py-3 px-4">
                            <span className="font-bold text-slate-900 block">{apt.patientName}</span>
                            <span className="text-[10px] text-slate-500 font-mono">{apt.patientPhone}</span>
                          </td>
                          <td className="py-3 px-4">
                            <span className="block text-slate-900 font-semibold">{apt.doctorName}</span>
                            <span className="text-[10px] text-slate-500">{apt.hospitalName || apt.clinicName}</span>
                          </td>
                          <td className="py-3 px-4">
                            <span className="font-semibold text-slate-900 block">
                              {apt.calendarDate ? `${apt.slotDate} (${apt.calendarDate})` : apt.slotDate}
                            </span>
                            <span className="text-[11px] font-mono text-emerald-700 font-semibold">{apt.slotTime} (10 min)</span>
                          </td>
                          <td className="py-3 px-4">
                            <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${apt.status === 'confirmed'
                              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                              : apt.status === 'completed'
                                ? 'bg-teal-50 text-teal-700 border border-teal-200'
                                : apt.status === 'pending_ai_confirmation'
                                  ? 'bg-amber-50 text-amber-700 border border-amber-200 animate-pulse'
                                  : 'bg-rose-50 text-rose-700 border border-rose-200'
                              }`}>
                              {apt.status}
                            </span>
                          </td>
                          <td className="py-3 px-4 font-semibold text-slate-900">
                            ₹{apt.feeAmount} ({apt.paymentMode})
                          </td>
                          <td className="py-3 px-4 text-right space-x-1">
                            {apt.status === 'pending_ai_confirmation' && (
                              <button
                                onClick={() => confirmAppointment(apt.appointmentId)}
                                className="px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-700 hover:bg-emerald-600 hover:text-white border border-emerald-200 text-[11px] font-semibold transition"
                              >
                                Manual Confirm
                              </button>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* ----------------- TAB 5: SMART AI TELECALLER ----------------- */}
          {activeTab === 'calls' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-base font-bold text-slate-900">Automated AI Telecalling Records</h3>
                  <p className="text-xs text-slate-500">Outbound confirmation calls &amp; inbound AI voice appointment bookings</p>
                </div>
                <button
                  onClick={handleExportAiCalls}
                  className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-xs flex items-center gap-1.5 shadow-xs"
                >
                  <FileSpreadsheet className="w-3.5 h-3.5" />
                  Download Excel Log
                </button>
              </div>

              <div className="rounded-2xl overflow-hidden border border-slate-200 bg-white shadow-sm">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs text-slate-700">
                    <thead className="bg-slate-50 text-slate-700 font-bold uppercase text-[11px] tracking-wider border-b border-slate-200">
                      <tr>
                        <th className="py-3 px-4">Call ID</th>
                        <th className="py-3 px-4">Booking Ref</th>
                        <th className="py-3 px-4">Patient</th>
                        <th className="py-3 px-4">Doctor & Hospital</th>
                        <th className="py-3 px-4">Lang</th>
                        <th className="py-3 px-4">Duration</th>
                        <th className="py-3 px-4">Outcome</th>
                        <th className="py-3 px-4">Est. Cost</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {callLogs.map((call) => (
                        <tr key={call.callId} className="hover:bg-slate-50/80">
                          <td className="py-3 px-4 font-mono text-emerald-700 font-bold">
                            <span className="block">{call.callId}</span>
                            <span className={`inline-block mt-0.5 px-1.5 py-0.5 rounded text-[9px] font-sans font-bold ${
                              call.callType === 'inbound_booking'
                                ? 'bg-indigo-50 text-indigo-700 border border-indigo-200'
                                : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            }`}>
                              {call.callType === 'inbound_booking' ? 'Inbound AI Book' : 'Outbound Confirm'}
                            </span>
                          </td>
                          <td className="py-3 px-4 font-mono text-slate-700">{call.bookingReference}</td>
                          <td className="py-3 px-4">
                            <span className="font-bold text-slate-900 block">{call.patientName}</span>
                            <span className="text-[10px] text-slate-500 font-mono">{call.patientPhoneMasked}</span>
                          </td>
                          <td className="py-3 px-4">
                            <span className="block text-slate-900 font-semibold">{call.doctorName}</span>
                            <span className="text-[10px] text-slate-500">{call.hospitalName || call.clinicName}</span>
                          </td>
                          <td className="py-3 px-4 text-slate-700 font-medium">{call.language}</td>
                          <td className="py-3 px-4 font-mono text-slate-700">{call.durationSeconds}s</td>
                          <td className="py-3 px-4">
                            <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${call.outcome === 'confirmed'
                              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                              : call.outcome === 'declined'
                                ? 'bg-rose-50 text-rose-700 border border-rose-200'
                                : 'bg-amber-50 text-amber-700 border border-amber-200'
                              }`}>
                              {call.outcome}
                            </span>
                          </td>
                          <td className="py-3 px-4 font-mono font-semibold text-slate-900">₹{(call.estimatedCostPaise / 100).toFixed(2)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* ----------------- TAB 6: HOSPITALS ----------------- */}
          {(activeTab === 'hospitals' || activeTab === 'clinics') && (
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                    <Building2 className="w-5 h-5 text-emerald-600" />
                    Partner Hospitals & Clinics ({(hospitals || []).length})
                  </h3>
                  <p className="text-xs text-slate-500">
                    Manage healthcare centers, locations, contact phone numbers, subscription tiers, and facilities.
                  </p>
                </div>

                <div className="flex items-center gap-2 flex-wrap">
                  {(hospitals || []).length > 0 && (
                    <button
                      onClick={() => {
                        setConfirmDialog({
                          title: 'Delete All Hospitals?',
                          message: 'Are you sure you want to delete ALL hospitals? This will permanently wipe all hospitals from both local session and Firestore.',
                          confirmText: 'Yes, Delete All Hospitals',
                          isDanger: true,
                          onConfirm: async () => {
                            await deleteAllHospitals();
                            setHospitalSuccessMsg('All hospitals deleted successfully.');
                            setTimeout(() => setHospitalSuccessMsg(''), 5000);
                          }
                        });
                      }}
                      className="px-3.5 py-2.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 font-bold text-xs flex items-center gap-1.5 transition"
                      title="Wipe and delete all hospitals"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      Delete All Hospitals
                    </button>
                  )}

                  <button
                    onClick={openAddHospitalModal}
                    className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-bold text-xs flex items-center gap-2 shadow-md shadow-emerald-600/20 transition self-start"
                  >
                    <Plus className="w-4 h-4" />
                    Add New Hospital
                  </button>
                </div>
              </div>

              {/* Success / Error notification */}
              {hospitalSuccessMsg && (
                <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-300 text-emerald-800 text-xs flex items-center justify-between shadow-xs animate-fadeIn">
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                    <span className="font-semibold">{hospitalSuccessMsg}</span>
                  </div>
                  <button onClick={() => setHospitalSuccessMsg('')} className="text-emerald-700 hover:text-emerald-950 p-1">
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}

              {hospitalErrorMsg && (
                <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-300 text-rose-800 text-xs flex items-center justify-between shadow-xs animate-fadeIn">
                  <div className="flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4 text-rose-600 flex-shrink-0" />
                    <span className="font-semibold">{hospitalErrorMsg}</span>
                  </div>
                  <button onClick={() => setHospitalErrorMsg('')} className="text-rose-700 hover:text-rose-950 p-1">
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}

              {/* Search input */}
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={hospitalSearchTerm}
                  onChange={(e) => setHospitalSearchTerm(e.target.value)}
                  placeholder="Search hospital by name, area, phone, district..."
                  className="w-full pl-10 pr-4 py-2 rounded-xl bg-white border border-slate-200 text-xs text-slate-900 focus:outline-none focus:border-emerald-500 shadow-2xs"
                />
              </div>

              {/* Hospitals Grid */}
              {(() => {
                const hospitalList = (hospitals || clinics || []).filter(h => {
                  if (!hospitalSearchTerm.trim()) return true;
                  const q = hospitalSearchTerm.toLowerCase();
                  return (
                    h.name?.toLowerCase().includes(q) ||
                    h.address?.toLowerCase().includes(q) ||
                    h.area?.toLowerCase().includes(q) ||
                    h.district?.toLowerCase().includes(q) ||
                    h.phone?.toLowerCase().includes(q)
                  );
                });

                if (hospitalList.length === 0) {
                  return (
                    <div className="p-12 text-center rounded-2xl bg-white border border-slate-200 text-slate-500 text-xs shadow-sm space-y-3">
                      <Building2 className="w-10 h-10 text-slate-300 mx-auto" />
                      <p className="font-semibold text-slate-700">No partner hospitals found</p>
                      <p className="text-[11px] text-slate-400 max-w-sm mx-auto">
                        {hospitalSearchTerm ? 'No hospitals match your search term.' : 'Click "Add New Hospital" above to add your first healthcare facility.'}
                      </p>
                      <button
                        onClick={openAddHospitalModal}
                        className="px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-xs inline-flex items-center gap-1.5"
                      >
                        <Plus className="w-4 h-4" />
                        Add Hospital
                      </button>
                    </div>
                  );
                }

                return (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {hospitalList.map(hosp => {
                      const hospId = hosp.hospitalId || hosp.clinicId;
                      const associatedDoctors = doctors.filter(
                        d => d.hospitalId === hospId || d.clinicId === hospId || d.hospitalName === hosp.name || d.clinicName === hosp.name
                      );

                      return (
                        <div
                          key={hospId}
                          className="p-5 rounded-2xl bg-white border border-slate-200 shadow-sm hover:shadow-md transition flex flex-col justify-between gap-4"
                        >
                          <div className="space-y-3">
                            {/* Header with image & name */}
                            <div className="flex items-start gap-3.5">
                              <img
                                src={hosp.image || hospitalImagePresets[0].url}
                                alt={hosp.name}
                                className="w-16 h-16 rounded-xl object-cover border border-slate-200 shadow-2xs flex-shrink-0"
                              />
                              <div className="min-w-0 flex-1">
                                <div className="flex items-center gap-2 flex-wrap">
                                  <h4 className="text-sm font-bold text-slate-900 truncate">{hosp.name}</h4>
                                  <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-semibold">
                                    Verified
                                  </span>
                                </div>
                                <p className="text-xs text-slate-500 flex items-center gap-1 mt-1 truncate">
                                  <MapPin className="w-3.5 h-3.5 text-slate-400 flex-shrink-0" />
                                  <span>{hosp.address}{hosp.area ? `, ${hosp.area}` : ''}{hosp.district ? `, ${hosp.district}` : ''}</span>
                                </p>
                                <p className="text-xs text-slate-600 flex items-center gap-1 mt-0.5 font-mono">
                                  <Phone className="w-3 h-3 text-slate-400 flex-shrink-0" />
                                  <span>{hosp.phone}</span>
                                </p>
                              </div>
                            </div>

                            {/* Details pills */}
                            <div className="flex items-center gap-2 flex-wrap pt-2 border-t border-slate-100 text-[11px]">
                              <span className="px-2 py-0.5 rounded-lg bg-teal-50 text-teal-800 border border-teal-200 font-semibold">
                                Plan: {hosp.subscriptionPlan || 'AI Receptionist'}
                              </span>
                              <span className={`px-2 py-0.5 rounded-lg border font-bold flex items-center gap-1 ${
                                associatedDoctors.length >= 5
                                  ? 'bg-rose-50 text-rose-700 border-rose-300'
                                  : 'bg-emerald-50 text-emerald-800 border-emerald-300'
                              }`}>
                                <Stethoscope className="w-3 h-3" />
                                {associatedDoctors.length}/5 Doctors {associatedDoctors.length >= 5 ? '(Full)' : ''}
                              </span>
                              {hosp.rating !== undefined && hosp.rating !== null && (
                                <span className="px-2 py-0.5 rounded-lg bg-amber-50 text-amber-800 border border-amber-200 font-semibold">
                                  ★ {hosp.rating} ({hosp.totalReviews || 0} reviews)
                                </span>
                              )}
                            </div>

                            {/* Facilities tags */}
                            {hosp.facilities && hosp.facilities.length > 0 && (
                              <div className="flex items-center gap-1.5 flex-wrap">
                                {hosp.facilities.map((f, idx) => (
                                  <span key={idx} className="text-[10px] px-2 py-0.5 rounded-md bg-slate-50 border border-slate-200 text-slate-600">
                                    {f}
                                  </span>
                                ))}
                              </div>
                            )}
                          </div>

                          {/* Action buttons */}
                          <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2 flex-wrap">
                            <div>
                              {associatedDoctors.length < 5 ? (
                                <button
                                  onClick={() => openAddDoctorForHospital(hosp)}
                                  className="px-3 py-1.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white text-xs font-bold transition flex items-center gap-1.5 shadow-2xs"
                                  title="Add a doctor to this hospital"
                                >
                                  <UserPlus className="w-3.5 h-3.5" />
                                  Add Doctor ({5 - associatedDoctors.length} left)
                                </button>
                              ) : (
                                <span className="text-[11px] font-semibold text-rose-700 bg-rose-50 px-2.5 py-1 rounded-lg border border-rose-200">
                                  Hospital Full (5/5 Max)
                                </span>
                              )}
                            </div>

                            <div className="flex items-center gap-2">
                              <button
                                onClick={() => openEditHospitalModal(hosp)}
                                className="px-3 py-1.5 rounded-xl bg-slate-50 hover:bg-emerald-600 text-slate-700 hover:text-white border border-slate-200 hover:border-emerald-600 text-xs font-semibold transition flex items-center gap-1.5 shadow-2xs"
                                title="Edit Hospital details, address, plan, facilities"
                              >
                                <Pencil className="w-3.5 h-3.5" />
                                Edit Hospital
                              </button>

                              <button
                                onClick={() => handleDeleteHospital(hospId, hosp.name)}
                                className="px-3 py-1.5 rounded-xl bg-rose-50 hover:bg-rose-600 text-rose-700 hover:text-white border border-rose-200 hover:border-rose-600 text-xs font-semibold transition flex items-center gap-1.5 shadow-2xs"
                                title="Delete Hospital from TRUESLOT"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                                Delete
                              </button>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                );
              })()}
            </div>
          )}

          {/* ----------------- TAB 7: SUBSCRIPTIONS & MRR ----------------- */}
          {activeTab === 'subscriptions' && (
            <div className="space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <h3 className="text-base font-bold text-slate-900">Hospital Monetization Plans</h3>
                    <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-bold flex items-center gap-1">
                      <Database className="w-3 h-3 text-emerald-600" />
                      Live in Cloud Firestore
                    </span>
                  </div>
                  <p className="text-xs text-slate-500">Total Platform MRR: <strong className="text-indigo-700 font-bold">₹{totalMRR.toLocaleString()} / month</strong></p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {(subscriptionPlans || []).map(plan => (
                  <div key={plan.planId} className="p-6 rounded-2xl bg-white border border-slate-200 shadow-sm flex flex-col justify-between">
                    <div>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 inline-block mb-3">
                        {plan.badge}
                      </span>
                      <h4 className="text-lg font-bold text-slate-900">{plan.name}</h4>
                      <p className="text-2xl font-bold text-slate-900 mt-2">
                        ₹{plan.priceRupees}
                        <span className="text-xs font-normal text-slate-500"> / month</span>
                      </p>

                      <ul className="mt-4 space-y-2 text-xs text-slate-600">
                        {plan.features.map((f, i) => (
                          <li key={i} className="flex items-center gap-2">
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 flex-shrink-0" />
                            <span>{f}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div className="mt-6 pt-4 border-t border-slate-100 text-xs text-slate-500">
                      Allowance: <strong className="text-slate-900 font-bold">{plan.callAllowanceMinutes} Calling Minutes</strong>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ----------------- TAB 8: POLICIES & TIMEOUTS ----------------- */}
          {activeTab === 'settings' && (
            <div className="p-6 rounded-2xl bg-white border border-slate-200 shadow-sm space-y-6 max-w-2xl">
              <h3 className="text-base font-bold text-slate-900">Operational Policies & Timeouts</h3>
              <p className="text-xs text-slate-500 -mt-4">
                Changes take effect immediately across all booking transactions and background hold timers.
              </p>

              <div className="space-y-4 text-xs">
                <div>
                  <label className="block text-slate-700 font-semibold mb-1.5">
                    Temporary Slot Hold Timeout (Minutes)
                  </label>
                  <input
                    type="number"
                    value={systemPolicies.holdTimeoutMinutes}
                    onChange={(e) => setSystemPolicies({ ...systemPolicies, holdTimeoutMinutes: parseInt(e.target.value, 10) || 15 })}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-300 text-slate-900 focus:bg-white focus:border-emerald-500 font-mono"
                  />
                  <span className="text-slate-500 text-[11px] mt-1 block">Proposed default is 15 minutes before unconfirmed slot is released.</span>
                </div>

                <div>
                  <label className="block text-slate-700 font-semibold mb-1.5">
                    First Automated AI Call Delay (Seconds)
                  </label>
                  <input
                    type="number"
                    value={systemPolicies.firstCallDelaySeconds}
                    onChange={(e) => setSystemPolicies({ ...systemPolicies, firstCallDelaySeconds: parseInt(e.target.value, 10) || 15 })}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-300 text-slate-900 focus:bg-white focus:border-emerald-500 font-mono"
                  />
                  <span className="text-slate-500 text-[11px] mt-1 block">Time elapsed before initiating the outbound AI confirmation call.</span>
                </div>

                <div>
                  <label className="block text-slate-700 font-semibold mb-1.5">
                    Max Retries for Unanswered Calls
                  </label>
                  <input
                    type="number"
                    value={systemPolicies.maxRetries}
                    onChange={(e) => setSystemPolicies({ ...systemPolicies, maxRetries: parseInt(e.target.value, 10) || 3 })}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-300 text-slate-900 focus:bg-white focus:border-emerald-500 font-mono"
                  />
                </div>
              </div>
            </div>
          )}

          {/* ----------------- TAB 9: WEBSITE PERFORMANCE, ANALYTICS & ERROR LOGS ----------------- */}
          {activeTab === 'performance' && (
            <WebsitePerformanceTab
              appointments={appointments}
              doctors={doctors}
              hospitals={hospitals}
              callLogs={callLogs}
              hospitalStaff={hospitalStaff}
              firebaseStatus={firebaseStatus}
              firebaseError={firebaseError}
              outperoStatus={outperoStatus}
            />
          )}
        </main>
      </div>

      {/* ----------------- MODAL: ADD / EDIT HOSPITAL ----------------- */}
      {isHospitalModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-slate-900/60 backdrop-blur-sm overflow-hidden animate-fadeIn">
          <div className="relative w-full max-w-2xl max-h-[92vh] flex flex-col rounded-3xl overflow-hidden bg-white border border-slate-200 shadow-2xl text-slate-900 font-sans">
            {/* Header */}
            <div className="px-6 py-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between flex-shrink-0">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center">
                  <Building2 className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900">
                    {editingHospital ? 'Edit Partner Hospital' : 'Add New Partner Hospital'}
                  </h3>
                  <p className="text-xs text-slate-500">
                    {editingHospital ? 'Update hospital details, contact number, or subscription plan' : 'Onboard a hospital or clinic to TRUESLOT'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsHospitalModalOpen(false)}
                className="p-2 rounded-full bg-slate-100 text-slate-500 hover:text-slate-800 hover:bg-slate-200 transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Scrollable Form */}
            <form onSubmit={handleSaveHospital} className="flex-1 flex flex-col min-h-0 overflow-hidden">
              <div className="flex-1 overflow-y-auto p-6 space-y-4 text-xs">
                {hospitalErrorMsg && (
                  <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 font-semibold flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4 text-rose-600 flex-shrink-0" />
                    <span>{hospitalErrorMsg}</span>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="sm:col-span-2">
                    <label className="block text-slate-700 font-bold mb-1">Hospital / Clinic Name *</label>
                    <input
                      type="text"
                      required
                      value={hospitalForm.name}
                      onChange={(e) => setHospitalForm({ ...hospitalForm, name: e.target.value })}
                      placeholder="e.g. Apollo Multi-Speciality Hospital"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-300 text-slate-900 focus:bg-white focus:border-emerald-500 text-xs"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label className="block text-slate-700 font-bold mb-1">Street Address *</label>
                    <input
                      type="text"
                      required
                      value={hospitalForm.address}
                      onChange={(e) => setHospitalForm({ ...hospitalForm, address: e.target.value })}
                      placeholder="e.g. Near Rajarajeshwara Temple, Bypass Road"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-300 text-slate-900 focus:bg-white focus:border-emerald-500 text-xs"
                    />
                  </div>

                  <div>
                    <label className="block text-slate-700 font-bold mb-1">Area / Landmark</label>
                    <input
                      type="text"
                      value={hospitalForm.area}
                      onChange={(e) => setHospitalForm({ ...hospitalForm, area: e.target.value })}
                      placeholder="e.g. Temple Road or Main Road"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-300 text-slate-900 focus:bg-white focus:border-emerald-500 text-xs"
                    />
                  </div>

                  <div>
                    <label className="block text-slate-700 font-bold mb-1">District</label>
                    <input
                      type="text"
                      value={hospitalForm.district}
                      onChange={(e) => setHospitalForm({ ...hospitalForm, district: e.target.value })}
                      placeholder="e.g. Vemulawada or Sircilla"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-300 text-slate-900 focus:bg-white focus:border-emerald-500 text-xs"
                    />
                  </div>

                  <div>
                    <label className="block text-slate-700 font-bold mb-1">Contact Phone *</label>
                    <input
                      type="text"
                      required
                      value={hospitalForm.phone}
                      onChange={(e) => setHospitalForm({ ...hospitalForm, phone: e.target.value })}
                      placeholder="e.g. +91 8723 234567"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-300 text-slate-900 focus:bg-white focus:border-emerald-500 font-mono text-xs"
                    />
                  </div>

                  <div>
                    <label className="block text-slate-700 font-bold mb-1">Subscription Plan</label>
                    <select
                      value={hospitalForm.subscriptionPlan}
                      onChange={(e) => setHospitalForm({ ...hospitalForm, subscriptionPlan: e.target.value })}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-300 text-slate-900 focus:bg-white focus:border-emerald-500 text-xs"
                    >
                      <option value="AI Receptionist">AI Receptionist (₹1,999/mo)</option>
                      <option value="Professional">Professional (₹999/mo)</option>
                      <option value="Starter">Starter (₹499/mo)</option>
                    </select>
                  </div>

                  <div className="sm:col-span-2 p-3.5 rounded-2xl bg-amber-50/70 border border-amber-200 space-y-2">
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <label className="block text-slate-800 font-bold">
                        Initial / Admin Managed Hospital Rating (★ 1.0 – 5.0)
                      </label>
                      <span className="px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-800 border border-amber-300 font-mono font-bold text-xs">
                        ★ {hospitalForm.rating || '5.0'}
                      </span>
                    </div>
                    <div className="flex items-center gap-3 flex-wrap">
                      <input
                        type="number"
                        step="0.1"
                        min="1.0"
                        max="5.0"
                        value={hospitalForm.rating}
                        onChange={(e) => setHospitalForm({ ...hospitalForm, rating: e.target.value })}
                        className="w-24 px-3 py-2 rounded-xl bg-white border border-amber-300 text-slate-900 font-mono font-bold text-xs focus:outline-none focus:border-amber-500"
                      />
                      <div className="flex items-center gap-1.5 flex-wrap">
                        {['3.5', '4.0', '4.5', '4.8', '5.0'].map((preset) => (
                          <button
                            key={preset}
                            type="button"
                            onClick={() => setHospitalForm({ ...hospitalForm, rating: preset })}
                            className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition ${
                              String(hospitalForm.rating) === preset
                                ? 'bg-amber-500 text-white border-amber-600'
                                : 'bg-white text-amber-800 border-amber-200 hover:bg-amber-100'
                            }`}
                          >
                            ★ {preset}
                          </button>
                        ))}
                      </div>
                    </div>
                    <p className="text-[11px] text-amber-900/80">
                      Set your preferred initial rating for this hospital. Patient ratings submitted after completed appointments will automatically update this rating.
                    </p>
                  </div>
                </div>

                {/* Preset hospital photo selector */}
                <div className="pt-2 border-t border-slate-200">
                  <label className="block text-slate-700 font-bold mb-1.5">Hospital Photo</label>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mb-2">
                    {hospitalImagePresets.map((preset, idx) => (
                      <button
                        type="button"
                        key={idx}
                        onClick={() => setHospitalForm({ ...hospitalForm, image: preset.url })}
                        className={`p-1.5 rounded-xl border transition text-left flex flex-col items-center gap-1 ${
                          hospitalForm.image === preset.url
                            ? 'border-emerald-500 bg-emerald-50 ring-2 ring-emerald-500/30'
                            : 'border-slate-200 bg-slate-50 hover:border-slate-300'
                        }`}
                      >
                        <img src={preset.url} alt={preset.label} className="w-full h-12 object-cover rounded-lg" />
                        <span className="text-[10px] text-slate-600 truncate w-full text-center">{preset.label}</span>
                      </button>
                    ))}
                  </div>
                  <input
                    type="url"
                    value={hospitalForm.image}
                    onChange={(e) => setHospitalForm({ ...hospitalForm, image: e.target.value })}
                    placeholder="Or paste custom image URL..."
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-slate-800 text-xs font-mono"
                  />
                </div>

                {/* Facilities Checkboxes */}
                <div className="pt-2 border-t border-slate-200">
                  <label className="block text-slate-700 font-bold mb-2">Key Facilities Offered</label>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                    {commonHospitalFacilities.map((fac) => {
                      const isChecked = hospitalForm.facilities.includes(fac);
                      return (
                        <button
                          type="button"
                          key={fac}
                          onClick={() => toggleFacility(fac)}
                          className={`px-3 py-2 rounded-xl border text-left text-xs font-medium transition flex items-center gap-2 ${
                            isChecked
                              ? 'bg-emerald-50 border-emerald-400 text-emerald-800 font-semibold'
                              : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
                          }`}
                        >
                          <span className={`w-4 h-4 rounded-md flex items-center justify-center border text-[10px] ${
                            isChecked ? 'bg-emerald-600 border-emerald-600 text-white' : 'border-slate-300 bg-white'
                          }`}>
                            {isChecked && '✓'}
                          </span>
                          <span className="truncate">{fac}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Modal Footer */}
              <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 flex items-center justify-end gap-3 flex-shrink-0">
                <button
                  type="button"
                  onClick={() => setIsHospitalModalOpen(false)}
                  className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-xs transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-bold text-xs shadow-md shadow-emerald-600/20 transition flex items-center gap-1.5"
                >
                  <Check className="w-4 h-4" />
                  {editingHospital ? 'Save Changes' : 'Add Hospital'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ----------------- MODAL: EDIT DOCTOR ----------------- */}
      {editingDoctor && editDoctorForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-slate-900/60 backdrop-blur-sm overflow-hidden animate-fadeIn">
          <div className="relative w-full max-w-3xl max-h-[92vh] flex flex-col rounded-3xl overflow-hidden bg-white border border-slate-200 shadow-2xl text-slate-900 font-sans">
            {/* Header */}
            <div className="px-6 py-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between flex-shrink-0">
              <div className="flex items-center gap-3">
                <img
                  src={editDoctorForm.avatar}
                  alt={editDoctorForm.name}
                  className="w-11 h-11 rounded-xl object-cover border border-slate-200 shadow-2xs flex-shrink-0"
                />
                <div>
                  <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                    Edit Doctor: {editingDoctor.name}
                    <span className="px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200 text-[10px] font-bold">
                      Admin Edit
                    </span>
                  </h3>
                  <p className="text-xs text-slate-500">
                    Update doctor profile, assigned hospital, room cabin, consultation fee, and login credentials.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setEditingDoctor(null)}
                className="p-2 rounded-full bg-slate-100 text-slate-500 hover:text-slate-800 hover:bg-slate-200 transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Scrollable Form */}
            <form onSubmit={handleSaveDoctorEdit} className="flex-1 flex flex-col min-h-0 overflow-hidden">
              <div className="flex-1 overflow-y-auto p-6 space-y-5 text-xs">
                {editDoctorErrors.general && (
                  <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 font-semibold flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4 text-rose-600 flex-shrink-0" />
                    <span>{editDoctorErrors.general}</span>
                  </div>
                )}

                {/* Section 1: Professional Profile */}
                <div>
                  <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider mb-3 flex items-center gap-1.5">
                    <Stethoscope className="w-4 h-4 text-emerald-600" />
                    1. Professional Identity & Speciality
                  </h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <div>
                      <label className="block text-slate-700 font-bold mb-1">Doctor Name (English) *</label>
                      <input
                        type="text"
                        required
                        value={editDoctorForm.name}
                        onChange={(e) => setEditDoctorForm({ ...editDoctorForm, name: e.target.value })}
                        className="w-full px-3.5 py-2 rounded-xl bg-slate-50 border border-slate-300 text-slate-900 focus:bg-white focus:border-emerald-500"
                      />
                      {editDoctorErrors.name && <p className="text-rose-500 text-[10px] mt-1">{editDoctorErrors.name}</p>}
                    </div>

                    <div>
                      <label className="block text-slate-700 font-bold mb-1">Doctor Name (Telugu)</label>
                      <input
                        type="text"
                        value={editDoctorForm.nameTelugu}
                        onChange={(e) => setEditDoctorForm({ ...editDoctorForm, nameTelugu: e.target.value })}
                        placeholder="e.g. డాక్టర్ రాజేష్ శర్మ"
                        className="w-full px-3.5 py-2 rounded-xl bg-slate-50 border border-slate-300 text-slate-900 focus:bg-white focus:border-emerald-500"
                      />
                    </div>

                    <div>
                      <label className="block text-slate-700 font-bold mb-1">Speciality *</label>
                      <select
                        value={editDoctorForm.speciality}
                        onChange={(e) => setEditDoctorForm({ ...editDoctorForm, speciality: e.target.value })}
                        className="w-full px-3.5 py-2 rounded-xl bg-slate-50 border border-slate-300 text-slate-900 focus:bg-white focus:border-emerald-500"
                      >
                        {specialitiesList.map((spec) => (
                          <option key={spec} value={spec}>{spec}</option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-slate-700 font-bold mb-1">Sub-Speciality / Focus</label>
                      <input
                        type="text"
                        value={editDoctorForm.subSpeciality}
                        onChange={(e) => setEditDoctorForm({ ...editDoctorForm, subSpeciality: e.target.value })}
                        placeholder="e.g. Diabetes, Hypertension"
                        className="w-full px-3.5 py-2 rounded-xl bg-slate-50 border border-slate-300 text-slate-900 focus:bg-white focus:border-emerald-500"
                      />
                    </div>

                    <div>
                      <label className="block text-slate-700 font-bold mb-1">Qualifications *</label>
                      <input
                        type="text"
                        required
                        value={editDoctorForm.qualifications}
                        onChange={(e) => setEditDoctorForm({ ...editDoctorForm, qualifications: e.target.value })}
                        placeholder="e.g. MBBS, MD (General Medicine)"
                        className="w-full px-3.5 py-2 rounded-xl bg-slate-50 border border-slate-300 text-slate-900 focus:bg-white focus:border-emerald-500"
                      />
                    </div>

                    <div>
                      <label className="block text-slate-700 font-bold mb-1">Years of Experience</label>
                      <input
                        type="number"
                        value={editDoctorForm.experienceYears}
                        onChange={(e) => setEditDoctorForm({ ...editDoctorForm, experienceYears: e.target.value })}
                        className="w-full px-3.5 py-2 rounded-xl bg-slate-50 border border-slate-300 text-slate-900 focus:bg-white focus:border-emerald-500 font-mono"
                      />
                    </div>
                  </div>
                </div>

                {/* Section 2: Hospital Assignment & Fees */}
                <div className="pt-4 border-t border-slate-200">
                  <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider mb-3 flex items-center gap-1.5">
                    <Building2 className="w-4 h-4 text-emerald-600" />
                    2. Hospital Assignment, Cabin & Consultation Fee
                  </h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <div>
                      <label className="block text-slate-700 font-bold mb-1">Assigned Hospital *</label>
                      <select
                        value={editDoctorForm.hospitalId}
                        onChange={(e) => {
                          const selected = hospitals.find(h => (h.hospitalId === e.target.value || h.clinicId === e.target.value));
                          setEditDoctorForm({
                            ...editDoctorForm,
                            hospitalId: e.target.value,
                            hospitalName: selected ? selected.name : editDoctorForm.hospitalName,
                            hospitalAddress: selected ? `${selected.address}, ${selected.area || ''}` : editDoctorForm.hospitalAddress,
                          });
                        }}
                        className="w-full px-3.5 py-2 rounded-xl bg-slate-50 border border-slate-300 text-slate-900 focus:bg-white focus:border-emerald-500"
                      >
                        {hospitals.map((hosp) => {
                          const hId = hosp.hospitalId || hosp.clinicId;
                          const currentDoctorHospId = editingDoctor.hospitalId || editingDoctor.clinicId;
                          const count = doctors.filter(d => 
                            (d.hospitalId === hId || d.clinicId === hId) && 
                            (d.doctorId !== editingDoctor.doctorId && d.id !== editingDoctor.doctorId)
                          ).length;
                          const isFull = count >= 5 && hId !== currentDoctorHospId;
                          return (
                            <option key={hId} value={hId} disabled={isFull}>
                              {hosp.name} ({count}/5 Doctors){isFull ? ' - [MAX 5 REACHED]' : ''}
                            </option>
                          );
                        })}
                      </select>
                    </div>

                    <div>
                      <label className="block text-slate-700 font-bold mb-1">Consultation Room / Cabin No *</label>
                      <input
                        type="text"
                        required
                        value={editDoctorForm.roomNo}
                        onChange={(e) => setEditDoctorForm({ ...editDoctorForm, roomNo: e.target.value })}
                        placeholder="e.g. OPD Cabin 104"
                        className="w-full px-3.5 py-2 rounded-xl bg-slate-50 border border-slate-300 text-slate-900 focus:bg-white focus:border-emerald-500"
                      />
                    </div>

                    <div>
                      <label className="block text-slate-700 font-bold mb-1">Consultation Fee (₹ INR) *</label>
                      <input
                        type="number"
                        required
                        value={editDoctorForm.consultationFee}
                        onChange={(e) => setEditDoctorForm({ ...editDoctorForm, consultationFee: e.target.value })}
                        className="w-full px-3.5 py-2 rounded-xl bg-slate-50 border border-slate-300 text-slate-900 focus:bg-white focus:border-emerald-500 font-mono"
                      />
                    </div>

                    <div>
                      <label className="block text-slate-700 font-bold mb-1">Doctor Login Mobile Number *</label>
                      <input
                        type="tel"
                        required
                        value={editDoctorForm.phone}
                        onChange={(e) => setEditDoctorForm({ ...editDoctorForm, phone: e.target.value })}
                        className="w-full px-3.5 py-2 rounded-xl bg-slate-50 border border-slate-300 text-slate-900 focus:bg-white focus:border-emerald-500 font-mono"
                      />
                      {editDoctorErrors.phone && <p className="text-rose-500 text-[10px] mt-1">{editDoctorErrors.phone}</p>}
                    </div>

                    <div>
                      <label className="block text-slate-700 font-bold mb-1">Doctor Login Password / PIN *</label>
                      <input
                        type="text"
                        required
                        value={editDoctorForm.password}
                        onChange={(e) => setEditDoctorForm({ ...editDoctorForm, password: e.target.value })}
                        className="w-full px-3.5 py-2 rounded-xl bg-slate-50 border border-slate-300 text-slate-900 focus:bg-white focus:border-emerald-500 font-mono"
                      />
                    </div>
                  </div>
                </div>

                {/* Section 3: Avatar & Bio */}
                <div className="pt-4 border-t border-slate-200">
                  <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider mb-2">
                    Doctor Avatar & Bio
                  </h4>
                  <div className="space-y-3">
                    <div className="flex items-center gap-2 overflow-x-auto pb-1">
                      {avatarPresets.map((preset, idx) => (
                        <button
                          type="button"
                          key={idx}
                          onClick={() => setEditDoctorForm({ ...editDoctorForm, avatar: preset.url })}
                          className={`flex-shrink-0 p-1 rounded-xl border transition flex flex-col items-center gap-1 ${
                            editDoctorForm.avatar === preset.url
                              ? 'border-emerald-500 bg-emerald-50 ring-2 ring-emerald-500/30'
                              : 'border-slate-200 bg-slate-50'
                          }`}
                        >
                          <img src={preset.url} alt={preset.label} className="w-10 h-10 rounded-lg object-cover" />
                        </button>
                      ))}
                    </div>

                    <textarea
                      rows="2"
                      value={editDoctorForm.bio}
                      onChange={(e) => setEditDoctorForm({ ...editDoctorForm, bio: e.target.value })}
                      placeholder="Doctor summary bio..."
                      className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-300 text-slate-900 focus:bg-white focus:border-emerald-500 text-xs"
                    />
                  </div>
                </div>
              </div>

              {/* Modal Footer */}
              <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 flex items-center justify-end gap-3 flex-shrink-0">
                <button
                  type="button"
                  onClick={() => setEditingDoctor(null)}
                  className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-xs transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-bold text-xs shadow-md shadow-emerald-600/20 transition flex items-center gap-1.5"
                >
                  <Check className="w-4 h-4" />
                  Save Doctor Profile
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ----------------- IN-APP CONFIRMATION DIALOG ----------------- */}
      {confirmDialog && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-fadeIn">
          <div className="w-full max-w-md bg-white rounded-3xl border border-slate-200 shadow-2xl p-6 space-y-4 text-slate-900">
            <div className="flex items-center gap-3">
              <div className={`w-10 h-10 rounded-2xl flex items-center justify-center flex-shrink-0 ${confirmDialog.isDanger ? 'bg-rose-50 text-rose-600 border border-rose-200' : 'bg-emerald-50 text-emerald-600 border border-emerald-200'}`}>
                {confirmDialog.isDanger ? <AlertTriangle className="w-5 h-5" /> : <CheckCircle2 className="w-5 h-5" />}
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-900">{confirmDialog.title || 'Are you sure?'}</h3>
                <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">{confirmDialog.message}</p>
              </div>
            </div>

            <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setConfirmDialog(null)}
                className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold transition"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={async () => {
                  const onConfirm = confirmDialog.onConfirm;
                  setConfirmDialog(null);
                  if (onConfirm) await onConfirm();
                }}
                className={`px-4 py-2 rounded-xl text-white text-xs font-bold transition shadow-sm ${
                  confirmDialog.isDanger
                    ? 'bg-rose-600 hover:bg-rose-500'
                    : 'bg-emerald-600 hover:bg-emerald-500'
                }`}
              >
                {confirmDialog.confirmText || 'Confirm'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
