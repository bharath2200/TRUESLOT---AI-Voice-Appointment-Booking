import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { 
  Building2, Users, Calendar, Clock, ShieldCheck, CheckCircle2, Phone, Plus, Stethoscope,
  KeyRound, LogIn, LogOut, AlertCircle, MapPin, UserCheck
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useBooking } from '../context/BookingContext';

export default function HospitalDashboard() {
  const { authenticatedHospital, authenticatedStaff, loginHospital, loginStaff, logoutHospital, logoutStaff } = useAuth();
  const { appointments, checkInPatient, setSelectedDoctorForBooking, doctors, hospitals, hospitalStaff } = useBooking();

  const [loginInput, setLoginInput] = useState('');
  const [loginPin, setLoginPin] = useState('');
  const [loginError, setLoginError] = useState('');

  const activeStaff = authenticatedStaff;
  const activeHospital = authenticatedHospital || (activeStaff ? (hospitals || []).find(h => h.hospitalId === activeStaff.hospitalId || h.name === activeStaff.hospitalName) : null);

  const normalizeDigits = (str) => (str || '').replace(/\D+/g, '');

  const handleLoginSubmit = (e) => {
    e.preventDefault();
    setLoginError('');
    const query = loginInput.trim();
    const pin = loginPin.trim();

    if (!query) {
      setLoginError('Please enter your Registered Mobile or Staff ID.');
      return;
    }
    if (!pin) {
      setLoginError('Please enter your Password / PIN.');
      return;
    }

    const qDigits = normalizeDigits(query);
    const qLower = query.toLowerCase();

    // 1. Check in hospitalStaff (created by Doctors)
    const staffMatch = (hospitalStaff || []).find(s => {
      if (s.staffId?.toLowerCase() === qLower) return true;
      if (s.email?.toLowerCase() === qLower) return true;
      if (s.name?.toLowerCase().includes(qLower)) return true;
      const sDigits = normalizeDigits(s.phone);
      if (sDigits && qDigits) {
        if (sDigits === qDigits) return true;
        if (sDigits.length >= 10 && qDigits.length >= 10 && sDigits.slice(-10) === qDigits.slice(-10)) return true;
      }
      return false;
    });

    if (staffMatch) {
      const savedPin = (staffMatch.password || '1234').trim();
      if (savedPin === pin) {
        const parentHosp = (hospitals || []).find(h => h.hospitalId === staffMatch.hospitalId || h.name === staffMatch.hospitalName) || {
          hospitalId: staffMatch.hospitalId,
          name: staffMatch.hospitalName || 'Hospital Partner',
          address: 'Hospital Campus',
          area: 'Vemulawada',
          district: 'Vemulawada',
          subscriptionPlan: 'AI Receptionist',
        };
        loginStaff(staffMatch);
        loginHospital(parentHosp);
        return;
      } else {
        setLoginError('Incorrect Password / PIN for this staff account.');
        return;
      }
    }

    // 2. Check in hospitals directly
    const hospMatch = (hospitals || []).find(h => {
      if (h.hospitalId?.toLowerCase() === qLower) return true;
      if (h.email?.toLowerCase() === qLower) return true;
      if (h.name?.toLowerCase().includes(qLower)) return true;
      const hDigits = normalizeDigits(h.phone);
      if (hDigits && qDigits) {
        if (hDigits === qDigits) return true;
        if (hDigits.length >= 10 && qDigits.length >= 10 && hDigits.slice(-10) === qDigits.slice(-10)) return true;
      }
      return false;
    });

    if (hospMatch) {
      const savedPin = (hospMatch.pin || hospMatch.password || '1234').trim();
      if (savedPin === pin) {
        loginHospital(hospMatch);
        return;
      } else {
        setLoginError('Incorrect Password / PIN for this hospital.');
        return;
      }
    }

    setLoginError(`No hospital staff or hospital account found matching "${query}". Hospital staff accounts are created by Doctors.`);
  };

  // If hospital staff is not logged in, display the dedicated Hospital Staff Login screen in clean medical white
  if (!activeHospital && !activeStaff) {
    return (
      <div className="min-h-[80vh] flex items-center justify-center px-4 py-16 bg-transparent font-sans">
        <div className="w-full max-w-md p-8 rounded-3xl bg-white border border-slate-200/90 shadow-xl shadow-slate-200/50">
          <div className="flex items-center gap-3.5 mb-6">
            <div className="w-12 h-12 rounded-2xl bg-teal-50 border border-teal-200 flex items-center justify-center text-teal-600">
              <Building2 className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-slate-900">Hospital Staff Portal Login</h2>
              <p className="text-xs text-slate-500">Sign in to manage OPD queue, walk-in 10-minute checkups, and doctor rosters.</p>
            </div>
          </div>

          <form onSubmit={handleLoginSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Registered Mobile, Staff ID or Email
              </label>
              <input
                type="text"
                placeholder="Mobile number, Staff ID or Email"
                value={loginInput}
                onChange={(e) => setLoginInput(e.target.value)}
                className="w-full px-4 py-2.5 rounded-xl bg-slate-50 border border-slate-300 text-slate-900 text-xs focus:outline-none focus:border-teal-500 focus:bg-white font-mono"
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
                className="w-full px-4 py-2.5 rounded-xl bg-slate-50 border border-slate-300 text-slate-900 text-xs focus:outline-none focus:border-teal-500 focus:bg-white font-mono"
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
              className="w-full py-3 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold text-xs shadow-md shadow-teal-600/20 transition flex items-center justify-center gap-2"
            >
              <LogIn className="w-4 h-4" />
              Sign In to Hospital Portal
            </button>
          </form>
        </div>
      </div>
    );
  }

  const hospital = activeHospital || {};
  const hospitalDoctors = (doctors || []).filter(
    d => (hospital.hospitalId && (d.hospitalId === hospital.hospitalId || d.clinicId === hospital.hospitalId)) ||
         (hospital.name && (d.hospitalName === hospital.name || d.clinicName === hospital.name))
  );

  const hospitalAppointments = appointments.filter(
    a => (hospital.hospitalId && (a.hospitalId === hospital.hospitalId || a.clinicId === hospital.hospitalId)) ||
         (hospital.name && (a.hospitalName === hospital.name || a.clinicName === hospital.name))
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 font-sans">
      {/* Hospital Header - Clean Medical White */}
      <div className="p-6 rounded-3xl bg-white border border-slate-200/90 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="flex items-center gap-4">
          <div className="w-16 h-16 rounded-2xl bg-teal-50 border-2 border-teal-200 flex items-center justify-center text-teal-600">
            <Building2 className="w-8 h-8" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-xl font-bold text-slate-900">{hospital.name || 'Hospital Portal'}</h2>
              {activeStaff && (
                <span className="px-2.5 py-0.5 rounded-full bg-teal-50 text-teal-700 border border-teal-200 text-xs font-semibold">
                  {activeStaff.name} ({activeStaff.role || 'Staff'})
                </span>
              )}
              <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-semibold">
                Staff Logged In
              </span>
            </div>
            <p className="text-xs text-slate-600 mt-0.5">
              {hospital.address || 'Hospital Campus'}, {hospital.area || 'Main Area'}, {hospital.district || 'Vemulawada'}
            </p>
            <p className="text-[11px] text-slate-500 mt-1">
              Active Tier: <span className="text-teal-700 font-semibold">{hospital.subscriptionPlan || 'AI Receptionist'} (₹1,999/mo)</span> • Outpero AI Auto-Calling Active
            </p>
          </div>
        </div>

        {/* Quick Actions & Logout */}
        <div className="flex items-center gap-3">
          {hospitalDoctors.length > 0 && (
            <button
              onClick={() => setSelectedDoctorForBooking(hospitalDoctors[0])}
              className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs flex items-center gap-2 shadow-sm transition"
            >
              <Plus className="w-4 h-4" />
              Book Walk-in 10-Min Slot
            </button>
          )}

          <button
            onClick={() => {
              logoutStaff();
              logoutHospital();
            }}
            className="px-3.5 py-2.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-700 transition"
            title="Sign out of Hospital Portal"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Logout / Switch</span>
          </button>
        </div>
      </div>

      {/* Associated Doctors Management */}
      <div className="mt-8">
        <h3 className="text-base font-bold text-slate-900 mb-4 flex items-center gap-2">
          <Stethoscope className="w-4 h-4 text-emerald-600" />
          Hospital Specialists & On-Duty Doctors
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {hospitalDoctors.map(doc => (
            <div key={doc.doctorId} className="p-4 rounded-2xl bg-white border border-slate-200 shadow-sm flex items-center justify-between">
              <div className="flex items-center gap-3">
                <img src={doc.avatar} alt={doc.name} className="w-12 h-12 rounded-xl object-cover border border-slate-200" />
                <div>
                  <h4 className="text-xs font-bold text-slate-900">{doc.name}</h4>
                  <p className="text-[11px] text-emerald-700 font-medium">{doc.speciality} {doc.roomNo ? `• ${doc.roomNo}` : ''}</p>
                  <p className="text-[10px] text-slate-500">₹{doc.consultationFee} • 10-min slots</p>
                </div>
              </div>

              <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-semibold">
                Available
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Hospital Daily Bookings */}
      <div className="mt-10">
        <h3 className="text-base font-bold text-slate-900 mb-4 flex items-center gap-2">
          <Calendar className="w-4 h-4 text-teal-600" />
          {hospital.name} Bookings ({hospitalAppointments.length})
        </h3>

        <div className="rounded-2xl overflow-hidden border border-slate-200 bg-white shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-700">
              <thead className="bg-slate-50 text-slate-600 font-semibold uppercase text-[10px] tracking-wider border-b border-slate-200">
                <tr>
                  <th className="py-3 px-4">Booking Ref</th>
                  <th className="py-3 px-4">Patient Name</th>
                  <th className="py-3 px-4">Specialist</th>
                  <th className="py-3 px-4">Date & 10-Min Slot</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Payment</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {(hospitalAppointments.length > 0 ? hospitalAppointments : appointments).map((apt) => (
                  <tr key={apt.appointmentId} className="hover:bg-slate-50/80">
                    <td className="py-3 px-4 font-mono font-bold text-emerald-700">{apt.bookingReference}</td>
                    <td className="py-3 px-4 font-medium text-slate-900">{apt.patientName}</td>
                    <td className="py-3 px-4 text-slate-700">{apt.doctorName}</td>
                    <td className="py-3 px-4">
                      <span className="font-semibold text-slate-900 block">
                        {apt.calendarDate ? `${apt.slotDate} (${apt.calendarDate})` : apt.slotDate}
                      </span>
                      <span className="text-[11px] font-mono text-emerald-700 font-medium">{apt.slotTime} (10 min)</span>
                    </td>
                    <td className="py-3 px-4">
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                        apt.status === 'confirmed' ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' :
                        apt.status === 'completed' ? 'bg-sky-50 text-sky-700 border border-sky-200' :
                        (apt.status === 'declined' || apt.status === 'cancelled' || apt.status === 'expired') ? 'bg-rose-50 text-rose-700 border border-rose-200' :
                        'bg-amber-50 text-amber-700 border border-amber-200'
                      }`}>
                        {apt.status === 'declined' ? 'Declined' : apt.status === 'cancelled' ? 'Cancelled' : apt.status === 'expired' ? 'Expired' : apt.status}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-slate-600">₹{apt.feeAmount} ({apt.paymentMode === 'online' ? 'Paid' : 'Hospital Counter'})</td>
                    <td className="py-3 px-4 text-right">
                      {apt.status === 'confirmed' && !apt.checkedIn && (
                        <button
                          onClick={() => checkInPatient(apt.appointmentId)}
                          className="px-2.5 py-1 rounded-lg bg-teal-50 text-teal-700 hover:bg-teal-600 hover:text-white border border-teal-200 transition font-medium text-xs"
                        >
                          Check In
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
    </div>
  );
}
