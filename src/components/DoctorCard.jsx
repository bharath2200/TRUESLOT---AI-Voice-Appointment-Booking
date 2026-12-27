import React from 'react';
import { ShieldCheck, Star, MapPin, Clock, ArrowRight, Languages, Building2 } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { useBooking } from '../context/BookingContext';

export default function DoctorCard({ doctor, onSelectDoctor }) {
  const { lang, t } = useLanguage();
  const { openDoctorBooking } = useBooking();

  const handleBook = () => {
    if (onSelectDoctor) {
      onSelectDoctor(doctor);
    } else {
      openDoctorBooking(doctor);
    }
  };

  const hospitalName = doctor.hospitalName || doctor.clinicName;
  const hospitalAddress = doctor.hospitalAddress || doctor.clinicAddress;

  return (
    <div className="rounded-3xl bg-white border border-slate-200/90 hover:border-emerald-500/60 transition-all duration-300 p-5 flex flex-col justify-between group shadow-sm hover:shadow-xl hover:shadow-emerald-500/10">
      <div>
        {/* Top Header: Avatar, Name, Rating & Verified Pill */}
        <div className="flex items-start gap-4">
          <div className="relative">
            <img
              src={doctor.avatar}
              alt={doctor.name}
              className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl object-cover border-2 border-slate-100 group-hover:border-emerald-400 transition shadow-xs"
            />
            <span className="absolute -bottom-1.5 -right-1.5 p-1 rounded-full bg-emerald-500 text-white shadow-md">
              <ShieldCheck className="w-3.5 h-3.5" />
            </span>
          </div>

          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="text-base font-bold text-slate-900 group-hover:text-emerald-700 transition truncate">
                {lang === 'te' && doctor.nameTelugu ? doctor.nameTelugu : doctor.name}
              </h3>
            </div>

            <p className="text-xs font-semibold text-emerald-700 mt-0.5">
              {lang === 'te' && doctor.specialityTelugu ? doctor.specialityTelugu : doctor.speciality}
            </p>

            <p className="text-[11px] text-slate-500 truncate mt-0.5 font-medium">
              {doctor.qualifications}
            </p>

            <div className="flex items-center gap-2.5 mt-2 text-xs text-slate-600 flex-wrap">
              <span className="flex items-center gap-1 text-amber-500 font-semibold">
                <Star className="w-3.5 h-3.5 fill-current" />
                {doctor.rating}
                <span className="text-slate-400 text-[10px]">({doctor.reviewsCount})</span>
              </span>

              <span className="text-slate-500">
                {doctor.experienceYears} {t('years')} {t('experience')}
              </span>

              <span className="px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-bold">
                10-Min Slots
              </span>
            </div>
          </div>
        </div>

        {/* Hospital & Location Details */}
        <div className="mt-4 pt-3 border-t border-slate-100 space-y-2 text-xs">
          <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-100">
            <div className="flex items-start gap-2 text-slate-700">
              <Building2 className="w-4 h-4 text-emerald-600 flex-shrink-0 mt-0.5" />
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-1 flex-wrap">
                  <p className="font-bold text-slate-900 text-xs truncate">{hospitalName}</p>
                  {doctor.roomNo && (
                    <span className="px-1.5 py-0.5 rounded bg-emerald-100/70 text-emerald-800 text-[10px] font-bold border border-emerald-200">
                      {doctor.roomNo}
                    </span>
                  )}
                </div>
                <p className="text-[11px] text-slate-500 truncate flex items-center gap-1 mt-0.5">
                  <MapPin className="w-3 h-3 text-slate-400 flex-shrink-0" />
                  <span className="truncate">{hospitalAddress}</span>
                </p>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 text-slate-500 text-[11px] px-1">
            <Clock className="w-3.5 h-3.5 text-slate-400 flex-shrink-0" />
            <span className="truncate">{doctor.timing}</span>
          </div>

          {doctor.languages && doctor.languages.length > 0 && (
            <div className="flex items-center gap-2 text-slate-500 text-[11px]">
              <Languages className="w-3.5 h-3.5 text-slate-400 flex-shrink-0" />
              <span>Languages: {doctor.languages.join(', ')}</span>
            </div>
          )}
        </div>
      </div>

      {/* Footer: Fee & Booking Button */}
      <div className="mt-5 pt-3.5 border-t border-slate-100 flex items-center justify-between gap-3">
        <div>
          <span className="text-[10px] uppercase tracking-wider text-slate-400 block font-semibold">
            {t('consultation_fee')}
          </span>
          <span className="text-lg font-bold text-slate-900">
            ₹{doctor.consultationFee}
          </span>
        </div>

        <button
          onClick={handleBook}
          className="py-2.5 px-4 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-bold text-xs shadow-md shadow-emerald-600/25 transition-all flex items-center gap-1.5 group-hover:scale-105"
        >
          <span>{t('book_slot')}</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}
