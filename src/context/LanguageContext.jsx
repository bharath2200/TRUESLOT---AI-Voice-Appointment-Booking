import React, { createContext, useContext, useState, useEffect } from 'react';

const translations = {
  en: {
    // Nav & General
    app_title: "TRUESLOT",
    app_subtitle: "Doctor Appointment Booking with AI Confirmation",
    home: "Home",
    find_doctors: "Find Doctors",
    find_hospitals: "Find Hospitals",
    find_clinics: "Find Hospitals",
    specialities: "Specialities",
    my_appointments: "My Appointments",
    doctor_portal: "Doctor Portal",
    hospital_portal: "Hospital Portal",
    clinic_portal: "Hospital Portal",
    admin_panel: "Admin Panel",
    switch_role: "Switch Role",
    vemulawada_hub: "Vemulawada & Nearby Districts",
    language: "Language",
    search: "Search",

    // Hero
    hero_title: "Find Trusted Doctors & Hospitals",
    hero_highlight: "Verified Appointments with AI Phone Confirmation",
    hero_desc: "Book slots in 30 seconds. TRUESLOT AI calls you in Telugu or English to confirm your appointment, keeping slots guaranteed and queues organized.",
    search_placeholder: "Search doctor name, hospital, or condition...",
    select_area: "Select Area",
    all_areas: "All Locations (Vemulawada, Sircilla, Karimnagar)",
    book_now: "Book Appointment",
    verified_hospitals: "Verified Hospitals",
    verified_clinics: "Verified Hospitals",
    active_doctors: "Active Doctors",
    ai_confirmed_rate: "94.8% AI Confirmed",

    // Specialities
    popular_specialities: "Popular Specialities",
    cardiology: "Cardiology",
    pediatrics: "Pediatrics & Child Care",
    general_medicine: "General Medicine",
    orthopedics: "Orthopedics & Joint Care",
    gynecology: "Gynecology & Women's Health",
    dermatology: "Dermatology",
    ent: "ENT Specialist",

    // Doctor Card
    consultation_fee: "Consultation Fee",
    experience: "Experience",
    years: "years",
    next_slot: "Next Slot",
    hospital_address: "Hospital Address",
    clinic_address: "Hospital Address",
    available_today: "Available Today",
    view_profile: "View Profile",
    book_slot: "Book Slot",
    verified_badge: "Verified Doctor",

    // Booking Modal
    booking_title: "Book Appointment",
    select_hospital: "Select Hospital",
    select_clinic: "Select Hospital",
    select_date: "Select Date",
    select_time_slot: "Select Time Slot",
    patient_details: "Patient Details",
    full_name: "Full Name",
    phone_number: "Mobile Number",
    age: "Age",
    gender: "Gender",
    male: "Male",
    female: "Female",
    other: "Other",
    problem_desc: "Reason for Consultation / Symptoms",
    preferred_language: "AI Confirmation Call Language",
    hold_notice: "Your slot will be reserved for 15 minutes while TRUESLOT AI calls to confirm.",
    pay_at_hospital: "Pay at Hospital (Cash / UPI)",
    pay_at_clinic: "Pay at Hospital (Cash / UPI)",
    pay_online: "Pay Online Consultation (₹",
    confirm_and_hold: "Hold Slot & Initiate AI Call",

    // AI Call Modal
    ai_call_title: "TRUESLOT AI Confirmation Call",
    ai_calling: "Calling Patient...",
    incoming_call: "Incoming AI Call from TRUESLOT",
    answer_call: "Answer Call",
    decline_call: "Decline",
    ai_speaking: "AI Receptionist Speaking:",
    simulated_call_desc: "Simulating TRUESLOT automated AI confirmation calling patient's mobile number.",
    press_1_confirm: "Press 1 or Click Confirm",
    press_2_reschedule: "Press 2 to Reschedule",
    press_3_cancel: "Press 3 to Cancel",
    call_connected: "Call Connected (00:",
    call_completed: "Appointment Confirmed by Patient!",

    // Statuses
    pending_ai: "Pending AI Confirmation",
    confirmed: "Confirmed",
    declined: "Declined",
    expired: "Expired",
    cancelled: "Cancelled",
    completed: "Completed",
    no_show: "No Show",

    // Admin & Dashboard
    total_patients: "Total Patients",
    total_hospitals: "Total Hospitals",
    total_clinics: "Total Hospitals",
    today_appointments: "Today's Bookings",
    mrr: "Monthly Revenue (MRR)",
    export_excel: "Export Excel Report",
    ai_logs: "AI Telecalling Logs",
    system_settings: "System Policies & Timeouts",
  },
  te: {
    // Nav & General
    app_title: "ట్రూస్లాట్ (TRUESLOT)",
    app_subtitle: "AI ఫోన్ నిర్ధారణతో డాక్టర్ అపాయింట్‌మెంట్ బుకింగ్",
    home: "హోమ్",
    find_doctors: "డాక్టర్లను వెతకండి",
    find_hospitals: "ఆసుపత్రులను కనుగొనండి",
    find_clinics: "ఆసుపత్రులను కనుగొనండి",
    specialities: "ప్రత్యేకతలు",
    my_appointments: "నా అపాయింట్‌మెంట్లు",
    doctor_portal: "డాక్టర్ పోర్టల్",
    hospital_portal: "ఆసుపత్రి పోర్టల్",
    clinic_portal: "ఆసుపత్రి పోర్టల్",
    admin_panel: "అడ్మిన్ ప్యానెల్",
    switch_role: "పాత్రను మార్చండి",
    vemulawada_hub: "వేములవాడ & పరిసర జిల్లాలు",
    language: "భాష",
    search: "వెతకండి",

    // Hero
    hero_title: "విశ్వసనీయ వైద్యులు & ఆసుపత్రులను కనుగొనండి",
    hero_highlight: "AI ఫోన్ నిర్ధారణతో ఖచ్చితమైన అపాయింట్‌మెంట్‌లు",
    hero_desc: "30 సెకన్లలో స్లాట్ బుక్ చేసుకోండి. TRUESLOT AI మీకు తెలుగులో కాల్ చేసి మీ అపాయింట్‌మెంట్‌ను నిర్ధారిస్తుంది.",
    search_placeholder: "డాక్టర్ పేరు, ఆసుపత్రి లేదా వ్యాధి కోసం వెతకండి...",
    select_area: "ప్రాంతాన్ని ఎంచుకోండి",
    all_areas: "అన్ని ప్రాంతాలు (వేములవాడ, సిరిసిల్ల, కరీంనగర్)",
    book_now: "అపాయింట్‌మెంట్ బుక్ చేయండి",
    verified_hospitals: "ధృవీకరించబడిన ఆసుపత్రులు",
    verified_clinics: "ధృవీకరించబడిన ఆసుపత్రులు",
    active_doctors: "చురుకైన డాక్టర్లు",
    ai_confirmed_rate: "94.8% AI నిర్ధారణ రేటు",

    // Specialities
    popular_specialities: "ప్రసిద్ధ వైద్య విభాగాలు",
    cardiology: "గుండె వైద్య నిపుణులు (Cardiology)",
    pediatrics: "పిల్లల వైద్యులు (Pediatrics)",
    general_medicine: "సాధారణ వైద్యం (General Medicine)",
    orthopedics: "ఎముకల వైద్యం (Orthopedics)",
    gynecology: "స్త్రీల వైద్యం (Gynecology)",
    dermatology: "చర్మ వ్యాధుల నిపుణులు",
    ent: "ఈఎన్‌టీ స్పెషలిస్ట్",

    // Doctor Card
    consultation_fee: "సంప్రదింపు రుసుము",
    experience: "అనుభవం",
    years: "సంవత్సరాలు",
    next_slot: "తదుపరి స్లాట్",
    hospital_address: "ఆసుపత్రి చిరునామా",
    clinic_address: "ఆసుపత్రి చిరునామా",
    available_today: "నేడు అందుబాటులో ఉంది",
    view_profile: "ప్రొఫైల్ చూడండి",
    book_slot: "స్లాట్ బుక్ చేయండి",
    verified_badge: "ధృవీకరించబడిన డాక్టర్",

    // Booking Modal
    booking_title: "అపాయింట్‌మెంట్ బుకింగ్",
    select_hospital: "ఆసుపత్రిని ఎంచుకోండి",
    select_clinic: "ఆసుపత్రిని ఎంచుకోండి",
    select_date: "తేదీ ఎంచుకోండి",
    select_time_slot: "సమయం ఎంచుకోండి",
    patient_details: "రోగి వివరాలు",
    full_name: "పూర్తి పేరు",
    phone_number: "మొబైల్ నంబర్ (AI నిర్ధారణ కాల్ కొరకు)",
    age: "వయస్సు",
    gender: "లింగం",
    male: "పురుషుడు",
    female: "స్త్రీ",
    other: "ఇతర",
    problem_desc: "సమస్య / లక్షణాలు",
    preferred_language: "AI కాల్ మాట్లాడాల్సిన భాష",
    hold_notice: "AI కాల్ నిర్ధారించే వరకు మీ స్లాట్ 15 నిమిషాలు రిజర్వ్ చేయబడుతుంది.",
    pay_at_hospital: "ఆసుపత్రి వద్ద చెల్లించండి (క్యాష్ / UPI)",
    pay_at_clinic: "ఆసుపత్రి వద్ద చెల్లించండి (క్యాష్ / UPI)",
    pay_online: "ఆన్‌లైన్ చెల్లింపు (₹",
    confirm_and_hold: "స్లాట్ రిజర్వ్ చేయండి & AI కాల్ ప్రారంభించండి",

    // AI Call Modal
    ai_call_title: "TRUESLOT AI నిర్ధారణ కాల్",
    ai_calling: "రోగికి కాల్ చేయబడుతోంది...",
    incoming_call: "ట్రూస్లాట్ నుండి ఇన్‌కమింగ్ AI కాల్",
    answer_call: "కాల్ ఎత్తండి",
    decline_call: "కట్ చేయండి",
    ai_speaking: "AI రిసెప్షనిస్ట్ మాట్లాడుతున్నారు:",
    simulated_call_desc: "రోగి మొబైల్ నంబర్‌కు ఆటోమేటెడ్ AI నిర్ధారణ కాల్ వెళ్తోంది.",
    press_1_confirm: "1 నొక్కండి లేదా నిర్ధారించండి",
    press_2_reschedule: "2 నొక్కండి (తేదీ మార్పు)",
    press_3_cancel: "3 నొక్కండి (రద్దు చేయండి)",
    call_connected: "కాల్ కనెక్ట్ అయింది (00:",
    call_completed: "రోగి ద్వారా అపాయింట్‌మెంట్ విజయవంతంగా నిర్ధారించబడింది!",

    // Statuses
    pending_ai: "AI నిర్ధారణ కోసం వేచి ఉంది",
    confirmed: "నిర్ధారించబడింది",
    declined: "తిరస్కరించబడింది",
    expired: "గడువు ముగిసింది",
    cancelled: "రద్దు చేయబడింది",
    completed: "పూర్తయింది",
    no_show: "హాజరు కాలేదు",

    // Admin & Dashboard
    total_patients: "మొత్తం రోగులు",
    total_hospitals: "మొత్తం ఆసుపత్రులు",
    total_clinics: "మొత్తం ఆసుపత్రులు",
    today_appointments: "ఈ రోజు బుకింగ్‌లు",
    mrr: "నెలవారీ ఆదాయం (MRR)",
    export_excel: "ఎక్సెల్ రిపోర్ట్ డౌన్‌లోడ్",
    ai_logs: "AI కాల్ లాగ్‌లు",
    system_settings: "సిస్టమ్ సెట్టింగ్‌లు",
  }
};

const LanguageContext = createContext();

export const LanguageProvider = ({ children }) => {
  const [lang, setLang] = useState('en');

  const toggleLanguage = () => {
    setLang(prev => (prev === 'en' ? 'te' : 'en'));
  };

  const t = (key) => {
    return translations[lang]?.[key] || translations['en']?.[key] || key;
  };

  return (
    <LanguageContext.Provider value={{ lang, setLang, toggleLanguage, t }}>
      {children}
    </LanguageContext.Provider>
  );
};

export const useLanguage = () => useContext(LanguageContext);
