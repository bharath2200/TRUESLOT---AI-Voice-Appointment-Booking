import React, { useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useNavigate, useLocation } from 'react-router-dom';
import { recordPageView } from './services/telemetryService';
import { LanguageProvider } from './context/LanguageContext';
import { AuthProvider, useAuth } from './context/AuthContext';
import { BookingProvider, useBooking } from './context/BookingContext';
import Header from './components/Header';
import Footer from './components/Footer';
import PatientHome from './components/PatientHome';
import DoctorsPage from './components/DoctorsPage';
import HospitalsDirectory from './components/HospitalsDirectory';
import MyAppointments from './components/MyAppointments';
import DoctorDashboard from './components/DoctorDashboard';
import HospitalDashboard from './components/HospitalDashboard';
import AdminPanel from './components/AdminPanel';
import AdminLogin from './components/AdminLogin';
import BookingModal from './components/BookingModal';
import AiCallSimulatorModal from './components/AiCallSimulatorModal';
import AiVoiceBookingModal from './components/AiVoiceBookingModal';
import PatientAuthModal, { PatientAuthCard } from './components/PatientAuthModal';
import AppointmentReceiptModal from './components/AppointmentReceiptModal';
import HospitalRatingModal from './components/HospitalRatingModal';
import backgroundImage from './assets/Background.jpg';

// Route layout for public and provider portal views
function AppLayout({ children }) {
  const { activeReceiptAppointment, setActiveReceiptAppointment } = useBooking();

  return (
    <div className="min-h-screen flex flex-col text-slate-900 font-sans antialiased selection:bg-emerald-500 selection:text-white relative">
      {/* Global Fixed Background Image */}
      <div
        aria-hidden="true"
        className="fixed inset-0 -z-50 pointer-events-none bg-cover bg-center bg-no-repeat"
        style={{ backgroundImage: `url(${backgroundImage})` }}
      />

      {/* Top Header Navigation */}
      <Header />

      {/* Page Content */}
      <div className="flex-1">
        {children}
      </div>

      {/* Global Patient Login / Registration Modal */}
      <PatientAuthModal />

      {/* Global Booking Modal */}
      <BookingModal />

      {/* TRUESLOT AI Phone Simulation Call Modal */}
      <AiCallSimulatorModal />

      {/* TRUESLOT AI Voice Appointment Booking Modal (Way 2: Book via AI Call) */}
      <AiVoiceBookingModal />

      {/* Saveable Hospital Pass & Short Receipt Modal */}
      <AppointmentReceiptModal
        appointment={activeReceiptAppointment}
        onClose={() => setActiveReceiptAppointment(null)}
      />

      {/* Forced Previous Hospital Rating Modal */}
      <HospitalRatingModal />

      {/* Footer */}
      <Footer />
    </div>
  );
}

// Standalone Patient Login Route
function PatientLoginPage() {
  const navigate = useNavigate();
  const { isPatientAuthenticated } = useAuth();

  if (isPatientAuthenticated) {
    return <Navigate to="/my-appointments" replace />;
  }

  return (
    <div className="min-h-[80vh] flex items-center justify-center px-4 py-12">
      <PatientAuthCard
        initialMode="login"
        onSuccess={() => navigate('/my-appointments')}
      />
    </div>
  );
}

// Protected Admin Route Handler
function AdminRoute() {
  const { isAdminAuthenticated } = useAuth();

  if (!isAdminAuthenticated) {
    return <AdminLogin />;
  }

  return (
    <div className="min-h-screen text-slate-900 font-sans relative">
      <div
        aria-hidden="true"
        className="fixed inset-0 -z-50 pointer-events-none bg-cover bg-center bg-no-repeat"
        style={{ backgroundImage: `url(${backgroundImage})` }}
      />
      <AdminPanel />
    </div>
  );
}

function MainRoutes() {
  return (
    <Routes>
      {/* Public Patient Facing Routes */}
      <Route
        path="/"
        element={
          <AppLayout>
            <PatientHome />
          </AppLayout>
        }
      />
      <Route
        path="/doctors"
        element={
          <AppLayout>
            <DoctorsPage />
          </AppLayout>
        }
      />
      <Route
        path="/hospitals"
        element={
          <AppLayout>
            <HospitalsDirectory />
          </AppLayout>
        }
      />
      {/* Redirect /clinics to /hospitals */}
      <Route path="/clinics" element={<Navigate to="/hospitals" replace />} />

      <Route
        path="/my-appointments"
        element={
          <AppLayout>
            <MyAppointments />
          </AppLayout>
        }
      />

      <Route
        path="/login"
        element={
          <AppLayout>
            <PatientLoginPage />
          </AppLayout>
        }
      />

      {/* Doctor & Hospital Staff Portals */}
      <Route
        path="/doctor"
        element={
          <AppLayout>
            <DoctorDashboard />
          </AppLayout>
        }
      />
      <Route
        path="/hospital"
        element={
          <AppLayout>
            <HospitalDashboard />
          </AppLayout>
        }
      />
      {/* Redirect /clinic to /hospital */}
      <Route path="/clinic" element={<Navigate to="/hospital" replace />} />

      {/* Private Admin Route (website url/admin) */}
      <Route path="/admin" element={<AdminRoute />} />
      <Route path="/admin/login" element={<AdminLogin />} />

      {/* Fallback */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

function RouteTracker() {
  const location = useLocation();
  useEffect(() => {
    recordPageView(location.pathname);
  }, [location.pathname]);
  return null;
}

export default function App() {
  return (
    <BrowserRouter>
      <RouteTracker />
      <LanguageProvider>
        <AuthProvider>
          <BookingProvider>
            <MainRoutes />
          </BookingProvider>
        </AuthProvider>
      </LanguageProvider>
    </BrowserRouter>
  );
}
