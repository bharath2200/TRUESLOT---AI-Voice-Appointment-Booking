import React from 'react';
import { ShieldCheck, Heart, Phone, MapPin, Globe } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import trueslotLogo from '../assets/TRUESLOT.png';

export default function Footer({ setCurrentView }) {
  const { lang, toggleLanguage } = useLanguage();

  return (
    <footer className="bg-white/90 backdrop-blur-md border-t border-slate-200/90 text-slate-600 text-xs font-sans">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          {/* Brand */}
          <div className="space-y-3">
            <div className="flex items-center gap-2.5">
              <img
                src={trueslotLogo}
                alt="TRUESLOT Logo"
                className="w-9 h-9 object-contain rounded-xl drop-shadow"
              />
              <span className="text-base font-bold text-slate-900 tracking-tight">TRUESLOT</span>
            </div>
            <p className="text-xs text-slate-500 leading-relaxed">
              Fast, dependable doctor appointment booking with guaranteed 15-minute slot reservation and smart AI phone confirmation.
            </p>
            <div className="flex items-center gap-2 text-emerald-700 text-[11px] font-semibold">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Verified Doctors • Guaranteed Slot Hold</span>
            </div>
          </div>

          {/* Specialities Quick links */}
          <div>
            <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider mb-3">Popular Specialities</h4>
            <ul className="space-y-2 text-slate-500">
              <li>General Medicine & Diabetology</li>
              <li>Pediatrics & Child Care</li>
              <li>Orthopedics & Joint Surgery</li>
              <li>Gynecology & Antenatal Care</li>
              <li>Cardiology Consultations</li>
            </ul>
          </div>

          {/* Service Features */}
          <div>
            <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider mb-3">Service Features</h4>
            <ul className="space-y-2 text-slate-500">
              <li>Instant 30-Second Online Booking</li>
              <li>Automated Bilingual AI Confirmation</li>
              <li>15-Minute Guaranteed Slot Hold</li>
              <li>Zero Platform Surcharge Fees</li>
              <li>Direct In-Hospital Consultation Check-in</li>
            </ul>
          </div>

          {/* Emergency & Support */}
          <div>
            <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider mb-3">Helpline & Support</h4>
            <div className="space-y-2 text-xs">
              <a href="tel:+917330750100" className="flex items-center gap-2 text-slate-700 hover:text-emerald-700 transition">
                <Phone className="w-3.5 h-3.5 text-emerald-600 flex-shrink-0" />
                <span>+91 7330750100</span>
              </a>
              <p className="flex items-start gap-2 text-slate-500">
                <MapPin className="w-3.5 h-3.5 text-slate-400 flex-shrink-0 mt-0.5" />
                <span>Vemulawada,Telangana - 505302</span>
              </p>
              <div className="pt-2">
                <button
                  onClick={toggleLanguage}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-50 border border-slate-200 text-slate-700 hover:text-slate-900 hover:bg-slate-100 text-[11px] font-medium transition"
                >
                  <Globe className="w-3 h-3 text-emerald-600" />
                  <span>Language: {lang === 'en' ? 'తెలుగులోకి మార్చండి' : 'Switch to English'}</span>
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="mt-12 pt-8 border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-3 text-center sm:text-left text-[11px] text-slate-500">
          <p>© 2026 TRUESLOT Healthcare Platforms Ltd. All rights reserved.</p>
          <p className="inline-block leading-relaxed">
            Built with <Heart className="w-3 h-3 text-rose-500 fill-current inline-block align-middle mx-0.5" /> for accessible healthcare &amp; verified hospital appointments.
          </p>
        </div>
      </div>
    </footer>
  );
}
