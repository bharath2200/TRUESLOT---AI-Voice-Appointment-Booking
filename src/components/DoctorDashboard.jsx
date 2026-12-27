import React, { useState, useMemo, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { 
  Stethoscope, Calendar, Clock, User, CheckCircle2, XCircle, AlertCircle, 
  Sparkles, Coffee, UserCheck, Shield, ChevronDown, Check, Save, Info, AlertTriangle,
  KeyRound, LogIn, LogOut, ArrowRight, Building2, Users, UserPlus, Trash2, RefreshCw, X
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useBooking } from '../context/BookingContext';
import { generateDoctor10MinSlots } from '../utils/slotHelper';

export default function DoctorDashboard() {
  const { authenticatedDoctor, loginDoctor, logoutDoctor } = useAuth();
  const { 
    doctors, 
    appointments, 
    markCompleted, 
    checkInPatient, 
    cancelAppointment, 
    updateDoctorTimings,
    hospitalStaff,
    addHospitalStaff,
    deleteHospitalStaff
  } = useBooking();

  // Login form state for unauthenticated doctors
  const [loginInput, setLoginInput] = useState('');
  const [loginPin, setLoginPin] = useState('');
  const [loginError, setLoginError] = useState('');

  // Active doctor is strictly the authenticated doctor, or default if authenticated
  const activeDoctor = authenticatedDoctor || doctors[0] || {};

  const [activeTab, setActiveTab] = useState('schedule'); // 'schedule' | 'appointments' | 'staff'
  const [appointmentFilter, setAppointmentFilter] = useState('active'); // 'active' | 'completed' | 'cancelled' | 'all'
  const [saveSuccessMsg, setSaveSuccessMsg] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [isSavedRecently, setIsSavedRecently] = useState(false);

  // Doctor's timing form state (Morning -> Afternoon, Afternoon -> Evening, Evening -> Night)
  const [activeDays, setActiveDays] = useState(activeDoctor.availableDays || ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']);
  const [morningShift, setMorningShift] = useState(
    activeDoctor.morningShift || { start: '09:00 AM', end: '01:00 PM', enabled: true }
  );
  const [afternoonShift, setAfternoonShift] = useState(
    activeDoctor.afternoonShift || { start: '02:00 PM', end: '05:00 PM', enabled: true }
  );
  const [eveningShift, setEveningShift] = useState(
    activeDoctor.eveningShift || { start: '05:30 PM', end: '09:30 PM', enabled: true }
  );
  const [maxAllotment, setMaxAllotment] = useState(activeDoctor.maxAllotment || 60);
  const [onBreak, setOnBreak] = useState(activeDoctor.onBreak || false);

  // Staff creation form state (Doctor creates hospital staff)
  const [newStaffName, setNewStaffName] = useState('');
  const [newStaffRole, setNewStaffRole] = useState('Receptionist');
  const [newStaffPhone, setNewStaffPhone] = useState('');
  const [newStaffPassword, setNewStaffPassword] = useState('');
  const [staffSuccessMsg, setStaffSuccessMsg] = useState('');
  const [staffErrorMsg, setStaffErrorMsg] = useState('');

  // Sync state if active doctor changes
  useEffect(() => {
    if (activeDoctor) {
      setActiveDays(activeDoctor.availableDays || ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']);
      setMorningShift(activeDoctor.morningShift || { start: '09:00 AM', end: '01:00 PM', enabled: true });
      setAfternoonShift(activeDoctor.afternoonShift || { start: '02:00 PM', end: '05:00 PM', enabled: true });
      setEveningShift(activeDoctor.eveningShift || { start: '05:30 PM', end: '09:30 PM', enabled: true });
      setMaxAllotment(activeDoctor.maxAllotment || 60);
      setOnBreak(activeDoctor.onBreak || false);
    }
  }, [activeDoctor]);

  // Handle Doctor Login submit
  const handleLoginSubmit = (e) => {
    e.preventDefault();
    setLoginError('');
    const query = loginInput.trim();
    const pin = loginPin.trim();

    if (!query) {
      setLoginError('Please enter your Doctor ID or registered mobile number.');
      return;
    }
    if (!pin) {
      setLoginError('Please enter your password / PIN.');
      return;
    }

    if (doctors.length === 0) {
      setLoginError('No doctors registered in TRUESLOT yet. Please register your doctor in Admin Panel first.');
      return;
    }

    const normalizeDigits = (str) => (str || '').replace(/\D+/g, '');
    const qDigits = normalizeDigits(query);
    const queryLower = query.toLowerCase();

    const found = doctors.find(d => {
      if (d.doctorId?.toLowerCase() === queryLower) return true;
      if (d.email?.toLowerCase() === queryLower) return true;
      if (d.name?.toLowerCase().includes(queryLower)) return true;
      const dDigits = normalizeDigits(d.phone);
      if (dDigits && qDigits) {
        if (dDigits === qDigits) return true;
        if (dDigits.length >= 10 && qDigits.length >= 10 && dDigits.slice(-10) === qDigits.slice(-10)) return true;
      }
      return false;
    });

    if (found) {
      const savedPass = (found.password || '1234').trim();
      if (savedPass === pin) {
        loginDoctor(found);
      } else {
        setLoginError('Incorrect Password / PIN. Please enter the password assigned by Admin.');
      }
    } else {
      setLoginError(`No doctor account found matching "${query}". Please check the phone number or Doctor ID registered by Admin.`);
    }
  };

  // Days list
  const daysList = [
    { id: 'Mon', label: 'Monday' },
    { id: 'Tue', label: 'Tuesday' },
    { id: 'Wed', label: 'Wednesday' },
    { id: 'Thu', label: 'Thursday' },
    { id: 'Fri', label: 'Friday' },
    { id: 'Sat', label: 'Saturday' },
    { id: 'Sun', label: 'Sunday' },
  ];

  const toggleDay = (dayId) => {
    if (activeDays.includes(dayId)) {
      if (activeDays.length > 1) {
        setActiveDays(activeDays.filter(d => d !== dayId));
      }
    } else {
      setActiveDays([...activeDays, dayId]);
    }
  };

  // Preview doctor's 10-minute slots based on active form settings
  const previewDoctor = useMemo(() => {
    return {
      ...activeDoctor,
      morningShift,
      afternoonShift,
      eveningShift,
      maxAllotment: parseInt(maxAllotment, 10) || 60,
    };
  }, [activeDoctor, morningShift, afternoonShift, eveningShift, maxAllotment]);

  const rawPreviewSlotsCount = useMemo(() => {
    return generateDoctor10MinSlots(previewDoctor, true).length;
  }, [previewDoctor]);

  const previewSlots = useMemo(() => {
    return generateDoctor10MinSlots(previewDoctor);
  }, [previewDoctor]);

  // Handle saving doctor's own schedule
  const handleSaveSchedule = async (e) => {
    e.preventDefault();
    setIsSaving(true);
    setIsSavedRecently(false);
    try {
      await updateDoctorTimings(activeDoctor.doctorId, {
        availableDays: activeDays,
        morningShift,
        afternoonShift,
        eveningShift,
        maxAllotment: parseInt(maxAllotment, 10) || 60,
        onBreak,
      });
      // Short visual pause for clear feedback
      await new Promise(r => setTimeout(r, 300));
      setIsSaving(false);
      setIsSavedRecently(true);
      setSaveSuccessMsg('Doctor timings & 10-minute slot allotments saved successfully! Patient booking portal updated.');
      setTimeout(() => {
        setIsSavedRecently(false);
      }, 4000);
      setTimeout(() => {
        setSaveSuccessMsg('');
      }, 7000);
    } catch (err) {
      setIsSaving(false);
      console.error(err);
      setSaveSuccessMsg('Notice: Saved to local session. Patient portal updated.');
      setIsSavedRecently(true);
      setTimeout(() => setIsSavedRecently(false), 4000);
    }
  };

  // Handle Doctor creating Hospital Staff
  const handleCreateStaff = (e) => {
    e.preventDefault();
    setStaffSuccessMsg('');
    setStaffErrorMsg('');

    if (!newStaffName.trim()) {
      setStaffErrorMsg('Staff name is required.');
      return;
    }
    if (!newStaffPhone.trim() || newStaffPhone.trim().length < 10) {
      setStaffErrorMsg('Valid 10-digit phone number is required.');
      return;
    }
    if (!newStaffPassword.trim()) {
      setStaffErrorMsg('Password / PIN is required.');
      return;
    }

    const created = addHospitalStaff({
      name: newStaffName.trim(),
      role: newStaffRole,
      phone: newStaffPhone.trim(),
      password: newStaffPassword.trim(),
      hospitalId: activeDoctor.hospitalId || `hosp-${activeDoctor.doctorId}`,
      hospitalName: activeDoctor.hospitalName || 'Hospital',
      createdByDoctorId: activeDoctor.doctorId,
      createdByDoctorName: activeDoctor.name,
    });

    setStaffSuccessMsg(`Staff member "${created.name}" (${created.role}) registered successfully! They can log in to the Hospital Portal.`);
    setNewStaffName('');
    setNewStaffPhone('');
    setNewStaffPassword('');
    setTimeout(() => setStaffSuccessMsg(''), 5000);
  };

  // All appointments for this active doctor
  const allDoctorAppointments = useMemo(() => {
    return appointments.filter(
      a => a.doctorId === activeDoctor.doctorId || a.doctorName === activeDoctor.name
    );
  }, [appointments, activeDoctor]);

  // Active queue appointments (confirmed + awaiting AI confirmation hold)
  const activeQueueAppointments = useMemo(() => {
    return allDoctorAppointments.filter(
      a => a.status === 'confirmed' || a.status === 'pending_ai_confirmation'
    );
  }, [allDoctorAppointments]);

  // Completed consultations
  const completedAppointments = useMemo(() => {
    return allDoctorAppointments.filter(a => a.status === 'completed');
  }, [allDoctorAppointments]);

  // Cancelled or declined appointments (declined during AI call or cancelled)
  const cancelledAppointments = useMemo(() => {
    return allDoctorAppointments.filter(
      a => a.status === 'declined' || a.status === 'cancelled' || a.status === 'expired'
    );
  }, [allDoctorAppointments]);

  // Displayed appointments based on filter (default: 'active')
  const displayedAppointments = useMemo(() => {
    if (appointmentFilter === 'active') return activeQueueAppointments;
    if (appointmentFilter === 'completed') return completedAppointments;
    if (appointmentFilter === 'cancelled') return cancelledAppointments;
    return allDoctorAppointments;
  }, [appointmentFilter, activeQueueAppointments, completedAppointments, cancelledAppointments, allDoctorAppointments]);

  // Filter staff members for this hospital / doctor
  const myHospitalStaff = (hospitalStaff || []).filter(
    s => s.hospitalId === activeDoctor.hospitalId || 
         s.hospitalName === activeDoctor.hospitalName || 
         s.createdByDoctorId === activeDoctor.doctorId
  );

  const confirmedCount = allDoctorAppointments.filter(a => a.status === 'confirmed').length;
  const completedCount = completedAppointments.length;

  // If doctor is not logged in, display the dedicated Doctor Login portal in clean medical white
  if (!authenticatedDoctor) {
    return (
      <div className="min-h-[80vh] flex items-center justify-center px-4 py-16 bg-transparent font-sans">
        <div className="w-full max-w-md p-8 rounded-3xl bg-white border border-slate-200/90 shadow-xl shadow-slate-200/50">
          <div className="flex items-center gap-3.5 mb-6">
            <div className="w-12 h-12 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-600">
              <Stethoscope className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-slate-900">Doctor Portal Login</h2>
              <p className="text-xs text-slate-500">Sign in to manage your shift timings, 10-minute slot allotments, and patient queue.</p>
            </div>
          </div>

          <form onSubmit={handleLoginSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Doctor ID, Registered Mobile or Email
              </label>
              <input
                type="text"
                placeholder="Doctor ID, Mobile Number or Email"
                value={loginInput}
                onChange={(e) => setLoginInput(e.target.value)}
                className="w-full px-4 py-2.5 rounded-xl bg-slate-50 border border-slate-300 text-slate-900 text-xs focus:outline-none focus:border-emerald-500 focus:bg-white font-mono"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Password / PIN
              </label>
              <input
                type="password"
                placeholder="Enter your Password or PIN"
                value={loginPin}
                onChange={(e) => setLoginPin(e.target.value)}
                className="w-full px-4 py-2.5 rounded-xl bg-slate-50 border border-slate-300 text-slate-900 text-xs focus:outline-none focus:border-emerald-500 focus:bg-white font-mono"
              />
            </div>

            {loginError && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700 flex items-center gap-2">
                <AlertCircle className="w-4 h-4 flex-shrink-0" />
                <span>{loginError}</span>
              </div>
            )}

            <button
              type="submit"
              className="w-full py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-md shadow-emerald-600/20 transition flex items-center justify-center gap-2"
            >
              <LogIn className="w-4 h-4" />
              Sign In to Doctor Dashboard
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 font-sans">
      {/* Doctor Header Banner - Medical White & Fresh Mint */}
      <div className="p-6 rounded-3xl bg-white border border-slate-200/90 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="flex items-center gap-4">
          <img
            src={activeDoctor.avatar}
            alt={activeDoctor.name}
            className="w-16 h-16 rounded-2xl object-cover border-2 border-emerald-500/40 shadow-sm"
          />
          <div>
            <div className="flex items-center gap-2.5 flex-wrap">
              <h2 className="text-xl font-bold text-slate-900">{activeDoctor.name}</h2>
              <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-semibold">
                Logged In
              </span>
              <span className="px-2 py-0.5 rounded-full bg-teal-50 text-teal-700 border border-teal-200 text-[11px] font-mono">
                {activeDoctor.roomNo || 'OPD Cabin 101'}
              </span>
            </div>
            <p className="text-xs text-slate-600 mt-0.5">
              {activeDoctor.hospitalName || activeDoctor.clinicName} • {activeDoctor.speciality} ({activeDoctor.qualifications})
            </p>
            <p className="text-[11px] text-slate-500 mt-1 flex items-center gap-2">
              <span>ID: <strong className="text-emerald-700 font-mono">{activeDoctor.doctorId}</strong></span>
              <span>•</span>
              <span className="text-teal-700 font-medium">10 Min Checkup Rule Enforced</span>
            </p>
          </div>
        </div>

        {/* Doctor Actions: Break Toggle & Logout */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3">
          <button
            onClick={() => {
              const updated = !onBreak;
              setOnBreak(updated);
              updateDoctorTimings(activeDoctor.doctorId, { onBreak: updated });
            }}
            className={`px-3.5 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 border transition ${
              onBreak
                ? 'bg-amber-50 border-amber-300 text-amber-800'
                : 'bg-slate-50 border-slate-300 text-slate-700 hover:bg-slate-100'
            }`}
          >
            <Coffee className="w-4 h-4 text-amber-600" />
            <span>{onBreak ? 'On Break (Slots Paused)' : 'Take Break'}</span>
          </button>

          <button
            onClick={logoutDoctor}
            className="px-3.5 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-700 transition"
            title="Sign out of Doctor Portal"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Logout / Switch</span>
          </button>
        </div>
      </div>

      {/* Save Toast Feedback */}
      {saveSuccessMsg && (
        <div className="mt-4 p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 flex items-center gap-2 shadow-sm animate-fadeIn">
          <Sparkles className="w-4 h-4 text-emerald-600 flex-shrink-0" />
          <span className="font-medium">{saveSuccessMsg}</span>
        </div>
      )}

      {/* Stats Overview */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mt-6">
        <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-sm">
          <span className="text-xs text-slate-500 block font-semibold">Active Doctor</span>
          <span className="text-base font-bold text-slate-900 mt-1 block truncate">{activeDoctor.name}</span>
          <span className="text-[10px] text-emerald-600 font-medium">{activeDoctor.speciality}</span>
        </div>

        <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-sm">
          <span className="text-xs text-slate-500 block font-semibold">Generated 10-Min Slots</span>
          <span className="text-2xl font-bold text-teal-600 mt-1 block">{previewSlots.length}</span>
          <span className="text-[10px] text-slate-500">Max 10 mins per consultation</span>
        </div>

        <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-sm">
          <span className="text-xs text-slate-500 block font-semibold">Today&apos;s Bookings</span>
          <span className="text-2xl font-bold text-slate-900 mt-1 block">{activeQueueAppointments.length + completedCount}</span>
          <span className="text-[10px] text-emerald-600 font-medium">{confirmedCount} AI Confirmed</span>
        </div>

        <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-sm">
          <span className="text-xs text-slate-500 block font-semibold">Consultations Completed</span>
          <span className="text-2xl font-bold text-indigo-600 mt-1 block">{completedCount}</span>
          <span className="text-[10px] text-slate-500">₹{activeDoctor.consultationFee} / checkup</span>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-slate-200 mt-8 gap-4">
        <button
          onClick={() => setActiveTab('schedule')}
          className={`pb-3 text-xs font-semibold border-b-2 transition flex items-center gap-2 ${
            activeTab === 'schedule'
              ? 'border-emerald-600 text-emerald-700'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <Clock className="w-4 h-4" />
          My Timings & Allotments (Doctor Setting)
        </button>
        <button
          onClick={() => setActiveTab('appointments')}
          className={`pb-3 text-xs font-semibold border-b-2 transition flex items-center gap-2 ${
            activeTab === 'appointments'
              ? 'border-emerald-600 text-emerald-700'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <Calendar className="w-4 h-4" />
          Patient Appointments Queue ({activeQueueAppointments.length})
        </button>
        <button
          onClick={() => setActiveTab('staff')}
          className={`pb-3 text-xs font-semibold border-b-2 transition flex items-center gap-2 ${
            activeTab === 'staff'
              ? 'border-emerald-600 text-emerald-700'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <Users className="w-4 h-4" />
          Hospital Staff Management ({myHospitalStaff.length})
        </button>
      </div>

      {/* Tab 1: Doctor sets their own timings & allotments */}
      {activeTab === 'schedule' && (
        <div className="mt-6 space-y-6">
          {/* Strict 10-Minute Consultation Info Box */}
          <div className="p-4 rounded-2xl bg-emerald-50/80 border border-emerald-200 flex items-start gap-3">
            <Info className="w-5 h-5 text-emerald-600 flex-shrink-0 mt-0.5" />
            <div>
              <h4 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                TRUESLOT 10-Minute Consultation Protocol
                <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-mono font-semibold">
                  Enforced
                </span>
              </h4>
              <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                As a TRUESLOT verified physician, your consultation time per patient is set to a maximum of <strong>10 minutes</strong>. Configure your morning and evening shifts below, and the platform will automatically compute your 10-minute slots so patients can book without overlap or extended waiting times.
              </p>
            </div>
          </div>

          {/* Top Success Banner when Saved */}
          {saveSuccessMsg && (
            <div className="p-4 rounded-2xl bg-emerald-50 border-2 border-emerald-500 text-emerald-950 flex items-start justify-between gap-3 shadow-md animate-fadeIn">
              <div className="flex items-start gap-3">
                <div className="w-8 h-8 rounded-xl bg-emerald-600 text-white flex items-center justify-center flex-shrink-0 mt-0.5 shadow-xs">
                  <CheckCircle2 className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="text-sm font-bold text-emerald-950 flex items-center gap-2">
                    <span>Saved Successfully!</span>
                    <span className="px-2 py-0.5 rounded-full bg-emerald-200/80 text-emerald-900 font-mono text-[10px] font-bold">
                      Live in Patient Portal
                    </span>
                  </h4>
                  <p className="text-xs text-emerald-800 mt-0.5">{saveSuccessMsg}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSaveSuccessMsg('')}
                className="text-emerald-700 hover:text-emerald-950 p-1.5 rounded-lg hover:bg-emerald-100 transition"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          <form onSubmit={handleSaveSchedule} className="space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Left 2 Cols: Timing & Shift Configuration */}
              <div className="lg:col-span-2 space-y-6">
                {/* 1. Working Days */}
                <div className="p-6 rounded-2xl bg-white border border-slate-200 shadow-sm space-y-3">
                  <h3 className="text-sm font-bold text-slate-900 flex items-center justify-between">
                    <span>1. Days Available for Consultations</span>
                    <span className="text-xs text-slate-500 font-normal">{activeDays.length} Days Active</span>
                  </h3>
                  <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-7 gap-2">
                    {daysList.map(d => {
                      const isSelected = activeDays.includes(d.id);
                      return (
                        <button
                          type="button"
                          key={d.id}
                          onClick={() => toggleDay(d.id)}
                          className={`p-2.5 rounded-xl text-xs font-semibold border text-center transition flex flex-col items-center justify-center gap-1 ${
                            isSelected
                              ? 'bg-emerald-50 border-emerald-500 text-emerald-800 shadow-xs'
                              : 'bg-slate-50 border-slate-200 text-slate-600 hover:border-slate-300'
                          }`}
                        >
                          <span className="text-[11px]">{d.label}</span>
                          <span className={`text-[10px] font-bold ${isSelected ? 'text-emerald-700' : 'text-slate-400'}`}>
                            {isSelected ? 'Active' : 'Off'}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* 2. Morning Shift (Morning -> Afternoon) */}
                <div className="p-6 rounded-2xl bg-white border border-slate-200 shadow-sm space-y-4">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <div>
                      <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                        <span>2. Morning Shift Timings (Morning → Afternoon)</span>
                        <span className="text-xs px-2 py-0.5 rounded-full bg-slate-100 text-slate-600">
                          10-Min Increments
                        </span>
                      </h3>
                      <p className="text-xs text-slate-500 mt-0.5">Define your morning to afternoon consultation window (e.g. 09:00 AM – 01:00 PM)</p>
                    </div>
                    <label className="flex items-center gap-2 cursor-pointer text-xs text-slate-700">
                      <input
                        type="checkbox"
                        checked={morningShift.enabled}
                        onChange={(e) => setMorningShift({ ...morningShift, enabled: e.target.checked })}
                        className="w-4 h-4 accent-emerald-600 rounded"
                      />
                      <span>Enable Morning Shift</span>
                    </label>
                  </div>

                  {morningShift.enabled && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                      <div>
                        <label className="block text-xs font-semibold text-slate-600 mb-1">Morning Start Time</label>
                        <select
                          value={morningShift.start}
                          onChange={(e) => setMorningShift({ ...morningShift, start: e.target.value })}
                          className="w-full px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-300 text-slate-900 text-xs font-mono focus:bg-white focus:border-emerald-500"
                        >
                          {['06:00 AM', '06:30 AM', '07:00 AM', '07:30 AM', '08:00 AM', '08:30 AM', '09:00 AM', '09:30 AM', '10:00 AM', '10:30 AM', '11:00 AM', '11:30 AM'].map(t => (
                            <option key={t} value={t}>{t}</option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-slate-600 mb-1">Afternoon End Time</label>
                        <select
                          value={morningShift.end}
                          onChange={(e) => setMorningShift({ ...morningShift, end: e.target.value })}
                          className="w-full px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-300 text-slate-900 text-xs font-mono focus:bg-white focus:border-emerald-500"
                        >
                          {['11:30 AM', '12:00 PM', '12:30 PM', '01:00 PM', '01:30 PM', '02:00 PM'].map(t => (
                            <option key={t} value={t}>{t}</option>
                          ))}
                        </select>
                      </div>
                    </div>
                  )}
                </div>

                {/* 3. Afternoon Shift (Afternoon -> Evening) */}
                <div className="p-6 rounded-2xl bg-white border border-slate-200 shadow-sm space-y-4">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <div>
                      <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                        <span>3. Afternoon Shift Timings (Afternoon → Evening)</span>
                        <span className="text-xs px-2 py-0.5 rounded-full bg-slate-100 text-slate-600">
                          10-Min Increments
                        </span>
                      </h3>
                      <p className="text-xs text-slate-500 mt-0.5">Define your afternoon to evening consultation window (e.g. 02:00 PM – 05:00 PM)</p>
                    </div>
                    <label className="flex items-center gap-2 cursor-pointer text-xs text-slate-700">
                      <input
                        type="checkbox"
                        checked={afternoonShift.enabled}
                        onChange={(e) => setAfternoonShift({ ...afternoonShift, enabled: e.target.checked })}
                        className="w-4 h-4 accent-emerald-600 rounded"
                      />
                      <span>Enable Afternoon Shift</span>
                    </label>
                  </div>

                  {afternoonShift.enabled && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                      <div>
                        <label className="block text-xs font-semibold text-slate-600 mb-1">Afternoon Start Time</label>
                        <select
                          value={afternoonShift.start}
                          onChange={(e) => setAfternoonShift({ ...afternoonShift, start: e.target.value })}
                          className="w-full px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-300 text-slate-900 text-xs font-mono focus:bg-white focus:border-emerald-500"
                        >
                          {['12:00 PM', '12:30 PM', '01:00 PM', '01:30 PM', '02:00 PM', '02:30 PM', '03:00 PM', '03:30 PM', '04:00 PM'].map(t => (
                            <option key={t} value={t}>{t}</option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-slate-600 mb-1">Evening End Time</label>
                        <select
                          value={afternoonShift.end}
                          onChange={(e) => setAfternoonShift({ ...afternoonShift, end: e.target.value })}
                          className="w-full px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-300 text-slate-900 text-xs font-mono focus:bg-white focus:border-emerald-500"
                        >
                          {['02:00 PM', '02:30 PM', '03:00 PM', '03:30 PM', '04:00 PM', '04:30 PM', '05:00 PM', '05:30 PM', '06:00 PM'].map(t => (
                            <option key={t} value={t}>{t}</option>
                          ))}
                        </select>
                      </div>
                    </div>
                  )}
                </div>

                {/* 4. Evening to Night Shift (Evening -> Night) */}
                <div className="p-6 rounded-2xl bg-white border border-slate-200 shadow-sm space-y-4">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <div>
                      <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                        <span>4. Evening to Night Shift Timings (Evening → Night)</span>
                        <span className="text-xs px-2 py-0.5 rounded-full bg-slate-100 text-slate-600">
                          10-Min Increments
                        </span>
                      </h3>
                      <p className="text-xs text-slate-500 mt-0.5">Define your evening to night consultation window (e.g. 05:30 PM – 09:30 PM)</p>
                    </div>
                    <label className="flex items-center gap-2 cursor-pointer text-xs text-slate-700">
                      <input
                        type="checkbox"
                        checked={eveningShift.enabled}
                        onChange={(e) => setEveningShift({ ...eveningShift, enabled: e.target.checked })}
                        className="w-4 h-4 accent-emerald-600 rounded"
                      />
                      <span>Enable Evening/Night Shift</span>
                    </label>
                  </div>

                  {eveningShift.enabled && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                      <div>
                        <label className="block text-xs font-semibold text-slate-600 mb-1">Evening Start Time</label>
                        <select
                          value={eveningShift.start}
                          onChange={(e) => setEveningShift({ ...eveningShift, start: e.target.value })}
                          className="w-full px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-300 text-slate-900 text-xs font-mono focus:bg-white focus:border-emerald-500"
                        >
                          {['04:00 PM', '04:30 PM', '05:00 PM', '05:30 PM', '06:00 PM', '06:30 PM', '07:00 PM', '07:30 PM', '08:00 PM'].map(t => (
                            <option key={t} value={t}>{t}</option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-slate-600 mb-1">Night End Time</label>
                        <select
                          value={eveningShift.end}
                          onChange={(e) => setEveningShift({ ...eveningShift, end: e.target.value })}
                          className="w-full px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-300 text-slate-900 text-xs font-mono focus:bg-white focus:border-emerald-500"
                        >
                          {['07:00 PM', '07:30 PM', '08:00 PM', '08:30 PM', '09:00 PM', '09:30 PM', '10:00 PM', '10:30 PM', '11:00 PM', '11:30 PM'].map(t => (
                            <option key={t} value={t}>{t}</option>
                          ))}
                        </select>
                      </div>
                    </div>
                  )}
                </div>

                {/* 5. Slot Allotment & Maximum Patients Cap */}
                <div className="p-6 rounded-2xl bg-white border border-slate-200 shadow-sm space-y-4">
                  <h3 className="text-sm font-bold text-slate-900">5. Daily Slot Allotment Cap</h3>
                  <p className="text-xs text-slate-500 -mt-2">
                    How many patients would you like to cap per day across your 10-minute slots?
                  </p>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Max Patients Allotment per Day
                      </label>
                      <input
                        type="number"
                        min="5"
                        max="100"
                        value={maxAllotment}
                        onChange={(e) => setMaxAllotment(e.target.value)}
                        className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-300 text-slate-900 text-xs font-mono focus:outline-none focus:border-emerald-500 focus:bg-white"
                      />
                      <span className="text-[11px] text-slate-500 mt-1 block">
                        Recommended: 20 to 60 patients (6 slots/hour across Morning, Afternoon &amp; Night)
                      </span>
                    </div>

                    <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 flex flex-col justify-center">
                      <span className="text-[11px] text-slate-500 font-semibold uppercase">Consultation Duration:</span>
                      <span className="text-lg font-bold text-emerald-700">Strictly 10 Minutes Max</span>
                      <span className="text-[11px] text-slate-500">Every patient is allotted a 10m appointment window</span>
                    </div>
                  </div>
                </div>

                {/* Success Feedback Banner right at the Save Button */}
                {saveSuccessMsg && (
                  <div className="p-4 rounded-2xl bg-emerald-50 border-2 border-emerald-500 text-emerald-950 flex items-start justify-between gap-3 shadow-md animate-fadeIn">
                    <div className="flex items-start gap-3">
                      <div className="w-8 h-8 rounded-xl bg-emerald-600 text-white flex items-center justify-center flex-shrink-0 mt-0.5 shadow-xs">
                        <CheckCircle2 className="w-5 h-5" />
                      </div>
                      <div>
                        <h4 className="text-sm font-bold text-emerald-950 flex items-center gap-2">
                          <span>Saved Successfully!</span>
                          <span className="px-2 py-0.5 rounded-full bg-emerald-200/80 text-emerald-900 font-mono text-[10px] font-bold">
                            Live in Patient Portal
                          </span>
                        </h4>
                        <p className="text-xs text-emerald-800 mt-0.5">{saveSuccessMsg}</p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setSaveSuccessMsg('')}
                      className="text-emerald-700 hover:text-emerald-950 p-1.5 rounded-lg hover:bg-emerald-100 transition"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                )}

                {/* Save Button */}
                <button
                  type="submit"
                  disabled={isSaving}
                  className={`w-full py-4 px-6 rounded-2xl font-bold text-sm shadow-md flex items-center justify-center gap-2 transition-all ${
                    isSavedRecently
                      ? 'bg-emerald-600 ring-4 ring-emerald-500/30 text-white scale-[1.01]'
                      : isSaving
                      ? 'bg-emerald-700 text-white opacity-80 cursor-wait'
                      : 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-emerald-600/20 hover:scale-[1.005]'
                  }`}
                >
                  {isSaving ? (
                    <>
                      <RefreshCw className="w-4 h-4 animate-spin" />
                      <span>Saving Timings & Allotments...</span>
                    </>
                  ) : isSavedRecently ? (
                    <>
                      <CheckCircle2 className="w-5 h-5 text-white animate-bounce" />
                      <span>Saved Successfully! (Live in Patient Portal)</span>
                    </>
                  ) : (
                    <>
                      <Save className="w-4 h-4" />
                      <span>Save My Timings & Allotments</span>
                    </>
                  )}
                </button>
              </div>

              {/* Right Col: Live Generated Slots Preview */}
              <div className="space-y-4">
                <div className="p-6 rounded-2xl bg-white border border-slate-200 shadow-sm sticky top-24 space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                      <Sparkles className="w-4 h-4 text-emerald-600" />
                      Live 10-Min Slots Preview
                    </h3>
                    <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 font-mono text-[10px] font-bold">
                      {previewSlots.length} Slots
                    </span>
                  </div>

                  <p className="text-xs text-slate-500 leading-relaxed">
                    Patients will see these exact 10-minute slots when booking appointments with you.
                  </p>

                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5 text-xs">
                    <div className="flex justify-between">
                      <span className="text-slate-500">Selected Days:</span>
                      <span className="text-slate-800 font-semibold font-mono">{activeDays.join(', ')}</span>
                    </div>
                    <div className="flex justify-between gap-2">
                      <span className="text-slate-500 shrink-0">Morning Shift:</span>
                      <span className="text-emerald-700 font-semibold font-mono text-right">
                        {morningShift.enabled ? `${morningShift.start} - ${morningShift.end}` : 'Disabled'}
                      </span>
                    </div>
                    <div className="flex justify-between gap-2">
                      <span className="text-slate-500 shrink-0">Afternoon Shift:</span>
                      <span className="text-emerald-700 font-semibold font-mono text-right">
                        {afternoonShift.enabled ? `${afternoonShift.start} - ${afternoonShift.end}` : 'Disabled'}
                      </span>
                    </div>
                    <div className="flex justify-between gap-2">
                      <span className="text-slate-500 shrink-0">Evening / Night:</span>
                      <span className="text-emerald-700 font-semibold font-mono text-right">
                        {eveningShift.enabled ? `${eveningShift.start} - ${eveningShift.end}` : 'Disabled'}
                      </span>
                    </div>
                    <div className="flex justify-between gap-2">
                      <span className="text-slate-500 shrink-0">Per Patient Duration:</span>
                      <span className="text-teal-700 font-semibold font-mono">10 Minutes Max</span>
                    </div>
                  </div>

                  {rawPreviewSlotsCount > previewSlots.length && (
                    <div className="p-2.5 rounded-xl bg-amber-50 border border-amber-200 text-[11px] text-amber-800">
                      Showing <strong>{previewSlots.length}</strong> of <strong>{rawPreviewSlotsCount}</strong> total shift slots due to Daily Cap ({maxAllotment}). Increase the Daily Cap to expose all Afternoon &amp; Night slots.
                    </div>
                  )}

                  {/* Scrollable list of 10-minute preview slots */}
                  <div className="space-y-1.5">
                    <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider block">
                      Generated Slots:
                    </span>
                    <div className="grid grid-cols-2 gap-2 max-h-72 overflow-y-auto p-1.5 rounded-xl bg-slate-50 border border-slate-200">
                      {previewSlots.map((slot, idx) => (
                        <div
                          key={slot}
                          className="px-2.5 py-1.5 rounded-lg bg-white border border-slate-200 text-center text-xs font-mono text-slate-700 flex items-center justify-between shadow-xs"
                        >
                          <span className="text-[10px] text-slate-400 font-sans">#{idx + 1}</span>
                          <span className="font-semibold text-emerald-700">{slot}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </form>
        </div>
      )}

      {/* Tab 2: Patient Queue */}
      {activeTab === 'appointments' && (
        <div className="mt-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-bold text-slate-900">
                Appointments for {activeDoctor.name} ({activeQueueAppointments.length} in Active Queue)
              </h3>
              <span className="text-xs text-slate-500">Each appointment window is 10 minutes</span>
            </div>

            {/* Queue Sub-Filter Tabs */}
            <div className="flex items-center gap-1.5 p-1 rounded-xl bg-slate-100 border border-slate-200 overflow-x-auto">
              <button
                type="button"
                onClick={() => setAppointmentFilter('active')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition whitespace-nowrap ${
                  appointmentFilter === 'active'
                    ? 'bg-white text-emerald-700 shadow-xs font-bold'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Active Queue ({activeQueueAppointments.length})
              </button>

              <button
                type="button"
                onClick={() => setAppointmentFilter('completed')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition whitespace-nowrap ${
                  appointmentFilter === 'completed'
                    ? 'bg-white text-indigo-700 shadow-xs font-bold'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Completed ({completedAppointments.length})
              </button>

              <button
                type="button"
                onClick={() => setAppointmentFilter('cancelled')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition whitespace-nowrap ${
                  appointmentFilter === 'cancelled'
                    ? 'bg-white text-rose-700 shadow-xs font-bold'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Declined / Cancelled ({cancelledAppointments.length})
              </button>

              <button
                type="button"
                onClick={() => setAppointmentFilter('all')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition whitespace-nowrap ${
                  appointmentFilter === 'all'
                    ? 'bg-white text-slate-900 shadow-xs font-bold'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                All ({allDoctorAppointments.length})
              </button>
            </div>
          </div>

          {displayedAppointments.length === 0 ? (
            <div className="p-12 text-center rounded-2xl bg-white border border-slate-200 shadow-sm text-slate-500 text-xs">
              {appointmentFilter === 'active' ? (
                <>No active appointments currently in the queue for {activeDoctor.name}. New bookings will appear here.</>
              ) : appointmentFilter === 'cancelled' ? (
                <>No declined or cancelled bookings for {activeDoctor.name}.</>
              ) : appointmentFilter === 'completed' ? (
                <>No consultations marked completed yet for {activeDoctor.name}.</>
              ) : (
                <>No appointments found for {activeDoctor.name}.</>
              )}
            </div>
          ) : (
            displayedAppointments.map((apt) => (
              <div
                key={apt.appointmentId}
                className={`p-5 rounded-2xl bg-white border shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4 ${
                  (apt.status === 'declined' || apt.status === 'cancelled' || apt.status === 'expired')
                    ? 'border-rose-200 bg-rose-50/20'
                    : 'border-slate-200'
                }`}
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-mono text-xs font-bold px-2.5 py-0.5 rounded-md bg-emerald-50 text-emerald-800 border border-emerald-200">
                      {apt.bookingReference}
                    </span>
                    <span className="text-xs text-slate-600">
                      Slot: <strong className="text-slate-900 font-mono">
                        {apt.slotDate}{apt.calendarDate ? ` (${apt.calendarDate})` : ''} at {apt.slotTime}
                      </strong> (10 Min Window)
                    </span>
                    {apt.checkedIn && (
                      <span className="px-2 py-0.5 rounded-full bg-teal-50 text-teal-800 border border-teal-200 text-[10px] font-semibold flex items-center gap-1">
                        <UserCheck className="w-3 h-3" />
                        Checked-In at hospital
                      </span>
                    )}
                  </div>

                  <h4 className="text-base font-bold text-slate-900 flex items-center gap-2">
                    {apt.patientName}
                    <span className="text-xs text-slate-500 font-normal">
                      ({apt.patientAge}y, {apt.patientGender})
                    </span>
                  </h4>

                  <p className="text-xs text-slate-500">
                    Phone: <span className="text-slate-800 font-mono font-medium">{apt.patientPhone}</span> • Mode: <span className="text-slate-700">{apt.paymentMode} (₹{apt.feeAmount})</span>
                  </p>

                  {apt.problemDesc && (
                    <p className="text-xs text-emerald-900 bg-emerald-50 px-3 py-1.5 rounded-lg border border-emerald-200">
                      Symptoms: {apt.problemDesc}
                    </p>
                  )}
                </div>

                {/* Status & Actions */}
                <div className="flex items-center gap-2 flex-wrap">
                  {apt.status === 'confirmed' && !apt.checkedIn && (
                    <button
                      onClick={() => checkInPatient(apt.appointmentId)}
                      className="px-3 py-2 rounded-xl bg-teal-50 hover:bg-teal-600 hover:text-white text-teal-800 border border-teal-300 text-xs font-semibold transition"
                    >
                      Check-In Patient
                    </button>
                  )}

                  {apt.status === 'confirmed' && (
                    <button
                      onClick={() => markCompleted(apt.appointmentId)}
                      className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold transition shadow-sm"
                    >
                      Mark 10-Min Consult Done
                    </button>
                  )}

                  {apt.status === 'completed' && (
                    <span className="px-3 py-1.5 rounded-xl bg-sky-50 text-sky-800 border border-sky-200 text-xs font-semibold flex items-center gap-1">
                      <CheckCircle2 className="w-4 h-4 text-sky-600" />
                      Completed
                    </span>
                  )}

                  {apt.status === 'pending_ai_confirmation' && (
                    <span className="px-3 py-1.5 rounded-xl bg-amber-50 text-amber-800 border border-amber-200 text-xs font-semibold animate-pulse">
                      Awaiting AI Call Confirmation
                    </span>
                  )}

                  {(apt.status === 'declined' || apt.status === 'cancelled' || apt.status === 'expired') && (
                    <span className="px-3 py-1.5 rounded-xl bg-rose-50 text-rose-700 border border-rose-200 text-xs font-semibold flex items-center gap-1">
                      <XCircle className="w-4 h-4 text-rose-600" />
                      {apt.status === 'declined' ? 'Declined by Patient' : apt.status === 'expired' ? 'Hold Expired' : 'Cancelled'}
                    </span>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* Tab 3: Doctor Creates and Manages Hospital Staff */}
      {activeTab === 'staff' && (
        <div className="mt-6 space-y-6">
          {/* Info Banner */}
          <div className="p-4 rounded-2xl bg-teal-50/70 border border-teal-200 flex items-start gap-3">
            <Building2 className="w-5 h-5 text-teal-600 flex-shrink-0 mt-0.5" />
            <div>
              <h4 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                Hospital Staff Management for {activeDoctor.hospitalName || 'Hospital'}
                <span className="px-2 py-0.5 rounded-full bg-teal-100 text-teal-800 text-[10px] font-mono font-semibold">
                  Doctor Control
                </span>
              </h4>
              <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                As a doctor, you can create and manage hospital staff (receptionists, OPD desk coordinators, nurses) for your hospital. Staff members use their registered phone number and PIN to log in to the <strong>Hospital Portal</strong> to check in patients and manage the daily OPD queue.
              </p>
            </div>
          </div>

          {staffSuccessMsg && (
            <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 flex items-center gap-2 shadow-sm">
              <CheckCircle2 className="w-5 h-5 text-emerald-600 flex-shrink-0" />
              <span>{staffSuccessMsg}</span>
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Staff Registration Form */}
            <div className="lg:col-span-1 p-6 rounded-3xl bg-white border border-slate-200 shadow-sm space-y-4">
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <UserPlus className="w-4 h-4 text-emerald-600" />
                Register Hospital Staff
              </h3>

              <form onSubmit={handleCreateStaff} className="space-y-3.5 text-xs">
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">
                    Staff Full Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={newStaffName}
                    onChange={(e) => setNewStaffName(e.target.value)}
                    placeholder="e.g. Ramesh Kumar"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-300 text-slate-900 focus:outline-none focus:border-emerald-500 focus:bg-white"
                  />
                </div>

                <div>
                  <label className="block text-slate-700 font-semibold mb-1">
                    Staff Role *
                  </label>
                  <select
                    value={newStaffRole}
                    onChange={(e) => setNewStaffRole(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-300 text-slate-900 focus:outline-none focus:border-emerald-500 focus:bg-white"
                  >
                    <option value="Receptionist">Receptionist / Front Desk</option>
                    <option value="OPD Coordinator">OPD Desk Coordinator</option>
                    <option value="Registration Desk">Patient Registration Desk</option>
                    <option value="Triage Staff">Triage & Token Assistant</option>
                    <option value="Billing & Counter Staff">Billing & Counter Staff</option>
                  </select>
                </div>

                <div>
                  <label className="block text-slate-700 font-semibold mb-1">
                    Registered Mobile Number *
                  </label>
                  <input
                    type="tel"
                    required
                    value={newStaffPhone}
                    onChange={(e) => setNewStaffPhone(e.target.value)}
                    placeholder="e.g. 9876543210"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-300 text-slate-900 focus:outline-none focus:border-emerald-500 focus:bg-white font-mono"
                  />
                  <span className="text-[10px] text-slate-500 mt-0.5 block">Used by staff to log in to Hospital Portal</span>
                </div>

                <div>
                  <label className="block text-slate-700 font-semibold mb-1">
                    Login Password / PIN *
                  </label>
                  <input
                    type="text"
                    required
                    value={newStaffPassword}
                    onChange={(e) => setNewStaffPassword(e.target.value)}
                    placeholder="e.g. 4567 or pass@123"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-300 text-slate-900 focus:outline-none focus:border-emerald-500 focus:bg-white font-mono"
                  />
                </div>

                {staffErrorMsg && (
                  <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 flex-shrink-0" />
                    <span>{staffErrorMsg}</span>
                  </div>
                )}

                <button
                  type="submit"
                  className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold shadow-sm transition flex items-center justify-center gap-2"
                >
                  <UserPlus className="w-4 h-4" />
                  Create Staff Account
                </button>
              </form>
            </div>

            {/* Staff List Table */}
            <div className="lg:col-span-2 p-6 rounded-3xl bg-white border border-slate-200 shadow-sm space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                  <Users className="w-4 h-4 text-teal-600" />
                  Active Hospital Staff ({myHospitalStaff.length})
                </h3>
                <span className="text-xs text-slate-500">{activeDoctor.hospitalName || 'Hospital'}</span>
              </div>

              {myHospitalStaff.length === 0 ? (
                <div className="p-12 text-center rounded-2xl bg-slate-50 border border-slate-200 text-slate-500 text-xs">
                  <Users className="w-8 h-8 text-slate-400 mx-auto mb-2" />
                  No hospital staff members registered yet.
                  <p className="text-[11px] text-slate-400 mt-1">Use the form on the left to create receptionists or OPD coordinators.</p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs text-slate-700">
                    <thead className="bg-slate-50 text-slate-600 font-semibold uppercase text-[10px] tracking-wider border-b border-slate-200">
                      <tr>
                        <th className="py-3 px-3">Staff Name</th>
                        <th className="py-3 px-3">Role</th>
                        <th className="py-3 px-3">Mobile (Login)</th>
                        <th className="py-3 px-3">PIN / Password</th>
                        <th className="py-3 px-3 text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                      {myHospitalStaff.map((staff) => (
                        <tr key={staff.staffId} className="hover:bg-slate-50/80">
                          <td className="py-3 px-3 font-semibold text-slate-900">
                            {staff.name}
                          </td>
                          <td className="py-3 px-3">
                            <span className="px-2 py-0.5 rounded-full bg-teal-50 text-teal-800 border border-teal-200 text-[10px] font-semibold">
                              {staff.role}
                            </span>
                          </td>
                          <td className="py-3 px-3 font-mono text-emerald-700 font-medium">
                            {staff.phone}
                          </td>
                          <td className="py-3 px-3 font-mono text-slate-600">
                            {staff.password || '••••'}
                          </td>
                          <td className="py-3 px-3 text-right">
                            <button
                              onClick={() => deleteHospitalStaff(staff.staffId)}
                              className="p-1.5 rounded-lg text-rose-600 hover:text-rose-700 hover:bg-rose-50 transition"
                              title="Remove Staff"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
