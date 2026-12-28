import React from 'react';
import { useNavigate } from 'react-router-dom';
import HeroSection from './HeroSection';
import { useBooking } from '../context/BookingContext';
import { useLanguage } from '../context/LanguageContext';
import { 
  PhoneCall, 
  ShieldCheck, 
  Clock, 
  CheckCircle2, 
  Building2, 
  ArrowRight, 
  Stethoscope, 
  Calendar, 
  Sparkles, 
  MapPin, 
  Star,
  Users,
  Pill,
  Baby,
  Bone,
  Flower2,
  HeartPulse
} from 'lucide-react';

export default function PatientHome() {
  const { t, lang } = useLanguage();
  const navigate = useNavigate();

  const specialities = [
    {
      id: 'General Medicine',
      title: 'General Medicine',
      desc: 'Diabetes, fever, viral infection & hypertension consultations',
      icon: Pill,
      count: '2 Doctors',
      iconBg: 'bg-blue-50 text-blue-600 border-blue-200/80 group-hover:bg-blue-600 group-hover:text-white group-hover:border-blue-600',
      badgeBg: 'bg-blue-50 text-blue-700 border-blue-200',
      border: 'hover:border-blue-500/60'
    },
    {
      id: 'Pediatrics',
      title: 'Pediatrics & Child Care',
      desc: 'Infant immunization, developmental milestones & baby wellness',
      icon: Baby,
      count: '1 Specialist',
      iconBg: 'bg-amber-50 text-amber-600 border-amber-200/80 group-hover:bg-amber-500 group-hover:text-white group-hover:border-amber-500',
      badgeBg: 'bg-amber-50 text-amber-700 border-amber-200',
      border: 'hover:border-amber-500/60'
    },
    {
      id: 'Orthopedics',
      title: 'Orthopedics & Joint Care',
      desc: 'Joint pain, arthritis, bone fracture recovery & spine health',
      icon: Bone,
      count: '1 Specialist',
      iconBg: 'bg-emerald-50 text-emerald-600 border-emerald-200/80 group-hover:bg-emerald-600 group-hover:text-white group-hover:border-emerald-600',
      badgeBg: 'bg-emerald-50 text-emerald-700 border-emerald-200',
      border: 'hover:border-emerald-500/60'
    },
    {
      id: 'Gynecology',
      title: "Gynecology & Women's Health",
      desc: 'Antenatal care, pregnancy consultations & hormone management',
      icon: Flower2,
      count: '1 Specialist',
      iconBg: 'bg-rose-50 text-rose-600 border-rose-200/80 group-hover:bg-rose-500 group-hover:text-white group-hover:border-rose-500',
      badgeBg: 'bg-rose-50 text-rose-700 border-rose-200',
      border: 'hover:border-rose-500/60'
    },
    {
      id: 'Cardiology',
      title: 'Cardiology & Heart Health',
      desc: 'ECG reviews, blood pressure management & preventive heart checks',
      icon: HeartPulse,
      count: '1 Specialist',
      iconBg: 'bg-red-50 text-red-600 border-red-200/80 group-hover:bg-red-600 group-hover:text-white group-hover:border-red-600',
      badgeBg: 'bg-red-50 text-red-700 border-red-200',
      border: 'hover:border-red-500/60'
    },
  ];

  const { hospitals = [], openAiVoiceBooking } = useBooking();
  const featuredHospitals = (hospitals || []).slice(0, 3);

  return (
    <div className="min-h-screen bg-transparent text-slate-900 font-sans">
      {/* 1. Full Hero Section with Particles Background */}
      <HeroSection />

      {/* 2. Platform Value & Stats Banner */}
      <section className="border-b border-slate-200/80 bg-white/70 backdrop-blur-md py-8 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto grid grid-cols-2 lg:grid-cols-4 gap-6 text-center">
          <div className="p-4 rounded-2xl bg-white/80 border border-slate-200/80 shadow-xs backdrop-blur-xs">
            <p className="text-2xl sm:text-3xl font-extrabold text-emerald-700">100%</p>
            <p className="text-xs font-bold text-slate-900 mt-1">Verified Doctors & Hospitals</p>
            <p className="text-[11px] text-slate-500 mt-0.5">Vemulawada, Sircilla & Karimnagar</p>
          </div>
          <div className="p-4 rounded-2xl bg-white/80 border border-slate-200/80 shadow-xs backdrop-blur-xs">
            <p className="text-2xl sm:text-3xl font-extrabold text-teal-700">15-Min</p>
            <p className="text-xs font-bold text-slate-900 mt-1">Guaranteed Slot Lock</p>
            <p className="text-[11px] text-slate-500 mt-0.5">Atomic hold prevents double booking</p>
          </div>
          <div className="p-4 rounded-2xl bg-white/80 border border-slate-200/80 shadow-xs backdrop-blur-xs">
            <p className="text-2xl sm:text-3xl font-extrabold text-sky-700">94.8%</p>
            <p className="text-xs font-bold text-slate-900 mt-1">AI Confirmation Rate</p>
            <p className="text-[11px] text-slate-500 mt-0.5">Bilingual Telugu & English calls</p>
          </div>
          <div className="p-4 rounded-2xl bg-white/80 border border-slate-200/80 shadow-xs backdrop-blur-xs">
            <p className="text-2xl sm:text-3xl font-extrabold text-amber-700">₹0</p>
            <p className="text-xs font-bold text-slate-900 mt-1">Platform Booking Fee</p>
            <p className="text-[11px] text-slate-500 mt-0.5">Pay standard consultation at hospital</p>
          </div>
        </div>
      </section>

      {/* 3. Featured Partner Healthcare Centers */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-12 pb-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <span className="text-xs font-bold text-teal-700 uppercase tracking-wider">
              Network Hospitals
            </span>
            <h3 className="text-2xl sm:text-3xl font-bold text-slate-900 mt-1">
              Featured Partner Hospitals
            </h3>
            <p className="text-xs sm:text-sm text-slate-600 mt-1">
              Modern hospitals equipped with diagnostic labs, pharmacies, and verified specialist chambers.
            </p>
          </div>

          <button
            onClick={() => navigate('/hospitals')}
            className="text-xs font-bold text-teal-700 hover:text-teal-800 flex items-center gap-1.5 transition"
          >
            <span>View All Partner Hospitals</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {featuredHospitals.length === 0 ? (
          <div className="p-10 text-center rounded-3xl bg-white border border-slate-200 text-slate-500 text-xs shadow-xs space-y-2">
            <Building2 className="w-8 h-8 text-slate-300 mx-auto" />
            <p className="font-semibold text-slate-700">No partner hospitals listed yet</p>
            <p className="text-[11px] text-slate-400 max-w-sm mx-auto">Verified community hospitals will be displayed here as they are added.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {featuredHospitals.map((hospital) => (
              <div
                key={hospital.hospitalId || hospital.clinicId}
                onClick={() => navigate('/hospitals')}
                className="rounded-3xl bg-white border border-slate-200 hover:border-teal-500/60 transition-all p-5 flex flex-col justify-between shadow-sm hover:shadow-xl cursor-pointer group"
              >
                <div>
                  <div className="relative w-full aspect-video overflow-hidden mb-4 border border-slate-100">
                    <img
                      src={hospital.image}
                      alt={hospital.name}
                      className="w-full h-full object-cover group-hover:scale-105 transition duration-500"
                    />
                    <div className="absolute top-3 right-3 px-2.5 py-0.5 rounded-full bg-white/95 backdrop-blur-md border border-slate-200 text-amber-500 text-xs font-bold flex items-center gap-1 shadow-xs">
                      <Star className="w-3 h-3 fill-current" />
                      <span>{hospital.rating ?? 5.0}</span>
                      {hospital.totalReviews > 0 && (
                        <span className="text-[10px] font-medium text-slate-500">({hospital.totalReviews})</span>
                      )}
                    </div>
                  </div>

                  <h4 className="text-base font-bold text-slate-900 group-hover:text-teal-700 transition">
                    {hospital.name}
                  </h4>

                  <p className="text-xs text-slate-600 mt-1 flex items-start gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-teal-600 flex-shrink-0 mt-0.5" />
                    <span>{hospital.address}</span>
                  </p>

                  <div className="flex flex-wrap gap-1.5 mt-3">
                    {(hospital.facilities || []).slice(0, 3).map((f, i) => (
                      <span
                        key={i}
                        className="text-[10px] px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 border border-slate-200"
                      >
                        {f}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="mt-5 pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-teal-700 font-bold">
                  <span>View Doctors at Hospital</span>
                  <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition" />
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* 3. Main Action Bar: Quick link to Available Doctors */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="p-8 rounded-3xl bg-gradient-to-r from-emerald-50/90 via-white/90 to-teal-50/90 backdrop-blur-md border border-emerald-200 flex flex-col md:flex-row items-center justify-between gap-6 shadow-md">
          <div className="space-y-1 text-center md:text-left">
            <span className="px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-300 text-[11px] font-bold">
              Instant Online Reservations
            </span>
            <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 mt-2">
              Looking for a Doctor Consultation Today?
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 max-w-xl">
              Browse top verified general physicians, pediatricians, gynecologists, orthopedicians and cardiologists with instant open slot booking.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-center gap-3 flex-shrink-0">
            <button
              onClick={() => navigate('/doctors')}
              className="w-full sm:w-auto px-6 py-3.5 rounded-2xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-bold text-sm shadow-md shadow-emerald-600/30 flex items-center justify-center gap-2 transition-all transform hover:scale-[1.02]"
            >
              <Stethoscope className="w-4 h-4" />
              <span>Book Online (AI Call Confirm)</span>
              <ArrowRight className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={openAiVoiceBooking}
              className="w-full sm:w-auto px-5 py-3.5 rounded-2xl bg-white hover:bg-emerald-50 text-emerald-800 border border-emerald-300 font-bold text-sm shadow-xs flex items-center justify-center gap-2 transition-all"
            >
              <PhoneCall className="w-4 h-4 text-emerald-600" />
              <span>AI Voice Booking</span>
            </button>
          </div>
        </div>
      </section>

      {/* 4. How TRUESLOT Works (Both Ways: Web + AI Confirm & AI Voice Booking) */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <div className="p-8 sm:p-12 rounded-3xl bg-white/85 backdrop-blur-md border border-slate-200/80 shadow-sm relative overflow-hidden">
          <div className="text-center max-w-2xl mx-auto mb-10">
            <span className="text-xs font-bold text-emerald-700 uppercase tracking-wider">
              Two Ways to Book • Zero Queue Stress
            </span>
            <h3 className="text-2xl sm:text-3xl font-bold text-slate-900 mt-1">
              Book Online with AI Confirmation — Or Book Directly via AI Call
            </h3>
            <p className="text-xs sm:text-sm text-slate-600 mt-2">
              Choose the flow that works best for you: pick a slot online and confirm by AI phone call, or speak directly with TRUESLOT AI to book your appointment.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
            <div className="p-6 rounded-2xl bg-emerald-50/70 border border-emerald-200 space-y-2.5">
              <span className="px-2.5 py-0.5 rounded-full bg-emerald-600 text-white text-[10px] font-bold uppercase tracking-wider">
                Way 1 • Online + AI Confirmation Call
              </span>
              <h4 className="text-base font-bold text-slate-900">Book on Website → AI Calls to Confirm</h4>
              <p className="text-xs text-slate-600 leading-relaxed">
                Select your doctor &amp; 10-minute slot online. Your slot locks for 15 minutes while TRUESLOT AI calls your mobile in Telugu to confirm.
              </p>
            </div>

            <div className="p-6 rounded-2xl bg-teal-50/70 border border-teal-200 space-y-2.5">
              <span className="px-2.5 py-0.5 rounded-full bg-teal-600 text-white text-[10px] font-bold uppercase tracking-wider">
                Way 2 • Direct AI Appointment Booking
              </span>
              <h4 className="text-base font-bold text-slate-900">AI Receptionist Books &amp; Confirms Live</h4>
              <p className="text-xs text-slate-600 leading-relaxed">
                TRUESLOT AI asks your hospital, doctor, date, and patient details step-by-step, checks live open slots, and issues your confirmed Hospital Pass immediately.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            <div className="p-6 rounded-2xl bg-white/80 backdrop-blur-xs border border-slate-200/80 space-y-3 shadow-xs">
              <span className="w-9 h-9 rounded-xl bg-emerald-100 text-emerald-800 border border-emerald-300 font-bold text-sm flex items-center justify-center">
                1
              </span>
              <h4 className="text-sm font-bold text-slate-900">Choose Doctor & Slot</h4>
              <p className="text-xs text-slate-600 leading-relaxed">
                Select your specialist and consultation time online across verified local hospitals in 30 seconds.
              </p>
            </div>

            <div className="p-6 rounded-2xl bg-white/80 backdrop-blur-xs border border-slate-200/80 space-y-3 shadow-xs">
              <span className="w-9 h-9 rounded-xl bg-teal-100 text-teal-800 border border-teal-300 font-bold text-sm flex items-center justify-center">
                2
              </span>
              <h4 className="text-sm font-bold text-slate-900">15-Min Guaranteed Hold</h4>
              <p className="text-xs text-slate-600 leading-relaxed">
                The slot is reserved atomically with a countdown timer. No other patient can book it while hold is active.
              </p>
            </div>

            <div className="p-6 rounded-2xl bg-white/80 backdrop-blur-xs border border-slate-200/80 space-y-3 shadow-xs">
              <span className="w-9 h-9 rounded-xl bg-indigo-100 text-indigo-800 border border-indigo-300 font-bold text-sm flex items-center justify-center">
                3
              </span>
              <h4 className="text-sm font-bold text-slate-900">Smart AI Voice Call</h4>
              <p className="text-xs text-slate-600 leading-relaxed">
                TRUESLOT AI calls your mobile number in Telugu or English to confirm patient presence and doctor details.
              </p>
            </div>

            <div className="p-6 rounded-2xl bg-white/80 backdrop-blur-xs border border-slate-200/80 space-y-3 shadow-xs">
              <span className="w-9 h-9 rounded-xl bg-emerald-100 text-emerald-800 border border-emerald-300 font-bold text-sm flex items-center justify-center">
                4
              </span>
              <h4 className="text-sm font-bold text-slate-900">Confirmed In-Hospital Visit</h4>
              <p className="text-xs text-slate-600 leading-relaxed">
                The appointment confirms on the hospital staff dashboard. Visit the counter with your booking reference.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 5. Browse by Medical Speciality */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <span className="text-xs font-bold text-emerald-700 uppercase tracking-wider">
              Comprehensive Medical Services
            </span>
            <h3 className="text-2xl sm:text-3xl font-bold text-slate-900 mt-1">
              Popular Specialities
            </h3>
            <p className="text-xs sm:text-sm text-slate-600 mt-1">
              Select a speciality to view experienced doctors and check available appointment timings.
            </p>
          </div>

          <button
            onClick={() => navigate('/doctors')}
            className="text-xs font-bold text-emerald-700 hover:text-emerald-800 flex items-center gap-1.5 transition"
          >
            <span>View All Doctors</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {specialities.map((item) => {
            const IconComponent = item.icon;
            return (
              <div
                key={item.id}
                onClick={() => navigate(`/doctors?speciality=${encodeURIComponent(item.id)}`)}
                className={`p-6 rounded-3xl bg-white border border-slate-200 ${item.border} transition-all duration-300 cursor-pointer group shadow-sm hover:shadow-xl hover:-translate-y-1 flex flex-col justify-between`}
              >
                <div>
                  <div className="flex items-center justify-between mb-5">
                    <div className={`w-14 h-14 rounded-2xl flex items-center justify-center border shadow-xs transition-all duration-300 group-hover:scale-110 group-hover:shadow-md ${item.iconBg}`}>
                      <IconComponent className="w-7 h-7 transition-colors" strokeWidth={2.2} />
                    </div>
                    <span className={`text-[11px] font-bold px-2.5 py-1 rounded-full border transition ${item.badgeBg}`}>
                      {item.count}
                    </span>
                  </div>
                  <h4 className="text-base font-bold text-slate-900 group-hover:text-emerald-700 transition">
                    {item.title}
                  </h4>
                  <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">
                    {item.desc}
                  </p>
                </div>

                <div className="mt-6 pt-4 border-t border-slate-100 flex items-center justify-between text-xs font-bold text-slate-600 group-hover:text-emerald-700 transition">
                  <span>Consult Specialists</span>
                  <ArrowRight className="w-4 h-4 group-hover:translate-x-1.5 transition-transform" />
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* 7. Bottom Call to Action */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="p-8 sm:p-12 rounded-3xl bg-gradient-to-br from-white/90 via-white/80 to-emerald-50/80 backdrop-blur-md border border-slate-200/80 text-center space-y-6 shadow-md">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-300 text-xs font-bold">
            <Sparkles className="w-3.5 h-3.5 text-emerald-600" />
            Fastest Doctor Queue Access
          </div>

          <h2 className="text-3xl sm:text-4xl font-bold text-slate-900 tracking-tight max-w-2xl mx-auto">
            Book In 30 Seconds. Confirmed By Automated AI Call.
          </h2>

          <p className="text-xs sm:text-sm text-slate-600 max-w-xl mx-auto">
            No endless waiting rooms or phone holds. Choose your doctor slot, lock it with guaranteed 15-minute hold, and walk into the hospital with peace of mind.
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-2">
            <button
              onClick={() => navigate('/doctors')}
              className="w-full sm:w-auto px-8 py-3.5 rounded-2xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-sm shadow-md shadow-emerald-600/30 transition flex items-center justify-center gap-2"
            >
              <Stethoscope className="w-4 h-4" />
              <span>Browse Available Doctors</span>
            </button>

            <button
              onClick={() => navigate('/hospitals')}
              className="w-full sm:w-auto px-8 py-3.5 rounded-2xl bg-white hover:bg-slate-100 text-slate-800 border border-slate-300 font-bold text-sm shadow-xs transition flex items-center justify-center gap-2"
            >
              <Building2 className="w-4 h-4" />
              <span>View All Partner Hospitals</span>
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
