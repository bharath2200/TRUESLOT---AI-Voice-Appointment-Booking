import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Building2, MapPin, Phone, Star, ShieldCheck, Stethoscope, ArrowRight, ExternalLink } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { useBooking } from '../context/BookingContext';

export default function HospitalsDirectory() {
  const { t } = useLanguage();
  const navigate = useNavigate();
  const { openDoctorBooking, doctors, hospitals, clinics } = useBooking();
  const [filterArea, setFilterArea] = useState('All');

  const hospitalList = hospitals || clinics || [];

  const filteredHospitals = filterArea === 'All'
    ? hospitalList
    : hospitalList.filter(h => 
        h.district?.toLowerCase().includes(filterArea.toLowerCase()) || 
        h.address?.toLowerCase().includes(filterArea.toLowerCase()) ||
        h.area?.toLowerCase().includes(filterArea.toLowerCase())
      );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 font-sans min-h-screen">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
        <div>
          <span className="text-xs font-bold text-emerald-700 uppercase tracking-wider">
            Verified Healthcare Centers
          </span>
          <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 mt-1">
            Partner Hospitals
          </h2>
          <p className="text-xs sm:text-sm text-slate-600 mt-1 max-w-xl">
            Partner hospitals equipped with AI calling receptionist and instant 10-minute doctor appointment reservations.
          </p>
        </div>

        {/* Action and Area filter */}
        <div className="flex items-center gap-3 flex-wrap">
          <button
            onClick={() => navigate('/doctors')}
            className="px-4 py-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 text-xs font-bold flex items-center gap-1.5 transition shadow-xs"
          >
            <Stethoscope className="w-3.5 h-3.5 text-emerald-600" />
            <span>View All Doctors ({doctors?.length || 0})</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>

          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold text-slate-600">Location:</span>
            <select
              value={filterArea}
              onChange={(e) => setFilterArea(e.target.value)}
              className="px-3.5 py-2 rounded-xl bg-white border border-slate-300 text-xs text-slate-900 focus:outline-none focus:border-emerald-500 shadow-xs cursor-pointer font-medium"
            >
              <option value="All">All Locations</option>
              <option value="Vemulawada">Vemulawada</option>
              <option value="Sircilla">Sircilla</option>
              <option value="Karimnagar">Karimnagar</option>
            </select>
          </div>
        </div>
      </div>

      {/* Empty State */}
      {filteredHospitals.length === 0 ? (
        <div className="p-16 text-center rounded-3xl bg-white border border-slate-200 shadow-sm max-w-xl mx-auto">
          <Building2 className="w-12 h-12 text-slate-400 mx-auto mb-3" />
          <h3 className="text-base font-bold text-slate-900">No Hospitals Registered Yet</h3>
          <p className="text-xs text-slate-500 mt-1 max-w-md mx-auto">
            Hospitals and healthcare centers will appear here once registered by administrators onboarding doctors.
          </p>
        </div>
      ) : (
        /* Grid of Hospitals */
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredHospitals.map((hospital) => {
            const hospitalId = hospital.hospitalId || hospital.clinicId || hospital.id;
            const associatedDoctors = (doctors || []).filter(
              d => (d.hospitalId === hospitalId || d.clinicId === hospitalId || d.clinicName === hospital.name || d.hospitalName === hospital.name)
            );

            return (
              <div
                key={hospitalId}
                className="rounded-3xl bg-white border border-slate-200 hover:border-emerald-500/60 transition-all p-5 flex flex-col justify-between shadow-sm hover:shadow-xl group"
              >
                <div>
                  {/* Hospital Image banner (16:9, square corners) */}
                  <div className="relative w-full aspect-video overflow-hidden mb-4 border border-slate-100">
                    <img
                      src={hospital.image || 'https://images.unsplash.com/photo-1519494026892-80bbd2d6fd0d?auto=format&fit=crop&w=600&q=80'}
                      alt={hospital.name}
                      className="w-full h-full object-cover group-hover:scale-105 transition duration-500"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-slate-900/60 via-transparent to-transparent" />
                    <span className="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-emerald-600 text-white font-bold text-[10px] flex items-center gap-1 shadow-md">
                      <ShieldCheck className="w-3 h-3" />
                      Verified Hospital
                    </span>
                    <span className="absolute bottom-3 right-3 px-2.5 py-0.5 rounded-full bg-white/95 text-amber-500 font-bold text-xs flex items-center gap-1 shadow-xs border border-slate-200">
                      <Star className="w-3 h-3 fill-current" />
                      <span>{hospital.rating ?? 5.0}</span>
                      {hospital.totalReviews > 0 && (
                        <span className="text-[10px] font-medium text-slate-500">({hospital.totalReviews})</span>
                      )}
                    </span>
                  </div>

                  <h3 className="text-base font-bold text-slate-900">
                    {hospital.name}
                  </h3>

                  <p className="text-xs text-slate-600 flex items-start gap-1.5 mt-1">
                    <MapPin className="w-3.5 h-3.5 text-emerald-600 flex-shrink-0 mt-0.5" />
                    <span>{hospital.address}{hospital.area ? `, ${hospital.area}` : ''}</span>
                  </p>

                  {hospital.phone && (
                    <p className="text-xs text-slate-600 flex items-center gap-1.5 mt-1 font-mono">
                      <Phone className="w-3.5 h-3.5 text-slate-400" />
                      <span>{hospital.phone}</span>
                    </p>
                  )}

                  {/* Facilities Pills */}
                  {hospital.facilities && hospital.facilities.length > 0 && (
                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {hospital.facilities.map((fac, i) => (
                        <span
                          key={i}
                          className="text-[10px] px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 border border-slate-200 font-medium"
                        >
                          {fac}
                        </span>
                      ))}
                    </div>
                  )}

                  {/* Associated Doctors Section */}
                  <div className="mt-4 pt-3 border-t border-slate-100">
                    <div className="flex items-center justify-between gap-1 mb-2">
                      <p className="text-[11px] font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1">
                        <Stethoscope className="w-3.5 h-3.5 text-emerald-600" />
                        Hospital Doctors ({associatedDoctors.length}/5)
                      </p>
                      
                      {associatedDoctors.length > 0 && (
                        <button
                          onClick={() => navigate(`/doctors?hospitalId=${encodeURIComponent(hospitalId)}&hospital=${encodeURIComponent(hospital.name)}`)}
                          className="text-[11px] font-bold text-emerald-700 hover:text-emerald-800 flex items-center gap-0.5 transition"
                        >
                          <span>View in Doctors</span>
                          <ExternalLink className="w-3 h-3" />
                        </button>
                      )}
                    </div>

                    {associatedDoctors.length === 0 ? (
                      <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-center">
                        <p className="text-[11px] font-medium text-slate-600">No doctors onboarded yet</p>
                        <p className="text-[10px] text-slate-400 mt-0.5">Admin can assign up to 5 doctors for this hospital</p>
                      </div>
                    ) : (
                      <div className="space-y-2">
                        {associatedDoctors.map((doc) => (
                          <div
                            key={doc.doctorId}
                            className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between gap-2"
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              <img
                                src={doc.avatar}
                                alt={doc.name}
                                className="w-8 h-8 rounded-full object-cover border border-slate-200"
                              />
                              <div className="min-w-0">
                                <p className="text-xs font-bold text-slate-900 truncate">{doc.name}</p>
                                <p className="text-[10px] text-emerald-700 font-semibold truncate">
                                  {doc.speciality} {doc.roomNo ? `• ${doc.roomNo}` : ''}
                                </p>
                              </div>
                            </div>

                            <button
                              onClick={() => openDoctorBooking(doc)}
                              className="px-2.5 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-600 text-emerald-700 hover:text-white border border-emerald-200 text-[11px] font-bold transition flex-shrink-0"
                            >
                              Book Slot
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500">
                  <span>AI Confirmation: <strong className="text-emerald-700 font-bold">Enabled</strong></span>
                  <span className="text-emerald-700 font-semibold">10-Min Consultations</span>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
