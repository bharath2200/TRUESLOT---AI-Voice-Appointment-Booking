import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Calendar,
  Clock,
  Phone,
  ShieldCheck,
  PhoneCall,
  CheckCircle2,
  XCircle,
  Receipt,
  User,
  LogOut,
  Plus,
  Stethoscope,
  Star,
} from 'lucide-react';
import { useBooking } from '../context/BookingContext';
import { useAuth, doesAppointmentBelongToPatient } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { PatientAuthCard } from './PatientAuthModal';
import { getReadableSlotDate } from './AppointmentReceiptModal';

export default function MyAppointments() {
  const navigate = useNavigate();
  const {
    appointments,
    cancelAppointment,
    setActiveAiCall,
    playRingtone,
    setActiveReceiptAppointment,
    setPendingRatingPrompt,
  } = useBooking();
  const { authenticatedPatient, isPatientAuthenticated, logoutPatient } = useAuth();
  const { t } = useLanguage();
  const [filterStatus, setFilterStatus] = useState('all');
  const [now, setNow] = useState(Date.now());

  // Update current time every second for hold countdown timers
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  // Filter appointments belonging to the currently logged-in patient
  const myAppointments = useMemo(() => {
    if (!authenticatedPatient) return [];
    return (appointments || []).filter((apt) =>
      doesAppointmentBelongToPatient(apt, authenticatedPatient)
    );
  }, [appointments, authenticatedPatient]);

  const filtered =
    filterStatus === 'all'
      ? myAppointments
      : myAppointments.filter((a) => a.status === filterStatus);

  const stats = useMemo(() => {
    const total = myAppointments.length;
    const confirmed = myAppointments.filter((a) => a.status === 'confirmed').length;
    const pending = myAppointments.filter((a) => a.status === 'pending_ai_confirmation').length;
    const completed = myAppointments.filter((a) => a.status === 'completed').length;
    return { total, confirmed, pending, completed };
  }, [myAppointments]);

  const handleSimulateCallAgain = (apt) => {
    playRingtone();
    setActiveAiCall({
      appointment: apt,
      callStartTime: Date.now(),
      status: 'ringing',
    });
  };

  const getStatusBadge = (status) => {
    switch (status) {
      case 'confirmed':
        return (
          <span className="px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-bold flex items-center gap-1 shadow-xs">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
            Confirmed
          </span>
        );
      case 'pending_ai_confirmation':
        return (
          <span className="px-2.5 py-1 rounded-full bg-amber-50 text-amber-700 border border-amber-200 text-xs font-bold flex items-center gap-1 animate-pulse shadow-xs">
            <Clock className="w-3.5 h-3.5 text-amber-600" />
            Pending AI Call
          </span>
        );
      case 'completed':
        return (
          <span className="px-2.5 py-1 rounded-full bg-sky-50 text-sky-700 border border-sky-200 text-xs font-bold flex items-center gap-1 shadow-xs">
            <CheckCircle2 className="w-3.5 h-3.5 text-sky-600" />
            Completed
          </span>
        );
      case 'cancelled':
      case 'declined':
        return (
          <span className="px-2.5 py-1 rounded-full bg-rose-50 text-rose-700 border border-rose-200 text-xs font-bold flex items-center gap-1 shadow-xs">
            <XCircle className="w-3.5 h-3.5 text-rose-600" />
            {status === 'declined' ? 'Declined' : 'Cancelled'}
          </span>
        );
      case 'expired':
        return (
          <span className="px-2.5 py-1 rounded-full bg-slate-100 text-slate-600 border border-slate-200 text-xs font-bold flex items-center gap-1">
            <Clock className="w-3.5 h-3.5 text-slate-400" />
            Hold Expired
          </span>
        );
      default:
        return (
          <span className="px-2.5 py-1 rounded-full bg-slate-100 text-slate-700 border border-slate-200 text-xs font-semibold">
            {status}
          </span>
        );
    }
  };

  // Gate history & receipts behind Patient Login
  if (!isPatientAuthenticated) {
    return (
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12 font-sans min-h-screen flex flex-col items-center justify-center">
        <div className="text-center mb-6 max-w-lg">
          <h2 className="text-2xl sm:text-3xl font-bold text-slate-900">
            {t('my_appointments')} &amp; Hospital Passes
          </h2>
          <p className="text-xs sm:text-sm text-slate-600 mt-1.5">
            Sign in with your patient account to view your booking history, check upcoming slots, and save or print your Hospital OPD Pass Cards &amp; Receipts.
          </p>
        </div>

        <PatientAuthCard
          initialMode="login"
          promptMessage="Sign in or create an account to access your personal booking history and downloadable hospital passes."
        />
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 text-slate-900 font-sans min-h-screen">
      {/* Logged-in Patient Profile & Quick Summary Strip */}
      <div className="p-5 rounded-3xl bg-white/95 border border-slate-200 shadow-sm mb-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-12 h-12 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-700 shrink-0">
            <User className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-lg sm:text-xl font-bold text-slate-900">
                {authenticatedPatient.name}
              </h2>
              <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[11px] font-bold">
                Signed In
              </span>
            </div>
            <p className="text-xs text-slate-500 font-mono mt-0.5">
              Mobile: {authenticatedPatient.phone}
              {authenticatedPatient.email ? ` • ${authenticatedPatient.email}` : ''}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          <button
            onClick={() => navigate('/doctors')}
            className="px-4 py-2 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-bold text-xs flex items-center gap-1.5 shadow-sm transition"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Book New Appointment</span>
          </button>

          <button
            onClick={logoutPatient}
            className="px-3.5 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-700 font-semibold text-xs flex items-center gap-1.5 transition"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sign Out</span>
          </button>
        </div>
      </div>

      {/* History Stats Row */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-8">
        <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-2xs">
          <span className="text-[11px] font-semibold text-slate-500 uppercase">Total Bookings</span>
          <p className="text-2xl font-extrabold text-slate-900 mt-1">{stats.total}</p>
        </div>
        <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-2xs">
          <span className="text-[11px] font-semibold text-emerald-700 uppercase">Confirmed Passes</span>
          <p className="text-2xl font-extrabold text-emerald-700 mt-1">{stats.confirmed}</p>
        </div>
        <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-2xs">
          <span className="text-[11px] font-semibold text-amber-700 uppercase">Pending AI Hold</span>
          <p className="text-2xl font-extrabold text-amber-600 mt-1">{stats.pending}</p>
        </div>
        <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-2xs">
          <span className="text-[11px] font-semibold text-sky-700 uppercase">Completed Visits</span>
          <p className="text-2xl font-extrabold text-sky-700 mt-1">{stats.completed}</p>
        </div>
      </div>

      {/* Section Title & Filter Pills */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 mb-6">
        <div className="min-w-0 flex-1">
          <h3 className="text-xl sm:text-2xl font-bold text-slate-900">
            Booking History &amp; Saved Passes
          </h3>
          <p className="text-xs text-slate-600 mt-0.5">
            Open any confirmed booking to save your Hospital Pass Card (PNG / PDF) and show it at the hospital counter.
          </p>
        </div>

        <div className="inline-flex flex-nowrap items-center gap-1 p-1 rounded-2xl bg-slate-100 border border-slate-200 shrink-0 overflow-x-auto max-w-full self-start lg:self-auto">
          {['all', 'confirmed', 'pending_ai_confirmation', 'completed', 'cancelled'].map((st) => (
            <button
              key={st}
              onClick={() => setFilterStatus(st)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold capitalize whitespace-nowrap shrink-0 transition ${
                filterStatus === st
                  ? 'bg-emerald-600 text-white font-bold shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {st === 'pending_ai_confirmation' ? 'Pending AI' : st}
            </button>
          ))}
        </div>
      </div>

      {/* Appointment Cards */}
      {filtered.length === 0 ? (
        <div className="p-14 text-center rounded-3xl bg-white border border-slate-200 shadow-sm space-y-3">
          <Calendar className="w-12 h-12 text-slate-400 mx-auto" />
          <h3 className="text-base font-bold text-slate-900">No Appointments Found</h3>
          <p className="text-xs text-slate-500 max-w-sm mx-auto">
            {myAppointments.length === 0
              ? 'You have not booked any doctor appointments yet. Browse doctors to book your first 10-minute slot.'
              : 'No bookings match this status filter.'}
          </p>
          <button
            onClick={() => navigate('/doctors')}
            className="mt-2 px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs inline-flex items-center gap-1.5 shadow-sm transition"
          >
            <Stethoscope className="w-3.5 h-3.5" />
            <span>Find Doctors</span>
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((apt) => {
            const remainingSeconds = apt.holdExpiresAt
              ? Math.max(0, Math.floor((apt.holdExpiresAt - now) / 1000))
              : 0;
            const remainingMinutes = Math.floor(remainingSeconds / 60);
            const remainingSecsMod = remainingSeconds % 60;
            const readableDate = getReadableSlotDate(apt);

            return (
              <div
                key={apt.appointmentId}
                className="rounded-3xl bg-white border border-slate-200 hover:border-slate-300 transition p-6 shadow-sm"
              >
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
                  {/* Left: Booking Details */}
                  <div className="space-y-3 flex-1">
                    <div className="flex items-center gap-3 flex-wrap">
                      <span className="font-mono text-xs font-bold px-3 py-1 rounded-lg bg-emerald-50 text-emerald-800 border border-emerald-200">
                        {apt.bookingReference}
                      </span>
                      {getStatusBadge(apt.status)}
                      <span className="text-xs text-slate-500">
                        Booked on {apt.createdAt?.slice(0, 10) || 'Today'}
                      </span>
                    </div>

                    <div>
                      <h3 className="text-lg font-bold text-slate-900">
                        {apt.doctorName}
                      </h3>
                      <p className="text-xs text-emerald-700 font-semibold">
                        {apt.doctorSpeciality} • {apt.hospitalName || apt.clinicName}
                        {apt.doctorRoomNo ? ` • ${apt.doctorRoomNo}` : ''}
                      </p>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs text-slate-700 pt-1">
                      <div className="flex items-center gap-2">
                        <Calendar className="w-4 h-4 text-emerald-600 shrink-0" />
                        <span>Date: <strong className="text-slate-900">{readableDate}</strong></span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Clock className="w-4 h-4 text-teal-600 shrink-0" />
                        <span>Time: <strong className="text-slate-900">{apt.slotTime}</strong></span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Phone className="w-4 h-4 text-slate-500 shrink-0" />
                        <span>Patient: <strong className="text-slate-900">{apt.patientName}</strong></span>
                      </div>
                    </div>

                    {/* Pending Hold Countdown Banner */}
                    {apt.status === 'pending_ai_confirmation' && (
                      <div className="p-3.5 rounded-2xl bg-amber-50 border border-amber-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                        <div className="flex items-center gap-2 text-amber-900">
                          <Clock className="w-4 h-4 animate-spin text-amber-600 shrink-0" />
                          <span>
                            Slot Held Exclusively. Hold expires in:{' '}
                            <strong className="font-mono text-amber-950 text-sm">
                              {remainingMinutes}:{remainingSecsMod < 10 ? `0${remainingSecsMod}` : remainingSecsMod}
                            </strong>
                          </span>
                        </div>
                        <button
                          onClick={() => handleSimulateCallAgain(apt)}
                          className="px-3.5 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs flex items-center justify-center gap-1.5 transition shadow-xs"
                        >
                          <PhoneCall className="w-3.5 h-3.5" />
                          Answer AI Call
                        </button>
                      </div>
                    )}

                    {/* Confirmed AI Call Metadata */}
                    {apt.status === 'confirmed' && apt.aiConfirmation && (
                      <div className="p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 flex items-center justify-between flex-wrap gap-2">
                        <span className="flex items-center gap-1.5 font-medium">
                          <ShieldCheck className="w-4 h-4 text-emerald-600" />
                          Confirmed via Smart AI Voice Call ({apt.aiConfirmation.language === 'te' ? 'Telugu' : 'English'})
                        </span>
                        <span className="text-slate-500 font-mono text-[11px]">
                          Call Ref: {apt.aiConfirmation.providerCallId}
                        </span>
                      </div>
                    )}

                    {/* Completed Visit Rating Status */}
                    {apt.status === 'completed' && (
                      apt.patientRating >= 1 ? (
                        <div className="p-2.5 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 flex items-center justify-between flex-wrap gap-2">
                          <span className="flex items-center gap-1.5 font-bold">
                            <Star className="w-4 h-4 text-amber-500 fill-current" />
                            You rated {apt.hospitalName || apt.clinicName}: {apt.patientRating}/5
                          </span>
                          {apt.patientReview && (
                            <span className="text-[11px] text-slate-600 italic truncate max-w-xs">
                              &ldquo;{apt.patientReview}&rdquo;
                            </span>
                          )}
                        </div>
                      ) : (
                        <div className="p-2.5 rounded-xl bg-amber-50 border border-amber-300 text-xs text-amber-900 flex items-center justify-between flex-wrap gap-2">
                          <span className="flex items-center gap-1.5 font-semibold">
                            <Star className="w-4 h-4 text-amber-500" />
                            Rating pending for your completed visit (required before next booking)
                          </span>
                          <button
                            onClick={() => setPendingRatingPrompt({ appointment: apt, nextDoctor: null })}
                            className="px-3 py-1 rounded-lg bg-amber-500 hover:bg-amber-600 text-white font-bold text-[11px] transition"
                          >
                            Rate Hospital Now
                          </button>
                        </div>
                      )
                    )}
                  </div>

                  {/* Right Actions: Payment, Save Pass Card & Cancel */}
                  <div className="flex flex-col sm:flex-row lg:flex-col items-start sm:items-end justify-between gap-3 lg:border-l lg:border-slate-200 lg:pl-6 min-w-[230px]">
                    <div className="sm:text-right w-full">
                      <span className="text-[10px] text-slate-500 uppercase tracking-wider block font-semibold">
                        Payment Mode
                      </span>
                      <span className="text-sm font-bold text-slate-900">
                        {apt.paymentMode === 'online' ? 'Online Paid' : 'Pay at Hospital Counter'}
                      </span>
                      <p className="text-xs text-emerald-700 font-bold">
                        ₹{apt.feeAmount}
                      </p>
                    </div>

                    <div className="flex items-center gap-2 w-full justify-start sm:justify-end flex-wrap">
                      {(apt.status === 'confirmed' || apt.status === 'completed' || apt.status === 'pending_ai_confirmation') && (
                        <button
                          onClick={() => setActiveReceiptAppointment(apt)}
                          className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition shadow-xs ${
                            apt.status === 'confirmed' || apt.status === 'completed'
                              ? 'bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white shadow-emerald-600/20'
                              : 'bg-slate-100 hover:bg-slate-200 border border-slate-300 text-slate-800'
                          }`}
                          title="Open short Hospital Pass Card & Receipt to save or print"
                        >
                          <Receipt className="w-3.5 h-3.5" />
                          <span>Save / Show Pass</span>
                        </button>
                      )}

                      {(apt.status === 'confirmed' || apt.status === 'pending_ai_confirmation') && (
                        <button
                          onClick={() => cancelAppointment(apt.appointmentId)}
                          className="px-3 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-700 text-xs font-semibold transition"
                        >
                          Cancel
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
