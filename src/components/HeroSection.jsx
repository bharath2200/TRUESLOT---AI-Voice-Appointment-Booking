import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  Search, 
  MapPin, 
  Sparkles, 
  CheckCircle, 
  ShieldCheck, 
  PhoneCall, 
  Stethoscope,
  Pill,
  Baby,
  Bone,
  Flower2,
  HeartPulse
} from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { useBooking } from '../context/BookingContext';
import Particles from './react-bits/Particles';

export default function HeroSection({ onSearch, selectedSpeciality, setSelectedSpeciality }) {
  const { lang, t } = useLanguage();
  const { openAiVoiceBooking } = useBooking();
  const navigate = useNavigate();
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedArea, setSelectedArea] = useState('Vemulawada');

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    if (onSearch) {
      onSearch({ searchTerm, area: selectedArea });
    } else {
      const params = new URLSearchParams();
      if (searchTerm) params.set('search', searchTerm);
      if (selectedArea && selectedArea !== 'Vemulawada') params.set('area', selectedArea);
      if (selectedSpeciality) params.set('speciality', selectedSpeciality);
      navigate(`/doctors?${params.toString()}`);
    }
  };

  const handleSpecialityClick = (item) => {
    if (setSelectedSpeciality) {
      setSelectedSpeciality(item.id === 'all' ? '' : item.id);
    }
    const params = new URLSearchParams();
    if (searchTerm) params.set('search', searchTerm);
    if (selectedArea && selectedArea !== 'Vemulawada') params.set('area', selectedArea);
    if (item.id !== 'all') params.set('speciality', item.id);
    navigate(`/doctors?${params.toString()}`);
  };

  const specialities = [
    { id: 'all', label: 'All Specialities', icon: Stethoscope },
    { id: 'General Medicine', label: 'General Medicine', icon: Pill },
    { id: 'Pediatrics', label: 'Pediatrics', icon: Baby },
    { id: 'Orthopedics', label: 'Orthopedics', icon: Bone },
    { id: 'Gynecology', label: 'Gynecology', icon: Flower2 },
    { id: 'Cardiology', label: 'Cardiology', icon: HeartPulse },
  ];

  return (
    <div className="relative w-full overflow-hidden bg-gradient-to-b from-white/70 via-white/50 to-emerald-50/20 backdrop-blur-xs border-b border-slate-200/80">
      {/* React Bits Particles Canvas Background */}
      <div style={{ width: '100%', height: '100%', position: 'absolute', inset: 0, zIndex: 0 }}>
        <Particles
          particleColors={["#10b981", "#0284c7", "#94a3b8"]}
          particleCount={120}
          particleSpread={10}
          speed={0.1}
          particleBaseSize={80}
          glow={0.3}
          twinkle={0.2}
          moveParticlesOnHover
          hoverEffect="parallax"
          sizeRandomness={1}
          shape="sparkle"
          depthOfField={0}
          connections={false}
          connectionDistance={110}
          particleHoverFactor={1}
          hoverRadius={140}
          drift="none"
          driftSpeed={1}
          alphaParticles={false}
          disableRotation={false}
          cameraDistance={20}
          variation={0}
          opacity={0.3}
          clickBurst
          intro
          lightMode={true}
        />
      </div>

      {/* Main Foreground Content */}
      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-16 pb-20 text-center">
        {/* Service Badge */}
        <div className="inline-flex flex-col sm:flex-row items-center justify-center gap-1.5 sm:gap-2.5 px-4 py-2 sm:py-1.5 rounded-2xl sm:rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold mb-6 shadow-xs max-w-[92%] sm:max-w-none mx-auto text-center">
          <div className="flex items-center justify-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-emerald-600 shrink-0 animate-spin" style={{ animationDuration: '6s' }} />
            <span>Online Slot + AI Call Confirm</span>
          </div>
          <span className="hidden sm:inline-block w-1.5 h-1.5 rounded-full bg-emerald-500 shrink-0"></span>
          <span className="text-slate-600">Direct AI Voice Appointment Booking</span>
        </div>

        {/* Hero Title in strict Poppins font */}
        <h1 className="text-3xl sm:text-5xl lg:text-6xl font-bold tracking-tight text-slate-900 max-w-4xl mx-auto leading-tight">
          {t('hero_title')}
        </h1>

        <p className="mt-4 text-base sm:text-lg text-emerald-700 font-semibold max-w-2xl mx-auto">
          {t('hero_highlight')}
        </p>

        <p className="mt-2 text-xs sm:text-sm text-slate-600 max-w-xl mx-auto leading-relaxed">
          {t('hero_desc')}
        </p>

        {/* Search Bar Container */}
        <form
          onSubmit={handleSearchSubmit}
          className="mt-8 max-w-3xl mx-auto p-2 sm:p-2.5 rounded-2xl bg-white border border-slate-200/90 shadow-xl shadow-slate-200/60 flex flex-col sm:flex-row items-center gap-2"
        >
          {/* Doctor / Speciality Input */}
          <div className="relative flex-1 w-full">
            <Search className="w-4 h-4 absolute left-3.5 top-3.5 text-slate-400" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder={t('search_placeholder')}
              className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 placeholder-slate-400 text-xs focus:outline-none focus:border-emerald-500 focus:bg-white transition"
            />
          </div>

          {/* Area Selector: Default Vemulawada, then Sircilla, then Karimnagar (District) */}
          <div className="relative w-full sm:w-56">
            <MapPin className="w-4 h-4 absolute left-3.5 top-3.5 text-emerald-600" />
            <select
              value={selectedArea}
              onChange={(e) => setSelectedArea(e.target.value)}
              className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-slate-800 text-xs focus:outline-none focus:border-emerald-500 focus:bg-white transition cursor-pointer"
            >
              <option value="Vemulawada">Vemulawada</option>
              <option value="Sircilla">Sircilla</option>
              <option value="Karimnagar">Karimnagar</option>
              <option value="All">{t('all_areas')}</option>
            </select>
          </div>

          {/* Submit Search Button */}
          <button
            type="submit"
            className="w-full sm:w-auto px-6 py-2.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-bold text-xs shadow-md shadow-emerald-600/30 transition-all flex items-center justify-center gap-1.5 flex-shrink-0"
          >
            <Search className="w-3.5 h-3.5" />
            {t('search')}
          </button>
        </form>

        {/* Secondary CTA: Direct AI Voice Appointment Booking */}
        <div className="mt-4 flex items-center justify-center">
          <button
            type="button"
            onClick={openAiVoiceBooking}
            className="px-4 py-2 rounded-xl bg-white hover:bg-emerald-50 text-emerald-800 border border-emerald-300 text-xs font-bold shadow-xs flex items-center gap-2 transition"
          >
            <PhoneCall className="w-3.5 h-3.5 text-emerald-600" />
            <span>Prefer Phone? Book Directly via AI Voice Call</span>
          </button>
        </div>

        {/* Quick Speciality Filter Chips */}
        <div className="mt-8 flex flex-wrap items-center justify-center gap-2 max-w-4xl mx-auto">
          {specialities.map((item) => {
            const Icon = item.icon;
            const isSelected = (selectedSpeciality === item.id || (!selectedSpeciality && item.id === 'all'));
            return (
              <button
                key={item.id}
                onClick={() => handleSpecialityClick(item)}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 border transition ${
                  isSelected
                    ? 'bg-emerald-600 text-white border-emerald-500 shadow-md shadow-emerald-600/20 font-bold'
                    : 'bg-white text-slate-700 border-slate-200 hover:border-emerald-400 hover:text-emerald-700 shadow-xs'
                }`}
              >
                <Icon className={`w-3.5 h-3.5 ${isSelected ? 'text-white' : 'text-slate-500'}`} />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>

        {/* Trust Badges */}
        <div className="mt-12 pt-8 border-t border-slate-200 grid grid-cols-2 sm:grid-cols-4 gap-4 max-w-4xl mx-auto text-left">
          <div className="flex items-center gap-2.5 p-2 rounded-xl bg-white border border-slate-200/80 shadow-xs">
            <div className="w-8 h-8 rounded-lg bg-emerald-50 border border-emerald-200 flex items-center justify-center flex-shrink-0">
              <PhoneCall className="w-4 h-4 text-emerald-600" />
            </div>
            <div>
              <p className="text-xs font-bold text-slate-900">Smart AI Voice</p>
              <p className="text-[11px] text-slate-500">Telugu & English calls</p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 p-2 rounded-xl bg-white border border-slate-200/80 shadow-xs">
            <div className="w-8 h-8 rounded-lg bg-teal-50 border border-teal-200 flex items-center justify-center flex-shrink-0">
              <ShieldCheck className="w-4 h-4 text-teal-600" />
            </div>
            <div>
              <p className="text-xs font-bold text-slate-900">15-Min Guaranteed Hold</p>
              <p className="text-[11px] text-slate-500">No double bookings</p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 p-2 rounded-xl bg-white border border-slate-200/80 shadow-xs">
            <div className="w-8 h-8 rounded-lg bg-sky-50 border border-sky-200 flex items-center justify-center flex-shrink-0">
              <CheckCircle className="w-4 h-4 text-sky-600" />
            </div>
            <div>
              <p className="text-xs font-bold text-slate-900">Verified Doctors</p>
              <p className="text-[11px] text-slate-500">Local clinic check-ins</p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 p-2 rounded-xl bg-white border border-slate-200/80 shadow-xs">
            <div className="w-8 h-8 rounded-lg bg-amber-50 border border-amber-200 flex items-center justify-center flex-shrink-0">
              <Stethoscope className="w-4 h-4 text-amber-600" />
            </div>
            <div>
              <p className="text-xs font-bold text-slate-900">Zero Extra Fees</p>
              <p className="text-[11px] text-slate-500">Pay directly at clinic</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
