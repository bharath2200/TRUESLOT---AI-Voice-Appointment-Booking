import React, { useState, useEffect, useMemo } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import DoctorCard from './DoctorCard';
import { useLanguage } from '../context/LanguageContext';
import { useBooking } from '../context/BookingContext';
import { 
  Search, 
  MapPin, 
  Building2, 
  Stethoscope, 
  ArrowRight, 
  Filter, 
  ShieldCheck, 
  Pill,
  Baby,
  Bone,
  Flower2,
  HeartPulse,
  X,
  RotateCcw,
  PhoneCall
} from 'lucide-react';

export default function DoctorsPage() {
  const { t, lang } = useLanguage();
  const { openDoctorBooking, openAiVoiceBooking, doctors, hospitals, clinics } = useBooking();
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();

  const hospitalList = hospitals || clinics || [];

  const [searchTerm, setSearchTerm] = useState(searchParams.get('search') || '');
  const [selectedArea, setSelectedArea] = useState(searchParams.get('area') || 'All');
  const [selectedHospital, setSelectedHospital] = useState(
    searchParams.get('hospital') || searchParams.get('hospitalId') || 'All'
  );
  const [selectedSpeciality, setSelectedSpeciality] = useState(searchParams.get('speciality') || '');

  // Keep query params synced if they exist
  useEffect(() => {
    const qSearch = searchParams.get('search');
    const qArea = searchParams.get('area');
    const qSpec = searchParams.get('speciality');
    const qHosp = searchParams.get('hospital') || searchParams.get('hospitalId');
    
    if (qSearch !== null) setSearchTerm(qSearch);
    if (qArea !== null) setSelectedArea(qArea);
    if (qSpec !== null) setSelectedSpeciality(qSpec);
    if (qHosp !== null) setSelectedHospital(qHosp);
  }, [searchParams]);

  const updateFilters = (newParams) => {
    const params = {};
    const effectiveSearch = newParams.search !== undefined ? newParams.search : searchTerm;
    const effectiveArea = newParams.area !== undefined ? newParams.area : selectedArea;
    const effectiveHospital = newParams.hospital !== undefined ? newParams.hospital : selectedHospital;
    const effectiveSpeciality = newParams.speciality !== undefined ? newParams.speciality : selectedSpeciality;

    if (effectiveSearch) params.search = effectiveSearch;
    if (effectiveArea && effectiveArea !== 'All') params.area = effectiveArea;
    if (effectiveHospital && effectiveHospital !== 'All') params.hospital = effectiveHospital;
    if (effectiveSpeciality) params.speciality = effectiveSpeciality;

    setSearchParams(params);
  };

  const handleSearchSubmit = (e) => {
    if (e) e.preventDefault();
    updateFilters({ search: searchTerm, area: selectedArea, hospital: selectedHospital, speciality: selectedSpeciality });
  };

  const handleSelectSpeciality = (specId) => {
    const newSpec = selectedSpeciality === specId ? '' : specId;
    setSelectedSpeciality(newSpec);
    updateFilters({ speciality: newSpec });
  };

  const handleHospitalChange = (hospVal) => {
    setSelectedHospital(hospVal);
    updateFilters({ hospital: hospVal });
  };

  const handleAreaChange = (areaVal) => {
    setSelectedArea(areaVal);
    updateFilters({ area: areaVal });
  };

  const handleResetFilters = () => {
    setSearchTerm('');
    setSelectedArea('All');
    setSelectedHospital('All');
    setSelectedSpeciality('');
    setSearchParams({});
  };

  const specialities = [
    { id: 'General Medicine', label: 'General Medicine', icon: Pill },
    { id: 'Pediatrics', label: 'Pediatrics', icon: Baby },
    { id: 'Orthopedics', label: 'Orthopedics', icon: Bone },
    { id: 'Gynecology', label: 'Gynecology', icon: Flower2 },
    { id: 'Cardiology', label: 'Cardiology', icon: HeartPulse },
  ];

  // Dynamically collect unique location names from hospitals and default cities
  const availableAreas = useMemo(() => {
    const areas = new Set(['Vemulawada', 'Sircilla', 'Karimnagar']);
    hospitalList.forEach(h => {
      if (h.area) areas.add(h.area.trim());
      if (h.district) areas.add(h.district.trim());
    });
    return Array.from(areas).filter(Boolean);
  }, [hospitalList]);

  // Filter doctors based on search, hospital, area and speciality
  const filteredDoctors = useMemo(() => {
    return (doctors || []).filter(doc => {
      // Ignore if explicitly unpublished
      if (doc.published === false) return false;

      // 1. Search matching
      const q = searchTerm.trim().toLowerCase();
      const matchesSearch = !q || 
        (doc.name && doc.name.toLowerCase().includes(q)) ||
        (doc.nameTelugu && doc.nameTelugu.toLowerCase().includes(q)) ||
        (doc.speciality && doc.speciality.toLowerCase().includes(q)) ||
        (doc.specialityTelugu && doc.specialityTelugu.toLowerCase().includes(q)) ||
        (doc.subSpeciality && doc.subSpeciality.toLowerCase().includes(q)) ||
        (doc.qualifications && doc.qualifications.toLowerCase().includes(q)) ||
        (doc.hospitalName && doc.hospitalName.toLowerCase().includes(q)) ||
        (doc.clinicName && doc.clinicName.toLowerCase().includes(q)) ||
        (doc.hospitalAddress && doc.hospitalAddress.toLowerCase().includes(q)) ||
        (doc.clinicAddress && doc.clinicAddress.toLowerCase().includes(q)) ||
        (doc.roomNo && doc.roomNo.toLowerCase().includes(q));

      // 2. Speciality matching
      const matchesSpeciality = !selectedSpeciality || 
        (doc.speciality && doc.speciality.toLowerCase() === selectedSpeciality.toLowerCase());

      // 3. Hospital matching
      const matchesHospital = selectedHospital === 'All' ||
        doc.hospitalId === selectedHospital ||
        doc.clinicId === selectedHospital ||
        (doc.hospitalName && doc.hospitalName.toLowerCase() === selectedHospital.toLowerCase()) ||
        (doc.clinicName && doc.clinicName.toLowerCase() === selectedHospital.toLowerCase());

      // 4. Area / Location matching
      const matchesArea = selectedArea === 'All' ||
        (doc.hospitalAddress && doc.hospitalAddress.toLowerCase().includes(selectedArea.toLowerCase())) ||
        (doc.clinicAddress && doc.clinicAddress.toLowerCase().includes(selectedArea.toLowerCase())) ||
        (doc.hospitalDistrict && doc.hospitalDistrict.toLowerCase().includes(selectedArea.toLowerCase())) ||
        (doc.hospitalArea && doc.hospitalArea.toLowerCase().includes(selectedArea.toLowerCase()));

      return matchesSearch && matchesSpeciality && matchesHospital && matchesArea;
    });
  }, [doctors, searchTerm, selectedSpeciality, selectedHospital, selectedArea]);

  // Find human-readable name of selected hospital if one is filtered
  const selectedHospitalObj = useMemo(() => {
    if (selectedHospital === 'All') return null;
    return hospitalList.find(h => 
      h.hospitalId === selectedHospital || 
      h.clinicId === selectedHospital || 
      h.id === selectedHospital ||
      h.name.toLowerCase() === selectedHospital.toLowerCase()
    );
  }, [selectedHospital, hospitalList]);

  const hasActiveFilters = searchTerm || selectedArea !== 'All' || selectedHospital !== 'All' || selectedSpeciality;

  return (
    <div className="min-h-screen bg-transparent text-slate-900 font-sans pb-20">
      {/* Top Banner / Filter Bar */}
      <section className="bg-white/80 backdrop-blur-md border-b border-slate-200/80 py-10 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
            <div>
              <div className="flex items-center gap-2 mb-2 flex-wrap">
                <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[11px] font-bold flex items-center gap-1.5">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  Verified Doctor Profiles
                </span>
                <span className="px-2.5 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-200 text-[11px] font-bold flex items-center gap-1.5">
                  <Building2 className="w-3.5 h-3.5" />
                  {hospitalList.length} Partner Hospitals
                </span>
              </div>
              <h1 className="text-2xl sm:text-4xl font-bold text-slate-900 tracking-tight">
                {selectedHospitalObj ? (
                  <span>Doctors at {selectedHospitalObj.name} ({filteredDoctors.length})</span>
                ) : (
                  <span>Available Doctors ({filteredDoctors.length})</span>
                )}
              </h1>
              <p className="text-xs sm:text-sm text-slate-600 mt-1 max-w-2xl">
                Select a verified specialist, choose an open time slot, and receive automated bilingual AI confirmation in seconds.
              </p>
            </div>

            <div className="flex items-center gap-2.5 flex-wrap self-start md:self-auto">
              <button
                type="button"
                onClick={openAiVoiceBooking}
                className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white text-xs font-bold flex items-center gap-2 transition shadow-sm"
              >
                <PhoneCall className="w-4 h-4" />
                <span>Book via AI Call</span>
              </button>

              <button
                onClick={() => navigate('/hospitals')}
                className="px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-300 text-xs font-semibold flex items-center gap-2 transition shadow-xs"
              >
                <Building2 className="w-4 h-4 text-emerald-600" />
                <span>Browse Partner Hospitals</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Search, Hospital and Location Form */}
          <form
            onSubmit={handleSearchSubmit}
            className="p-2 sm:p-2.5 rounded-2xl bg-slate-50 border border-slate-200 shadow-sm flex flex-col md:flex-row items-center gap-2"
          >
            {/* Search Input */}
            <div className="relative flex-1 w-full">
              <Search className="w-4 h-4 absolute left-3.5 top-3.5 text-slate-400" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search by doctor name, hospital, speciality, or area..."
                className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-white border border-slate-200 text-slate-900 placeholder-slate-400 text-xs focus:outline-none focus:border-emerald-500 transition"
              />
            </div>

            {/* Hospital Selector */}
            <div className="relative w-full md:w-64">
              <Building2 className="w-4 h-4 absolute left-3.5 top-3.5 text-emerald-600" />
              <select
                value={selectedHospital}
                onChange={(e) => handleHospitalChange(e.target.value)}
                className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-white border border-slate-200 text-slate-800 text-xs focus:outline-none focus:border-emerald-500 transition cursor-pointer font-medium"
              >
                <option value="All">All Partner Hospitals ({hospitalList.length})</option>
                {hospitalList.map(hosp => {
                  const hospId = hosp.hospitalId || hosp.clinicId || hosp.id;
                  const docCount = (doctors || []).filter(d => 
                    d.hospitalId === hospId || 
                    d.clinicId === hospId || 
                    d.hospitalName?.toLowerCase() === hosp.name.toLowerCase()
                  ).length;
                  return (
                    <option key={hospId} value={hospId}>
                      {hosp.name} ({docCount} docs)
                    </option>
                  );
                })}
              </select>
            </div>

            {/* Location Selector */}
            <div className="relative w-full md:w-52">
              <MapPin className="w-4 h-4 absolute left-3.5 top-3.5 text-emerald-600" />
              <select
                value={selectedArea}
                onChange={(e) => handleAreaChange(e.target.value)}
                className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-white border border-slate-200 text-slate-800 text-xs focus:outline-none focus:border-emerald-500 transition cursor-pointer font-medium"
              >
                <option value="All">All Locations</option>
                {availableAreas.map(area => (
                  <option key={area} value={area}>
                    {area}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="submit"
              className="w-full md:w-auto px-6 py-2.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-bold text-xs shadow-md shadow-emerald-600/30 transition flex items-center justify-center gap-1.5 flex-shrink-0"
            >
              <Search className="w-3.5 h-3.5" />
              {t('search')}
            </button>
          </form>

          {/* Active Filter Chips */}
          {hasActiveFilters && (
            <div className="mt-3 flex flex-wrap items-center gap-2 pt-2 border-t border-slate-100">
              <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                Active Filters:
              </span>

              {selectedHospital !== 'All' && (
                <span className="px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-800 border border-emerald-200 text-xs font-semibold flex items-center gap-1.5 shadow-xs">
                  <Building2 className="w-3.5 h-3.5 text-emerald-600" />
                  <span>Hospital: {selectedHospitalObj ? selectedHospitalObj.name : selectedHospital}</span>
                  <button
                    onClick={() => handleHospitalChange('All')}
                    className="hover:text-emerald-950 p-0.5 rounded hover:bg-emerald-100"
                    title="Remove hospital filter"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </span>
              )}

              {selectedArea !== 'All' && (
                <span className="px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-800 border border-emerald-200 text-xs font-semibold flex items-center gap-1.5 shadow-xs">
                  <MapPin className="w-3.5 h-3.5 text-emerald-600" />
                  <span>Area: {selectedArea}</span>
                  <button
                    onClick={() => handleAreaChange('All')}
                    className="hover:text-emerald-950 p-0.5 rounded hover:bg-emerald-100"
                    title="Remove location filter"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </span>
              )}

              {selectedSpeciality && (
                <span className="px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-800 border border-emerald-200 text-xs font-semibold flex items-center gap-1.5 shadow-xs">
                  <Stethoscope className="w-3.5 h-3.5 text-emerald-600" />
                  <span>Speciality: {selectedSpeciality}</span>
                  <button
                    onClick={() => handleSelectSpeciality('')}
                    className="hover:text-emerald-950 p-0.5 rounded hover:bg-emerald-100"
                    title="Remove speciality filter"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </span>
              )}

              {searchTerm && (
                <span className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-800 border border-slate-300 text-xs font-semibold flex items-center gap-1.5 shadow-xs">
                  <Search className="w-3.5 h-3.5 text-slate-500" />
                  <span>"{searchTerm}"</span>
                  <button
                    onClick={() => {
                      setSearchTerm('');
                      updateFilters({ search: '' });
                    }}
                    className="hover:text-slate-950 p-0.5 rounded hover:bg-slate-200"
                    title="Clear search text"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </span>
              )}

              <button
                onClick={handleResetFilters}
                className="px-2.5 py-1 rounded-lg bg-rose-50 text-rose-700 hover:bg-rose-100 border border-rose-200 text-xs font-semibold flex items-center gap-1 transition"
              >
                <RotateCcw className="w-3 h-3" />
                <span>Reset All</span>
              </button>
            </div>
          )}

          {/* Quick Speciality Chips */}
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <span className="text-xs text-slate-500 font-semibold flex items-center gap-1 mr-1">
              <Filter className="w-3 h-3 text-emerald-600" /> Speciality:
            </span>
            <button
              onClick={() => handleSelectSpeciality('')}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition ${
                !selectedSpeciality
                  ? 'bg-emerald-600 text-white border-emerald-500 shadow-xs font-bold'
                  : 'bg-white text-slate-700 border-slate-200 hover:border-slate-300 hover:text-slate-900'
              }`}
            >
              All Specialities
            </button>
            {specialities.map((item) => {
              const Icon = item.icon;
              const isSelected = selectedSpeciality === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => handleSelectSpeciality(item.id)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 border transition ${
                    isSelected
                      ? 'bg-emerald-600 text-white border-emerald-500 shadow-xs font-bold'
                      : 'bg-white text-slate-700 border-slate-200 hover:border-slate-300 hover:text-slate-900'
                  }`}
                >
                  <Icon className={`w-3.5 h-3.5 ${isSelected ? 'text-white' : 'text-slate-500'}`} />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Doctor Cards Grid */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        {filteredDoctors.length === 0 ? (
          <div className="p-16 text-center rounded-3xl bg-white border border-slate-200 text-slate-500 text-sm max-w-2xl mx-auto space-y-4 shadow-sm">
            <Stethoscope className="w-12 h-12 text-slate-400 mx-auto" />
            <h3 className="text-base font-bold text-slate-900">No doctors found</h3>
            <p className="text-xs text-slate-500 max-w-md mx-auto">
              {selectedHospitalObj ? (
                <>No doctors are currently available at <strong>{selectedHospitalObj.name}</strong> matching your criteria. In TRUESLOT, up to 5 doctors can be added per registered hospital by the administrator.</>
              ) : (
                <>No verified doctors match your search filters for "{searchTerm || selectedArea}". Try selecting another hospital or resetting filters.</>
              )}
            </p>
            <div className="flex items-center justify-center gap-3 pt-2">
              <button
                onClick={handleResetFilters}
                className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold transition flex items-center gap-1.5"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset All Filters</span>
              </button>
              <button
                onClick={() => navigate('/hospitals')}
                className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold transition flex items-center gap-1.5"
              >
                <Building2 className="w-3.5 h-3.5 text-emerald-600" />
                <span>Browse Hospitals</span>
              </button>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredDoctors.map(doctor => (
              <DoctorCard
                key={doctor.doctorId}
                doctor={doctor}
                onSelectDoctor={(doc) => openDoctorBooking(doc)}
              />
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
