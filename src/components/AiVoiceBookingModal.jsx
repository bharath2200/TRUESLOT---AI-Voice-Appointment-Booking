import React, { useState, useMemo, useEffect } from 'react';
import {
  X,
  PhoneCall,
  Volume2,
  Building2,
  Stethoscope,
  Calendar,
  Clock,
  User,
  CheckCircle2,
  Receipt,
  ArrowLeft,
  Sparkles,
  Phone,
  AlertCircle,
  Star,
} from 'lucide-react';
import { useBooking } from '../context/BookingContext';
import { useAuth } from '../context/AuthContext';
import {
  generateDoctor10MinSlots,
  filterUpcomingSlots,
  getBookingDateOptions,
  isAppointmentBlockingSlot,
} from '../utils/slotHelper';

export default function AiVoiceBookingModal() {
  const {
    isAiBookingModalOpen,
    setIsAiBookingModalOpen,
    hospitals,
    doctors,
    appointments,
    createAiVoiceBooking,
    setActiveReceiptAppointment,
    playRingtone,
  } = useBooking();
  const { authenticatedPatient } = useAuth();

  const [step, setStep] = useState('hospital'); // 'hospital' | 'doctor' | 'slot' | 'details' | 'confirmed'
  const [aiLang, setAiLang] = useState('te'); // 'te' | 'en'
  const [callSeconds, setCallSeconds] = useState(0);
  const [selectedHospital, setSelectedHospital] = useState(null);
  const [selectedDoctor, setSelectedDoctor] = useState(null);
  const [slotDate, setSlotDate] = useState('Today');
  const [slotTime, setSlotTime] = useState('');
  const [patientName, setPatientName] = useState('');
  const [patientPhone, setPatientPhone] = useState('');
  const [patientAge, setPatientAge] = useState('');
  const [patientGender, setPatientGender] = useState('Male');
  const [problemDesc, setProblemDesc] = useState('');
  const [paymentMode, setPaymentMode] = useState('hospital_counter');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [bookedAppointment, setBookedAppointment] = useState(null);

  const dateOptions = useMemo(() => getBookingDateOptions(), [isAiBookingModalOpen]);
  const selectedDateObj = dateOptions.find((d) => d.label === slotDate) || dateOptions[0];

  const speakPrompt = (text) => {
    try {
      if ('speechSynthesis' in window) {
        window.speechSynthesis.cancel();
        const utterance = new SpeechSynthesisUtterance(text);
        utterance.rate = 0.98;
        window.speechSynthesis.speak(utterance);
      }
    } catch {
      // Speech synthesis optional
    }
  };

  // Reset state whenever modal opens
  useEffect(() => {
    if (!isAiBookingModalOpen) return;
    setStep('hospital');
    setCallSeconds(0);
    setSelectedHospital(null);
    setSelectedDoctor(null);
    setSlotDate('Today');
    setSlotTime('');
    setPatientName(authenticatedPatient?.name || '');
    setPatientPhone(authenticatedPatient?.phone || '');
    setPatientAge(authenticatedPatient?.age || '');
    setPatientGender(authenticatedPatient?.gender || 'Male');
    setProblemDesc('');
    setPaymentMode('hospital_counter');
    setError('');
    setBookedAppointment(null);

    playRingtone();
    speakPrompt(
      aiLang === 'te'
        ? 'నమస్కారం! ట్రూస్లాట్ AI బుకింగ్ హెల్ప్‌లైన్‌కు స్వాగతం. మీరు ఏ ఆసుపత్రిలో అపాయింట్‌మెంట్ బుక్ చేయాలనుకుంటున్నారు?'
        : 'Hello! Welcome to TRUESLOT AI Booking Helpline. Which hospital would you like to book your appointment at?'
    );
  }, [isAiBookingModalOpen]);

  // Call timer while active
  useEffect(() => {
    if (!isAiBookingModalOpen || step === 'confirmed') return;
    const timer = setInterval(() => {
      setCallSeconds((prev) => prev + 1);
    }, 1000);
    return () => clearInterval(timer);
  }, [isAiBookingModalOpen, step]);

  // Doctors matching selected hospital
  const hospitalDoctors = useMemo(() => {
    if (!selectedHospital) return [];
    const hospId = selectedHospital.hospitalId || selectedHospital.clinicId;
    return (doctors || []).filter(
      (d) =>
        d.published !== false &&
        (d.hospitalId === hospId ||
          d.clinicId === hospId ||
          d.hospitalName === selectedHospital.name ||
          d.clinicName === selectedHospital.name)
    );
  }, [doctors, selectedHospital]);

  // All 10-min slots for selected doctor
  const allDoctorSlots = useMemo(() => {
    if (!selectedDoctor) return [];
    return generateDoctor10MinSlots(selectedDoctor);
  }, [selectedDoctor]);

  // Default to Tomorrow if Today's OPD hours have completed
  useEffect(() => {
    if (!selectedDoctor) return;
    const remainingToday = filterUpcomingSlots(allDoctorSlots, 'Today');
    setSlotDate(remainingToday.length === 0 ? 'Tomorrow' : 'Today');
  }, [selectedDoctor, allDoctorSlots]);

  // Available open slots for selected date
  const availableSlots = useMemo(() => {
    return filterUpcomingSlots(allDoctorSlots, slotDate);
  }, [allDoctorSlots, slotDate]);

  useEffect(() => {
    if (!selectedDoctor || availableSlots.length === 0) {
      setSlotTime('');
      return;
    }
    const firstOpen = availableSlots.find(
      (time) =>
        !appointments.some(
          (a) =>
            (a.doctorId === selectedDoctor.doctorId || a.doctorName === selectedDoctor.name) &&
            isAppointmentBlockingSlot(a, selectedDateObj.key, time)
        )
    );
    setSlotTime(firstOpen || '');
  }, [availableSlots, selectedDateObj.key, appointments, selectedDoctor]);

  if (!isAiBookingModalOpen) return null;

  const formatTimer = (secs) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${m < 10 ? '0' : ''}${m}:${s < 10 ? '0' : ''}${s}`;
  };

  const handleSelectHospital = (hosp) => {
    setSelectedHospital(hosp);
    setSelectedDoctor(null);
    setError('');
    setStep('doctor');
    speakPrompt(
      aiLang === 'te'
        ? `${hosp.name} ఎంచుకున్నారు. దయచేసి డాక్టర్‌ను ఎంచుకోండి.`
        : `You selected ${hosp.name}. Please choose a doctor.`
    );
  };

  const handleSelectDoctor = (doc) => {
    setSelectedDoctor(doc);
    setError('');
    setStep('slot');
    speakPrompt(
      aiLang === 'te'
        ? `డాక్టర్ ${doc.name} తో ఏ తేదీ మరియు సమయం కావాలో ఎంచుకోండి.`
        : `Please choose your preferred date and 10-minute slot with ${doc.name}.`
    );
  };

  const handleConfirmSlot = () => {
    if (!slotTime) {
      setError('Please pick an open 10-minute slot.');
      return;
    }
    setError('');
    setStep('details');
    speakPrompt(
      aiLang === 'te'
        ? `${selectedDateObj.label} ${slotTime} స్లాట్ అందుబాటులో ఉంది. మీ పేరు మరియు ఫోన్ నంబర్ నిర్ధారించండి.`
        : `${selectedDateObj.label} at ${slotTime} is open. Please confirm your patient details to finalize.`
    );
  };

  const handleFinalizeBooking = async (e) => {
    e.preventDefault();
    setError('');
    if (!patientName.trim()) {
      setError('Please enter patient full name.');
      return;
    }
    if (!patientPhone.trim() || patientPhone.replace(/\D+/g, '').length < 10) {
      setError('Please enter a valid 10-digit mobile number.');
      return;
    }
    if (!slotTime) {
      setError('Please choose an open 10-minute slot.');
      return;
    }

    setSubmitting(true);
    try {
      const created = await createAiVoiceBooking({
        userId: authenticatedPatient?.patientId || null,
        bookedByName: authenticatedPatient?.name || patientName.trim(),
        bookedByPhone: authenticatedPatient?.phone || patientPhone.trim(),
        patientId: authenticatedPatient?.patientId,
        doctorId: selectedDoctor.doctorId,
        doctorName: selectedDoctor.name,
        doctorSpeciality: selectedDoctor.speciality,
        doctorRoomNo: selectedDoctor.roomNo || '',
        hospitalId: selectedHospital.hospitalId || selectedHospital.clinicId,
        clinicId: selectedHospital.clinicId || selectedHospital.hospitalId,
        hospitalName: selectedHospital.name,
        clinicName: selectedHospital.name,
        hospitalAddress: selectedHospital.address ? `${selectedHospital.address}, ${selectedHospital.area || ''}` : '',
        feeAmount: selectedDoctor.consultationFee,
        slotDate: selectedDateObj.label,
        slotDateKey: selectedDateObj.key,
        calendarDate: selectedDateObj.fullDate,
        slotTime,
        patientName: patientName.trim(),
        patientPhone: patientPhone.trim(),
        patientAge: parseInt(patientAge, 10) || 30,
        patientGender,
        problemDesc: problemDesc.trim(),
        preferredLanguage: aiLang,
        paymentMode,
        callDurationSeconds: Math.max(25, callSeconds),
      });

      setBookedAppointment(created);
      setStep('confirmed');
      speakPrompt(
        aiLang === 'te'
          ? `మీ అపాయింట్‌మెంట్ నిర్ధారించబడింది! బుకింగ్ నంబర్ ${created.bookingReference}.`
          : `Your appointment is confirmed! Your booking reference is ${created.bookingReference}.`
      );
    } catch (err) {
      setError(err?.message || 'Unable to complete AI voice booking.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleClose = () => {
    try {
      if ('speechSynthesis' in window) window.speechSynthesis.cancel();
    } catch {
      // ignore
    }
    setIsAiBookingModalOpen(false);
  };

  const aiPromptText = () => {
    const isTe = aiLang === 'te';
    if (step === 'hospital') {
      return isTe
        ? '“నమస్కారం! ట్రూస్లాట్ AI అపాయింట్‌మెంట్ బుకింగ్‌కు స్వాగతం. మీరు ఏ ఆసుపత్రిని సందర్శించాలనుకుంటున్నారు?”'
        : '“Hello! Welcome to TRUESLOT AI Appointment Booking. Which hospital would you like to visit?”';
    }
    if (step === 'doctor') {
      return isTe
        ? `“${selectedHospital?.name} లో మీరు ఏ డాక్టర్ / స్పెషలిస్ట్‌ను కలవాలనుకుంటున్నారు?”`
        : `“Which specialist at ${selectedHospital?.name} would you like to book?”`;
    }
    if (step === 'slot') {
      return isTe
        ? `“${selectedDoctor?.name} కోసం తేదీ మరియు అందుబాటులో ఉన్న 10 నిమిషాల స్లాట్‌ను ఎంచుకోండి.”`
        : `“Please pick your preferred date and available 10-minute slot with ${selectedDoctor?.name}.”`;
    }
    if (step === 'details') {
      return isTe
        ? `“బాగుంది! ${selectedDateObj.fullDate} న ${slotTime} స్లాట్ బుక్ చేయడానికి మీ వివరాలను నిర్ధారించండి.”`
        : `“Great! Confirm your patient details to lock ${selectedDateObj.fullDate} at ${slotTime} immediately.”`;
    }
    return isTe
      ? `“ధన్యవాదాలు! మీ అపాయింట్‌మెంట్ విజయవంతంగా నిర్ధారించబడింది. మీ ఆసుపత్రి పాస్ సిద్ధంగా ఉంది.”`
      : `“Thank you! Your appointment is booked and confirmed. Your Hospital OPD Pass is ready.”`;
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-slate-900/65 backdrop-blur-md overflow-hidden animate-fadeIn">
      <div className="relative w-full max-w-xl max-h-[92vh] flex flex-col rounded-3xl overflow-hidden bg-white border border-slate-200 shadow-2xl text-slate-900 font-sans">
        {/* Top Live AI Call Bar */}
        <div className="px-5 py-3.5 bg-gradient-to-r from-emerald-600 to-teal-600 text-white flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-white/15 border border-white/25 flex items-center justify-center shrink-0">
              <PhoneCall className="w-5 h-5 text-white animate-pulse" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h3 className="text-sm sm:text-base font-bold truncate">TRUESLOT AI Appointment Booking</h3>
              </div>
              <p className="text-[11px] text-emerald-100 flex items-center gap-2">
                <span className="inline-flex items-center gap-1">
                  <span className="w-2 h-2 rounded-full bg-emerald-200 animate-ping" />
                  <span>Live AI Receptionist</span>
                </span>
                <span>•</span>
                <span className="font-mono">{formatTimer(callSeconds)}</span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {/* Voice Script Language Toggle */}
            <button
              type="button"
              onClick={() => setAiLang((prev) => (prev === 'te' ? 'en' : 'te'))}
              className="px-2.5 py-1 rounded-lg bg-white/15 hover:bg-white/25 border border-white/25 text-[11px] font-bold transition"
              title="Switch AI Voice Prompt Language"
            >
              {aiLang === 'te' ? 'తెలుగు' : 'English'}
            </button>
            <button
              type="button"
              onClick={handleClose}
              className="p-1.5 rounded-full bg-white/15 hover:bg-white/25 text-white transition"
              title="End Call"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* AI Voice Prompt Bubble */}
        <div className="px-5 py-3.5 bg-emerald-50/80 border-b border-emerald-200 flex items-start gap-3 shrink-0">
          <Volume2 className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5 animate-pulse" />
          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between gap-2 mb-0.5">
              <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-800">
                AI Receptionist ({aiLang === 'te' ? 'తెలుగు' : 'English'})
              </span>
              <span className="text-[10px] font-mono text-slate-500">
                Helpline: +91 8723-TRUESLOT
              </span>
            </div>
            <p className="text-xs font-medium text-slate-800 leading-relaxed">{aiPromptText()}</p>
          </div>
        </div>

        {/* Scrollable Step Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4 text-xs">
          {error && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 font-semibold flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* STEP 1: HOSPITAL */}
          {step === 'hospital' && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="font-bold text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
                  <Building2 className="w-4 h-4 text-emerald-600" />
                  Step 1: Choose Partner Hospital
                </span>
                <span className="text-[11px] text-slate-500">{(hospitals || []).length} Available</span>
              </div>

              {(hospitals || []).length === 0 ? (
                <div className="p-8 text-center rounded-2xl bg-slate-50 border border-slate-200 text-slate-500">
                  No partner hospitals registered yet. Please add a hospital in Admin Panel first.
                </div>
              ) : (
                <div className="space-y-2.5">
                  {hospitals.map((hosp) => {
                    const hId = hosp.hospitalId || hosp.clinicId;
                    const docCount = (doctors || []).filter(
                      (d) =>
                        d.published !== false &&
                        (d.hospitalId === hId || d.clinicId === hId || d.hospitalName === hosp.name)
                    ).length;

                    return (
                      <button
                        type="button"
                        key={hId}
                        onClick={() => handleSelectHospital(hosp)}
                        className="w-full p-3.5 rounded-2xl bg-slate-50 hover:bg-emerald-50 border border-slate-200 hover:border-emerald-400 text-left transition flex items-center justify-between gap-3 group"
                      >
                        <div className="min-w-0">
                          <p className="text-sm font-bold text-slate-900 group-hover:text-emerald-800 truncate">
                            {hosp.name}
                          </p>
                          <p className="text-[11px] text-slate-500 truncate mt-0.5">
                            {hosp.address}{hosp.area ? `, ${hosp.area}` : ''}
                          </p>
                        </div>
                        <div className="flex flex-col items-end gap-1 shrink-0">
                          <span className="px-2 py-0.5 rounded-full bg-amber-50 border border-amber-200 text-amber-600 font-bold text-[11px] flex items-center gap-1">
                            <Star className="w-3 h-3 fill-current" />
                            {hosp.rating ?? 5.0}
                          </span>
                          <span className="text-[10px] font-semibold text-emerald-700">
                            {docCount} {docCount === 1 ? 'Doctor' : 'Doctors'}
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* STEP 2: DOCTOR */}
          {step === 'doctor' && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => setStep('hospital')}
                  className="text-slate-600 hover:text-slate-900 font-semibold flex items-center gap-1"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Change Hospital</span>
                </button>
                <span className="font-bold text-emerald-700">{selectedHospital?.name}</span>
              </div>

              {hospitalDoctors.length === 0 ? (
                <div className="p-8 text-center rounded-2xl bg-slate-50 border border-slate-200 text-slate-500">
                  No doctors assigned to {selectedHospital?.name} yet. Please pick another hospital.
                </div>
              ) : (
                <div className="space-y-2.5">
                  {hospitalDoctors.map((doc) => (
                    <button
                      type="button"
                      key={doc.doctorId}
                      onClick={() => handleSelectDoctor(doc)}
                      className="w-full p-3.5 rounded-2xl bg-slate-50 hover:bg-emerald-50 border border-slate-200 hover:border-emerald-400 text-left transition flex items-center justify-between gap-3 group"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <img
                          src={doc.avatar}
                          alt={doc.name}
                          className="w-11 h-11 rounded-xl object-cover border border-slate-200 shrink-0"
                        />
                        <div className="min-w-0">
                          <p className="text-sm font-bold text-slate-900 group-hover:text-emerald-800 truncate">
                            {doc.name}
                          </p>
                          <p className="text-[11px] text-emerald-700 font-semibold truncate">
                            {doc.speciality} {doc.roomNo ? `• ${doc.roomNo}` : ''}
                          </p>
                          <p className="text-[10px] text-slate-500 truncate">{doc.timing}</p>
                        </div>
                      </div>
                      <div className="text-right shrink-0">
                        <span className="text-sm font-extrabold text-slate-900 block">₹{doc.consultationFee}</span>
                        <span className="text-[10px] text-emerald-700 font-semibold">10-Min Slot</span>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* STEP 3: DATE & SLOT */}
          {step === 'slot' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => setStep('doctor')}
                  className="text-slate-600 hover:text-slate-900 font-semibold flex items-center gap-1"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Change Doctor</span>
                </button>
                <span className="font-bold text-emerald-700 flex items-center gap-1">
                  <Stethoscope className="w-3.5 h-3.5" />
                  {selectedDoctor?.name}
                </span>
              </div>

              {/* Date Selection */}
              <div className="grid grid-cols-3 gap-2">
                {dateOptions.map((opt) => {
                  const isTodayEnded =
                    opt.label === 'Today' && filterUpcomingSlots(allDoctorSlots, 'Today').length === 0;
                  const active = slotDate === opt.label;
                  return (
                    <button
                      type="button"
                      key={opt.key}
                      onClick={() => setSlotDate(opt.label)}
                      className={`py-2 px-2 rounded-xl border text-center transition flex flex-col items-center justify-center gap-0.5 ${
                        active
                          ? 'bg-emerald-600 border-emerald-600 text-white font-bold shadow-xs'
                          : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100 font-semibold'
                      }`}
                    >
                      <span className="flex items-center gap-1 text-xs">
                        <Calendar className="w-3 h-3" />
                        {opt.label}
                        {isTodayEnded && (
                          <span className="text-[9px] px-1 rounded bg-slate-200 text-slate-700">Ended</span>
                        )}
                      </span>
                      <span className={`text-[10px] ${active ? 'text-emerald-100' : 'text-slate-500'}`}>
                        {opt.shortDate}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Open 10-Min Slots */}
              {availableSlots.length === 0 ? (
                <div className="p-5 rounded-2xl bg-amber-50 border border-amber-200 text-center space-y-2">
                  <Clock className="w-6 h-6 text-amber-600 mx-auto" />
                  <p className="font-bold text-amber-900">All slots for Today have ended.</p>
                  <button
                    type="button"
                    onClick={() => setSlotDate('Tomorrow')}
                    className="px-4 py-1.5 rounded-xl bg-emerald-600 text-white font-bold text-xs"
                  >
                    Switch to Tomorrow
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-3 sm:grid-cols-4 gap-2 max-h-48 overflow-y-auto p-2.5 rounded-2xl bg-slate-50 border border-slate-200">
                  {availableSlots.map((time) => {
                    const isBooked = appointments.some(
                      (a) =>
                        (a.doctorId === selectedDoctor?.doctorId || a.doctorName === selectedDoctor?.name) &&
                        isAppointmentBlockingSlot(a, selectedDateObj.key, time)
                    );
                    const isSelected = slotTime === time;
                    return (
                      <button
                        type="button"
                        key={time}
                        disabled={isBooked}
                        onClick={() => setSlotTime(time)}
                        className={`py-2 px-1.5 rounded-xl border text-center transition ${
                          isBooked
                            ? 'bg-rose-50 border-rose-200 text-rose-700 cursor-not-allowed line-through'
                            : isSelected
                              ? 'bg-emerald-600 border-emerald-600 text-white font-bold ring-2 ring-emerald-300'
                              : 'bg-white border-slate-200 text-slate-800 hover:border-emerald-400 font-semibold'
                        }`}
                      >
                        <span className="font-mono text-[11px] block">{time}</span>
                        <span className={`text-[9px] ${isSelected ? 'text-emerald-100' : 'text-slate-500'}`}>
                          {isBooked ? 'Booked' : '10 min'}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}

              <button
                type="button"
                disabled={!slotTime}
                onClick={handleConfirmSlot}
                className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-bold text-xs shadow-md disabled:opacity-50"
              >
                Confirm {selectedDateObj.shortDate} at {slotTime || '--'} &rarr;
              </button>
            </div>
          )}

          {/* STEP 4: PATIENT DETAILS */}
          {step === 'details' && (
            <form onSubmit={handleFinalizeBooking} className="space-y-3.5">
              <div className="flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => setStep('slot')}
                  className="text-slate-600 hover:text-slate-900 font-semibold flex items-center gap-1"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Change Slot</span>
                </button>
                <span className="font-bold text-emerald-700">
                  {selectedDateObj.fullDate} • {slotTime}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Patient Full Name *</label>
                  <div className="relative">
                    <User className="w-3.5 h-3.5 absolute left-3 top-2.5 text-slate-400" />
                    <input
                      type="text"
                      required
                      value={patientName}
                      onChange={(e) => setPatientName(e.target.value)}
                      className="w-full pl-8 pr-3 py-2 rounded-xl bg-slate-50 border border-slate-300 text-slate-900 focus:bg-white focus:border-emerald-500"
                    />
                  </div>
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Mobile Number *</label>
                  <div className="relative">
                    <Phone className="w-3.5 h-3.5 absolute left-3 top-2.5 text-slate-400" />
                    <input
                      type="tel"
                      required
                      value={patientPhone}
                      onChange={(e) => setPatientPhone(e.target.value)}
                      className="w-full pl-8 pr-3 py-2 rounded-xl bg-slate-50 border border-slate-300 text-slate-900 font-mono focus:bg-white focus:border-emerald-500"
                    />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Age</label>
                  <input
                    type="number"
                    value={patientAge}
                    onChange={(e) => setPatientAge(e.target.value)}
                    placeholder="30"
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-300 text-slate-900 focus:bg-white focus:border-emerald-500"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Gender</label>
                  <select
                    value={patientGender}
                    onChange={(e) => setPatientGender(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-300 text-slate-900 focus:bg-white focus:border-emerald-500"
                  >
                    <option value="Male">Male</option>
                    <option value="Female">Female</option>
                    <option value="Other">Other</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Payment</label>
                  <select
                    value={paymentMode}
                    onChange={(e) => setPaymentMode(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-300 text-slate-900 focus:bg-white focus:border-emerald-500"
                  >
                    <option value="hospital_counter">At Hospital (₹{selectedDoctor?.consultationFee})</option>
                    <option value="online">Pay Online (₹{selectedDoctor?.consultationFee})</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Symptoms / Reason (Optional)</label>
                <input
                  type="text"
                  value={problemDesc}
                  onChange={(e) => setProblemDesc(e.target.value)}
                  placeholder="e.g. Fever, general checkup..."
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-300 text-slate-900 focus:bg-white focus:border-emerald-500"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-3.5 px-4 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-bold text-xs shadow-md flex items-center justify-center gap-2 disabled:opacity-60"
              >
                <Sparkles className="w-4 h-4" />
                <span>{submitting ? 'Booking via AI...' : 'Book & Confirm Appointment via AI'}</span>
              </button>
            </form>
          )}

          {/* STEP 5: CONFIRMED */}
          {step === 'confirmed' && bookedAppointment && (
            <div className="p-5 rounded-2xl bg-emerald-50 border border-emerald-200 text-center space-y-4">
              <div className="w-12 h-12 rounded-2xl bg-emerald-600 text-white flex items-center justify-center mx-auto shadow-md">
                <CheckCircle2 className="w-7 h-7" />
              </div>
              <div>
                <span className="px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-300 font-mono font-bold text-[11px]">
                  {bookedAppointment.bookingReference}
                </span>
                <h4 className="text-base font-bold text-slate-900 mt-2">
                  Booked &amp; Confirmed via AI Call!
                </h4>
                <p className="text-xs text-slate-600 mt-1">
                  <strong>{bookedAppointment.doctorName}</strong> at <strong>{bookedAppointment.hospitalName}</strong>
                  <br />
                  {bookedAppointment.slotDate} ({bookedAppointment.calendarDate}) • {bookedAppointment.slotTime}
                </p>
              </div>

              <div className="flex flex-col sm:flex-row gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    const apt = bookedAppointment;
                    handleClose();
                    setActiveReceiptAppointment(apt);
                  }}
                  className="flex-1 py-3 px-4 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-bold text-xs flex items-center justify-center gap-1.5 shadow-md"
                >
                  <Receipt className="w-4 h-4" />
                  <span>View &amp; Save Hospital Pass</span>
                </button>
                <button
                  type="button"
                  onClick={handleClose}
                  className="py-3 px-4 rounded-xl bg-white border border-slate-300 text-slate-700 font-semibold text-xs hover:bg-slate-100"
                >
                  Done
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
