import React, { useState, useMemo } from 'react';
import { Globe, Stethoscope, Building2, Calendar, Menu, X, User, LogIn, LogOut } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { useAuth, normalizePhoneDigits } from '../context/AuthContext';
import { useBooking } from '../context/BookingContext';
import { useLocation, Link } from 'react-router-dom';
import trueslotLogo from '../assets/TRUESLOT.png';

export default function Header() {
  const { lang, toggleLanguage, t } = useLanguage();
  const {
    switchRole,
    ROLES,
    authenticatedPatient,
    isPatientAuthenticated,
    openPatientAuthModal,
    logoutPatient,
  } = useAuth();
  const { appointments } = useBooking();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const location = useLocation();

  const pendingHoldsCount = useMemo(() => {
    if (!authenticatedPatient) return 0;
    const myPhone = normalizePhoneDigits(authenticatedPatient.phone);
    const myId = authenticatedPatient.patientId;
    return appointments.filter((a) => {
      if (a.status !== 'pending_ai_confirmation') return false;
      if (myId && (a.userId === myId || a.patientId === myId)) return true;
      if (myPhone && (normalizePhoneDigits(a.bookedByPhone) === myPhone || normalizePhoneDigits(a.patientPhone) === myPhone)) {
        return true;
      }
      return false;
    }).length;
  }, [appointments, authenticatedPatient]);

  const isActive = (path) => location.pathname === path;

  return (
    <header className="sticky top-0 z-40 bg-white/90 backdrop-blur-xl border-b border-slate-200/90 text-slate-800 font-sans shadow-xs">
      <div className="max-w-[1380px] mx-auto px-3 sm:px-5 lg:px-6">
        <div className="flex items-center justify-between gap-2 h-16 sm:h-20">
          {/* Logo & Local Hub Branding */}
          <div className="flex items-center shrink-0">
            <Link
              to="/"
              className="flex items-center gap-2.5 text-left group whitespace-nowrap"
            >
              <img
                src={trueslotLogo}
                alt="TRUESLOT Logo"
                className="w-10 h-10 object-contain rounded-xl drop-shadow-md group-hover:scale-105 transition duration-300 border border-slate-200 shrink-0"
              />
              <div>
                <span className="text-lg sm:text-xl font-bold tracking-tight text-slate-900 block leading-tight">
                  TRUESLOT
                </span>
                <span className="text-[10px] sm:text-[11px] text-slate-500 block whitespace-nowrap">
                  Instant Doctor Appointments
                </span>
              </div>
            </Link>
          </div>

          {/* Desktop Navigation Links */}
          <nav className="hidden lg:flex items-center gap-1 shrink-0">
            <Link
              to="/"
              className={`px-2.5 xl:px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition ${
                isActive('/')
                  ? 'bg-emerald-50 text-emerald-700 border border-emerald-200 font-bold'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
              }`}
            >
              {t('home')}
            </Link>

            <Link
              to="/doctors"
              className={`px-2.5 xl:px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition ${
                isActive('/doctors')
                  ? 'bg-emerald-50 text-emerald-700 border border-emerald-200 font-bold'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
              }`}
            >
              {t('find_doctors')}
            </Link>

            <Link
              to="/hospitals"
              className={`px-2.5 xl:px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition ${
                isActive('/hospitals')
                  ? 'bg-emerald-50 text-emerald-700 border border-emerald-200 font-bold'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
              }`}
            >
              {t('find_hospitals') || 'Find Hospitals'}
            </Link>

            <Link
              to="/my-appointments"
              className={`relative px-2.5 xl:px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap inline-flex items-center gap-1.5 transition ${
                isActive('/my-appointments')
                  ? 'bg-emerald-50 text-emerald-700 border border-emerald-200 font-bold'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
              }`}
            >
              <Calendar className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
              <span>{t('my_appointments')}</span>
              {pendingHoldsCount > 0 && (
                <span className="px-1.5 py-0.5 rounded-full bg-amber-500 text-white font-bold text-[10px] animate-pulse">
                  {pendingHoldsCount} Hold
                </span>
              )}
            </Link>
          </nav>

          {/* Right Action Tools: Patient Account, Language & Provider Role Portal */}
          <div className="flex items-center gap-2 shrink-0">
            {/* Patient Login / Account Pill */}
            {isPatientAuthenticated ? (
              <div className="hidden sm:flex items-center gap-1.5 pl-2.5 pr-1 py-1 rounded-2xl bg-emerald-50 border border-emerald-200 whitespace-nowrap shrink-0">
                <Link
                  to="/my-appointments"
                  className="flex items-center gap-1.5 text-xs font-bold text-emerald-800 hover:text-emerald-950 whitespace-nowrap"
                  title="View My Bookings & Hospital Passes"
                >
                  <User className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                  <span className="max-w-[96px] truncate">{authenticatedPatient.name}</span>
                </Link>
                <button
                  type="button"
                  onClick={logoutPatient}
                  className="p-1.5 rounded-xl bg-white hover:bg-rose-50 text-slate-500 hover:text-rose-600 border border-emerald-200/80 transition shrink-0"
                  title="Sign Out"
                >
                  <LogOut className="w-3.5 h-3.5" />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => openPatientAuthModal({ mode: 'login' })}
                className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-xs whitespace-nowrap shrink-0 transition"
              >
                <LogIn className="w-3.5 h-3.5 shrink-0" />
                <span>Patient Login</span>
              </button>
            )}

            {/* Telugu / English Language Button */}
            <button
              onClick={toggleLanguage}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-slate-100 border border-slate-200/90 hover:border-emerald-500/60 text-xs font-semibold text-slate-700 transition shadow-xs whitespace-nowrap shrink-0"
              title="Change Language"
            >
              <Globe className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
              <span>{lang === 'en' ? 'తెలుగు' : 'English'}</span>
            </button>

            {/* Provider Portals (Patient / Doctor / Hospital) */}
            <div className="hidden sm:flex items-center p-1 rounded-2xl bg-slate-100 border border-slate-200 shrink-0">
              <Link
                to="/"
                onClick={() => switchRole(ROLES.PATIENT)}
                className={`px-2.5 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition ${
                  !isActive('/doctor') && !isActive('/hospital')
                    ? 'bg-white text-emerald-700 font-bold shadow-xs border border-slate-200/80'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Patient
              </Link>

              <Link
                to="/doctor"
                onClick={() => switchRole(ROLES.DOCTOR)}
                className={`px-2.5 py-1.5 rounded-xl text-xs font-semibold inline-flex items-center gap-1 whitespace-nowrap transition ${
                  isActive('/doctor')
                    ? 'bg-white text-emerald-700 font-bold shadow-xs border border-slate-200/80'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Stethoscope className="w-3.5 h-3.5 shrink-0" />
                <span>Doctor Portal</span>
              </Link>

              <Link
                to="/hospital"
                onClick={() => switchRole(ROLES.HOSPITAL_ADMIN)}
                className={`px-2.5 py-1.5 rounded-xl text-xs font-semibold inline-flex items-center gap-1 whitespace-nowrap transition ${
                  isActive('/hospital')
                    ? 'bg-white text-emerald-700 font-bold shadow-xs border border-slate-200/80'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Building2 className="w-3.5 h-3.5 shrink-0" />
                <span>Hospital Staff</span>
              </Link>
            </div>

            {/* Mobile menu toggle */}
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="lg:hidden p-2 rounded-xl bg-slate-100 text-slate-700 border border-slate-200 hover:bg-slate-200 shrink-0"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile dropdown menu */}
        {mobileMenuOpen && (
          <div className="lg:hidden py-4 border-t border-slate-200 space-y-3 bg-white">
            <div className="flex flex-col gap-1">
              <Link
                to="/"
                onClick={() => setMobileMenuOpen(false)}
                className="text-left px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 rounded-lg"
              >
                {t('home')}
              </Link>
              <Link
                to="/doctors"
                onClick={() => setMobileMenuOpen(false)}
                className="text-left px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 rounded-lg"
              >
                {t('find_doctors')}
              </Link>
              <Link
                to="/hospitals"
                onClick={() => setMobileMenuOpen(false)}
                className="text-left px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 rounded-lg"
              >
                {t('find_hospitals') || 'Find Hospitals'}
              </Link>
              <Link
                to="/my-appointments"
                onClick={() => setMobileMenuOpen(false)}
                className="text-left px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 rounded-lg flex items-center justify-between"
              >
                <span>{t('my_appointments')}</span>
                {pendingHoldsCount > 0 && (
                  <span className="px-2 py-0.5 rounded-full bg-amber-500 text-white font-bold text-[10px]">
                    {pendingHoldsCount} Hold
                  </span>
                )}
              </Link>
            </div>

            <div className="pt-2 border-t border-slate-200">
              <p className="text-[11px] font-semibold text-slate-500 uppercase px-3 mb-2">Patient Account</p>
              {isPatientAuthenticated ? (
                <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-emerald-50 border border-emerald-200 mx-1">
                  <Link
                    to="/my-appointments"
                    onClick={() => setMobileMenuOpen(false)}
                    className="flex items-center gap-2 text-xs font-bold text-emerald-800"
                  >
                    <User className="w-4 h-4 text-emerald-600" />
                    <span>{authenticatedPatient.name}</span>
                  </Link>
                  <button
                    type="button"
                    onClick={() => {
                      logoutPatient();
                      setMobileMenuOpen(false);
                    }}
                    className="px-2.5 py-1 rounded-lg bg-white border border-rose-200 text-rose-700 text-[11px] font-semibold"
                  >
                    Sign Out
                  </button>
                </div>
              ) : (
                <div className="px-1">
                  <button
                    type="button"
                    onClick={() => {
                      setMobileMenuOpen(false);
                      openPatientAuthModal({ mode: 'login' });
                    }}
                    className="w-full py-2 px-3 rounded-xl bg-emerald-600 text-white text-xs font-bold flex items-center justify-center gap-1.5"
                  >
                    <LogIn className="w-3.5 h-3.5" />
                    <span>Patient Login / Register</span>
                  </button>
                </div>
              )}
            </div>

            <div className="pt-2 border-t border-slate-200">
              <p className="text-[11px] font-semibold text-slate-500 uppercase px-3 mb-2">Provider Portals</p>
              <div className="grid grid-cols-3 gap-2 px-1">
                <Link
                  to="/"
                  onClick={() => {
                    switchRole(ROLES.PATIENT);
                    setMobileMenuOpen(false);
                  }}
                  className={`px-2 py-2 rounded-xl text-[11px] font-semibold text-center ${
                    !isActive('/doctor') && !isActive('/hospital') ? 'bg-emerald-600 text-white' : 'bg-slate-100 text-slate-700'
                  }`}
                >
                  Patient
                </Link>
                <Link
                  to="/doctor"
                  onClick={() => {
                    switchRole(ROLES.DOCTOR);
                    setMobileMenuOpen(false);
                  }}
                  className={`px-2 py-2 rounded-xl text-[11px] font-semibold text-center ${
                    isActive('/doctor') ? 'bg-emerald-600 text-white' : 'bg-slate-100 text-slate-700'
                  }`}
                >
                  Doctor Portal
                </Link>
                <Link
                  to="/hospital"
                  onClick={() => {
                    switchRole(ROLES.HOSPITAL_ADMIN);
                    setMobileMenuOpen(false);
                  }}
                  className={`px-2 py-2 rounded-xl text-[11px] font-semibold text-center ${
                    isActive('/hospital') ? 'bg-emerald-600 text-white' : 'bg-slate-100 text-slate-700'
                  }`}
                >
                  Hospital Staff
                </Link>
              </div>
            </div>
          </div>
        )}
      </div>
    </header>
  );
}
