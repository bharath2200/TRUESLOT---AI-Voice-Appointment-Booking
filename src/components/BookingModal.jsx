import React, { useState, useMemo, useEffect } from 'react';
import { X, Calendar, Clock, User, Phone, AlertCircle, CreditCard, Banknote, Sparkles, Lock, LogIn, Star } from 'lucide-react';
import { useBooking } from '../context/BookingContext';
import { useAuth, getUnratedCompletedAppointment } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import {
  generateDoctor10MinSlots,
  filterUpcomingSlots,
  isSlotCompleted,
  getBookingDateOptions,
  isAppointmentBlockingSlot,
} from '../utils/slotHelper';

export default function BookingModal() {
  const {
    selectedDoctorForBooking,
    setSelectedDoctorForBooking,
    setPendingRatingPrompt,
    initiateBooking,
    appointments,
  } = useBooking();
  const {
    authenticatedPatient,
    isPatientAuthenticated,
    authenticatedHospital,
    authenticatedStaff,
    currentRole,
    ROLES,
    openPatientAuthModal,
  } = useAuth();
  const { t } = useLanguage();

  const doctor = selectedDoctorForBooking;
  const isHospitalWalkIn = Boolean(
    (authenticatedHospital || authenticatedStaff) && currentRole === ROLES.HOSPITAL_ADMIN
  );

  // Initialize slotDate: if all slots for Today are completed, default directly to Tomorrow
  const [slotDate, setSlotDate] = useState(() => {
    if (selectedDoctorForBooking) {
      const all = generateDoctor10MinSlots(selectedDoctorForBooking);
      const remainingToday = filterUpcomingSlots(all, 'Today');
      if (remainingToday.length === 0) return 'Tomorrow';
    }
    return 'Today';
  });
  const [slotTime, setSlotTime] = useState('');
  const [patientName, setPatientName] = useState(authenticatedPatient?.name || '');
  const [patientPhone, setPatientPhone] = useState(authenticatedPatient?.phone || '');
  const [patientAge, setPatientAge] = useState(authenticatedPatient?.age || '');
  const [patientGender, setPatientGender] = useState(authenticatedPatient?.gender || 'Male');
  const [problemDesc, setProblemDesc] = useState('');
  const [preferredLanguage, setPreferredLanguage] = useState('te');
  const [paymentMode, setPaymentMode] = useState('hospital_counter'); // 'hospital_counter' or 'online'
  const [validationError, setValidationError] = useState('');

  // Pre-fill patient profile when logged in and modal opens
  useEffect(() => {
    if (doctor && authenticatedPatient && !isHospitalWalkIn) {
      setPatientName((prev) => prev || authenticatedPatient.name || '');
      setPatientPhone((prev) => prev || authenticatedPatient.phone || '');
      setPatientAge((prev) => prev || authenticatedPatient.age || '');
      setPatientGender(authenticatedPatient.gender || 'Male');
    }
  }, [doctor, authenticatedPatient, isHospitalWalkIn]);

  // Generate doctor's full configured shift slots (all shifts)
  const allDoctorSlots = useMemo(() => {
    if (!doctor) return [];
    return generateDoctor10MinSlots(doctor);
  }, [doctor]);

  // When doctor opens, if all slots for Today are completed, default to Tomorrow
  useEffect(() => {
    if (doctor) {
      const all = generateDoctor10MinSlots(doctor);
      const remainingToday = filterUpcomingSlots(all, 'Today');
      if (remainingToday.length === 0) {
        setSlotDate('Tomorrow');
      } else {
        setSlotDate('Today');
      }
    }
  }, [doctor]);

  const dateOptions = useMemo(() => getBookingDateOptions(), [doctor]);
  const selectedDateObj = dateOptions.find((d) => d.label === slotDate) || dateOptions[0];

  // Available slots for selected date: completed past slots are hidden for 'Today'
  const availableSlots = useMemo(() => {
    return filterUpcomingSlots(allDoctorSlots, slotDate);
  }, [allDoctorSlots, slotDate]);

  // Set default slot when availableSlots or date changes
  useEffect(() => {
    if (availableSlots.length > 0) {
      const firstAvailable = availableSlots.find(time => {
        return !appointments.some(
          a => (a.doctorId === doctor?.doctorId || a.doctorName === doctor?.name) &&
            isAppointmentBlockingSlot(a, selectedDateObj.key, time)
        );
      });
      setSlotTime(firstAvailable || availableSlots[0]);
    } else {
      setSlotTime('');
    }
  }, [availableSlots, selectedDateObj.key, appointments, doctor]);

  if (!selectedDoctorForBooking) return null;

  if (!isPatientAuthenticated && !isHospitalWalkIn) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-md">
        <div className="relative w-full max-w-md rounded-3xl bg-white border border-slate-200 shadow-2xl p-6 text-center space-y-4 font-sans animate-fadeIn">
          <button
            type="button"
            onClick={() => setSelectedDoctorForBooking(null)}
            className="absolute top-4 right-4 p-2 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-500 transition"
            title="Close"
          >
            <X className="w-4 h-4" />
          </button>
          <div className="w-14 h-14 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-center justify-center mx-auto text-emerald-600">
            <Lock className="w-7 h-7" />
          </div>
          <div>
            <h3 className="text-lg font-bold text-slate-900">Patient Login Required</h3>
            <p className="text-xs text-slate-600 mt-1 leading-relaxed">
              Sign in or create a free TRUESLOT patient account to book a slot with{' '}
              <strong className="text-slate-900">{doctor.name}</strong> and save your hospital pass &amp; receipt.
            </p>
          </div>
          <div className="flex flex-col sm:flex-row gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => {
                const targetDoc = doctor;
                setSelectedDoctorForBooking(null);
                openPatientAuthModal({ mode: 'login', pendingDoctor: targetDoc });
              }}
              className="flex-1 py-2.5 px-4 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-bold text-xs shadow-md flex items-center justify-center gap-1.5 transition"
            >
              <LogIn className="w-4 h-4" />
              <span>Sign In / Register</span>
            </button>
            <button
              type="button"
              onClick={() => setSelectedDoctorForBooking(null)}
              className="py-2.5 px-4 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-xs transition"
            >
              Cancel
            </button>
          </div>
        </div>
      </div>
    );
  }

  const unratedCompleted = !isHospitalWalkIn
    ? getUnratedCompletedAppointment(appointments, authenticatedPatient)
    : null;

  if (unratedCompleted) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-md">
        <div className="relative w-full max-w-md rounded-3xl bg-white border border-slate-200 shadow-2xl p-6 text-center space-y-4 font-sans animate-fadeIn">
          <button
            type="button"
            onClick={() => setSelectedDoctorForBooking(null)}
            className="absolute top-4 right-4 p-2 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-500 transition"
            title="Close"
          >
            <X className="w-4 h-4" />
          </button>
          <div className="w-14 h-14 rounded-2xl bg-amber-50 border border-amber-200 flex items-center justify-center mx-auto text-amber-600">
            <Star className="w-7 h-7 fill-current" />
          </div>
          <div>
            <h3 className="text-lg font-bold text-slate-900">Previous Hospital Rating Required</h3>
            <p className="text-xs text-slate-600 mt-1 leading-relaxed">
              Before booking with <strong className="text-slate-900">{doctor.name}</strong>, please rate your completed visit at{' '}
              <strong className="text-slate-900">{unratedCompleted.hospitalName || unratedCompleted.clinicName}</strong>.
            </p>
          </div>
          <div className="flex flex-col sm:flex-row gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => {
                const targetDoc = doctor;
                setSelectedDoctorForBooking(null);
                setPendingRatingPrompt({ appointment: unratedCompleted, nextDoctor: targetDoc });
              }}
              className="flex-1 py-2.5 px-4 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 text-white font-bold text-xs shadow-md flex items-center justify-center gap-1.5 transition"
            >
              <Star className="w-4 h-4 fill-current" />
              <span>Rate Previous Visit</span>
            </button>
            <button
              type="button"
              onClick={() => setSelectedDoctorForBooking(null)}
              className="py-2.5 px-4 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-xs transition"
            >
              Cancel
            </button>
          </div>
        </div>
      </div>
    );
  }

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!patientName.trim()) {
      setValidationError('Please enter patient full name');
      return;
    }
    if (!patientPhone.trim() || patientPhone.length < 10) {
      setValidationError('Please enter a valid mobile number for the AI confirmation call');
      return;
    }
    if (!slotTime) {
      setValidationError('Please select an available 10-minute slot');
      return;
    }
    if (slotDate === 'Today' && isSlotCompleted(slotTime, 'Today')) {
      setValidationError('This time slot has already completed. Please select an upcoming slot.');
      return;
    }

    setValidationError('');

    initiateBooking({
      userId: authenticatedPatient?.patientId || null,
      bookedByName: authenticatedPatient?.name || patientName,
      bookedByPhone: authenticatedPatient?.phone || patientPhone,
      patientId: authenticatedPatient?.patientId,
      doctorId: doctor.doctorId,
      doctorName: doctor.name,
      doctorSpeciality: doctor.speciality,
      doctorRoomNo: doctor.roomNo || '',
      hospitalId: doctor.hospitalId || doctor.clinicId,
      clinicId: doctor.clinicId || doctor.hospitalId,
      hospitalName: doctor.hospitalName || doctor.clinicName,
      clinicName: doctor.clinicName || doctor.hospitalName,
      hospitalAddress: doctor.hospitalAddress || doctor.clinicAddress || '',
      feeAmount: doctor.consultationFee,
      bookingSource: isHospitalWalkIn ? 'hospital_walkin' : 'website',
      slotDate: selectedDateObj.label,
      slotDateKey: selectedDateObj.key,
      calendarDate: selectedDateObj.fullDate,
      slotTime,
      patientName,
      patientPhone,
      patientAge: parseInt(patientAge, 10) || 30,
      patientGender,
      problemDesc,
      preferredLanguage,
      paymentMode,
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-slate-900/60 backdrop-blur-md overflow-hidden">
      <div className="relative w-full max-w-xl max-h-[92vh] sm:max-h-[90vh] flex flex-col rounded-3xl overflow-hidden bg-white border border-slate-200 shadow-2xl text-slate-900 font-sans animate-fadeIn">
        {/* Header - Fixed at top, never cut off or stuck */}
        <div className="px-5 sm:px-6 py-3.5 sm:py-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between flex-shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <img
              src={doctor.avatar}
              alt={doctor.name}
              className="w-11 h-11 sm:w-12 sm:h-12 rounded-full object-cover border-2 border-emerald-500 shadow-xs flex-shrink-0"
            />
            <div className="min-w-0">
              <h3 className="text-sm sm:text-base font-bold text-slate-900 truncate">{t('booking_title')}</h3>
              <p className="text-xs text-emerald-700 font-bold truncate">
                {doctor.name} • {doctor.speciality}
              </p>
              <div className="flex items-center gap-2 mt-0.5 text-[11px] text-slate-500">
                <span>{doctor.roomNo || 'OPD Room 101'}</span>
                <span>•</span>
                <span className="text-emerald-700 font-semibold">10 Min Checkup</span>
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setSelectedDoctorForBooking(null)}
            className="p-2 rounded-full bg-slate-100 text-slate-500 hover:text-slate-800 hover:bg-slate-200 transition flex-shrink-0 ml-2"
            title="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Form Content */}
        <form onSubmit={handleSubmit} className="flex-1 flex flex-col min-h-0 overflow-hidden">
          <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-5 text-sm">
            {/* Temporary hold banner */}
            <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-start gap-3 text-xs text-emerald-900">
              <Sparkles className="w-5 h-5 text-emerald-600 flex-shrink-0 mt-0.5" />
              <div>
                <p className="font-bold text-emerald-800 flex items-center gap-2">
                  15-Minute Guaranteed Slot Hold Policy
                  <span className="px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-800 text-[10px] font-bold">
                    Max 10 Mins / Patient
                  </span>
                </p>
                <p className="text-slate-600 mt-0.5 leading-relaxed">
                  When you click continue, this 10-minute time slot will be reserved exclusively for you. TRUESLOT AI will place an automated phone call to confirm.
                </p>
              </div>
            </div>

            {/* Date & Slot selection */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <label className="block text-xs font-bold text-slate-800 uppercase tracking-wider">
                  {t('select_date')} & {t('time slot')}
                </label>
                <span className="text-[11px] text-slate-500">
                  Doctor Timings: <strong className="text-emerald-700 font-mono font-bold">{doctor.timing}</strong>
                </span>
              </div>

              <div className="grid grid-cols-3 gap-2">
                {dateOptions.map(dateOption => {
                  const isToday = dateOption.label === 'Today';
                  const isTodayEnded = isToday && filterUpcomingSlots(allDoctorSlots, 'Today').length === 0;
                  const isSelectedDate = slotDate === dateOption.label;

                  return (
                    <button
                      type="button"
                      key={dateOption.key}
                      onClick={() => setSlotDate(dateOption.label)}
                      className={`py-2 px-2 sm:px-3 rounded-xl text-xs font-bold border transition flex flex-col items-center justify-center gap-0.5 ${isSelectedDate
                        ? 'bg-emerald-600 border-emerald-600 text-white shadow-xs'
                        : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                        }`}
                    >
                      <div className="flex items-center justify-center gap-1">
                        <Calendar className="w-3.5 h-3.5 flex-shrink-0" />
                        <span>{dateOption.label}</span>
                        {isTodayEnded && (
                          <span className={`text-[9px] px-1 rounded font-bold ml-0.5 ${isSelectedDate ? 'bg-emerald-800 text-emerald-100' : 'bg-slate-200 text-slate-600'
                            }`}>
                            Ended
                          </span>
                        )}
                      </div>
                      <span className={`text-[10px] font-medium ${isSelectedDate ? 'text-emerald-100' : 'text-slate-500'}`}>
                        {dateOption.shortDate}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* 10-Minute Slots Grid */}
              <div className="space-y-1.5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between text-[11px] text-slate-600 gap-1.5">
                  <span className="font-semibold">
                    {slotDate === 'Today' ? (
                      <>Upcoming Slots • <span className="text-emerald-700 font-bold">{selectedDateObj.fullDate}</span> ({availableSlots.length} Remaining):</>
                    ) : (
                      <>Available Slots • <span className="text-emerald-700 font-bold">{selectedDateObj.fullDate}</span> ({availableSlots.length} Total):</>
                    )}
                  </span>
                  <div className="flex items-center gap-3 flex-wrap">
                    <span className="inline-flex items-center gap-1 font-medium text-emerald-800">
                      <span className="w-2 h-2 rounded-full bg-emerald-600 inline-block" /> Available
                    </span>
                    <span className="inline-flex items-center gap-1 font-semibold text-rose-700 bg-rose-50 px-1.5 py-0.5 rounded border border-rose-200">
                      <Lock className="w-3 h-3 text-rose-600" /> Booked
                    </span>
                    <span className="inline-flex items-center gap-1 font-medium text-slate-700">
                      <span className="w-2 h-2 rounded-full bg-emerald-500 ring-2 ring-emerald-300 inline-block" /> Selected
                    </span>
                  </div>
                </div>

                {availableSlots.length === 0 ? (
                  <div className="p-5 rounded-2xl bg-amber-50 border border-amber-200 text-center space-y-2.5">
                    <Clock className="w-7 h-7 text-amber-600 mx-auto" />
                    <p className="font-bold text-xs text-amber-900">
                      All consultation slots for Today are completed
                    </p>
                    <p className="text-[11px] text-amber-700 max-w-sm mx-auto leading-relaxed">
                      Doctor's OPD hours for today have completed. Please select <strong>Tomorrow</strong> or <strong>Day After</strong> to book your checkup.
                    </p>
                    <button
                      type="button"
                      onClick={() => setSlotDate('Tomorrow')}
                      className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-xs transition inline-flex items-center gap-1.5"
                    >
                      <Calendar className="w-3.5 h-3.5" />
                      <span>Select Tomorrow</span>
                    </button>
                  </div>
                ) : (
                  <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-2 max-h-48 overflow-y-auto p-2.5 rounded-2xl bg-slate-50 border border-slate-200">
                    {availableSlots.map(time => {
                      const isBooked = appointments.some(
                        a => (a.doctorId === doctor.doctorId || a.doctorName === doctor.name) &&
                          isAppointmentBlockingSlot(a, selectedDateObj.key, time)
                      );
                      const isSelected = slotTime === time;

                      return (
                        <button
                          type="button"
                          key={time}
                          disabled={isBooked}
                          onClick={() => setSlotTime(time)}
                          className={`py-2 px-1.5 rounded-xl text-xs font-semibold border text-center transition flex flex-col items-center justify-center relative ${isBooked
                            ? 'bg-rose-50 border-rose-300 text-rose-800 cursor-not-allowed shadow-2xs'
                            : isSelected
                              ? 'bg-emerald-600 border-emerald-600 text-white shadow-sm ring-2 ring-emerald-400 font-bold'
                              : 'bg-white border-slate-200 text-slate-700 hover:border-emerald-400 hover:text-emerald-700 shadow-2xs'
                            }`}
                          title={isBooked ? `Time slot ${time} is already booked. Please choose another available slot.` : `Book ${time} (10 min checkup)`}
                        >
                          <div className="flex items-center justify-center gap-1">
                            {isBooked && <Lock className="w-3 h-3 text-rose-600 flex-shrink-0" />}
                            <span className={`font-mono text-[11px] font-bold ${isBooked ? 'line-through text-rose-900' : ''}`}>{time}</span>
                          </div>
                          {isBooked ? (
                            <span className="inline-flex items-center gap-0.5 text-[9px] uppercase tracking-wider text-rose-700 font-sans font-bold mt-0.5 bg-rose-100/90 px-1 py-0.5 rounded border border-rose-200">
                              <Lock className="w-2.5 h-2.5" /> Booked
                            </span>
                          ) : (
                            <span className={`text-[9px] font-sans font-normal mt-0.5 ${isSelected ? 'text-emerald-100' : 'text-slate-500'}`}>10 min</span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                )}

                <p className="text-[10px] text-slate-500 flex items-center gap-1">
                  <span className="text-rose-600 font-bold">🔒 Note:</span> Red slots with lock icon are already booked. Please pick an open slot.
                </p>
              </div>
            </div>

            {/* Patient Details */}
            <div className="space-y-3 pt-2 border-t border-slate-200">
              <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
                <User className="w-4 h-4 text-emerald-600" />
                {t('patient_details')}
              </h4>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">{t('full_name')} *</label>
                  <input
                    type="text"
                    required
                    placeholder="Enter patient full name"
                    value={patientName}
                    onChange={(e) => setPatientName(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-slate-300 text-slate-900 text-xs focus:outline-none focus:border-emerald-500 shadow-2xs"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    {t('phone_number')} *
                  </label>
                  <div className="relative">
                    <Phone className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
                    <input
                      type="tel"
                      required
                      placeholder="10-digit mobile number"
                      value={patientPhone}
                      onChange={(e) => setPatientPhone(e.target.value)}
                      className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-white border border-slate-300 text-slate-900 text-xs focus:outline-none focus:border-emerald-500 font-mono shadow-2xs"
                    />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">{t('age')}</label>
                  <input
                    type="number"
                    placeholder="e.g. 35"
                    value={patientAge}
                    onChange={(e) => setPatientAge(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-white border border-slate-300 text-slate-900 text-xs focus:outline-none focus:border-emerald-500 shadow-2xs"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">{t('gender')}</label>
                  <select
                    value={patientGender}
                    onChange={(e) => setPatientGender(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-white border border-slate-300 text-slate-900 text-xs focus:outline-none focus:border-emerald-500 shadow-2xs cursor-pointer"
                  >
                    <option value="Male">{t('male')}</option>
                    <option value="Female">{t('female')}</option>
                    <option value="Other">{t('other')}</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">AI Voice Lang</label>
                  <select
                    value={preferredLanguage}
                    onChange={(e) => setPreferredLanguage(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-white border border-slate-300 text-emerald-700 font-bold text-xs focus:outline-none focus:border-emerald-500 shadow-2xs cursor-pointer"
                  >
                    <option value="te">తెలుగు (Telugu)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">{t('problem_desc')}</label>
                <textarea
                  rows={2}
                  value={problemDesc}
                  onChange={(e) => setProblemDesc(e.target.value)}
                  placeholder="Brief reason for consultation..."
                  className="w-full px-3 py-2 rounded-xl bg-white border border-slate-300 text-slate-900 text-xs focus:outline-none focus:border-emerald-500 shadow-2xs"
                />
              </div>
            </div>

            {/* Payment Selection */}
            <div className="space-y-2 pt-2 border-t border-slate-200">
              <label className="block text-xs font-bold text-slate-800 uppercase tracking-wider">
                Payment Preference
              </label>
              <div className="grid grid-cols-2 gap-3">
                <label
                  onClick={() => setPaymentMode('hospital_counter')}
                  className={`p-3 rounded-2xl border cursor-pointer flex items-center gap-3 transition shadow-xs ${paymentMode === 'hospital_counter' || paymentMode === 'clinic_counter'
                    ? 'bg-emerald-50 border-emerald-500 text-slate-900 ring-2 ring-emerald-500/30'
                    : 'bg-white border-slate-200 text-slate-600 hover:border-slate-300'
                    }`}
                >
                  <Banknote className="w-5 h-5 text-emerald-600 flex-shrink-0" />
                  <div className="text-xs">
                    <p className="font-bold text-slate-900">Pay at Hospital Counter</p>
                    <p className="text-[11px] text-slate-500">₹{doctor.consultationFee} (Cash / UPI)</p>
                  </div>
                </label>

                <label
                  onClick={() => setPaymentMode('online')}
                  className={`p-3 rounded-2xl border cursor-pointer flex items-center gap-3 transition shadow-xs ${paymentMode === 'online'
                    ? 'bg-emerald-50 border-emerald-500 text-slate-900 ring-2 ring-emerald-500/30'
                    : 'bg-white border-slate-200 text-slate-600 hover:border-slate-300'
                    }`}
                >
                  <CreditCard className="w-5 h-5 text-teal-600 flex-shrink-0" />
                  <div className="text-xs">
                    <p className="font-bold text-slate-900">Pay Online Now</p>
                    <p className="text-[11px] text-slate-500">₹{doctor.consultationFee} (Instant receipt)</p>
                  </div>
                </label>
              </div>
            </div>

          </div>

          {/* Sticky Footer */}
          <div className="p-4 sm:p-5 bg-slate-50 border-t border-slate-200 flex-shrink-0 space-y-2.5">
            {validationError && (
              <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-300 text-xs text-rose-700 flex items-center gap-2">
                <AlertCircle className="w-4 h-4 flex-shrink-0 text-rose-600" />
                <span>{validationError}</span>
              </div>
            )}

            {/* Submit */}
            <button
              type="submit"
              className="w-full py-3.5 px-4 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-bold text-sm shadow-md shadow-emerald-600/30 transition-all transform active:scale-[0.99] flex items-center justify-center gap-2"
            >
              <Sparkles className="w-4 h-4 text-emerald-100" />
              <span>{t('confirm_and_hold')}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
