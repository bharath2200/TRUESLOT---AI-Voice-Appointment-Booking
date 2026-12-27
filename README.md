# TRUESLOT - Healthcare Platform & Doctor Appointment Booking

> Verified Doctor & Hospital Appointments with 10-Minute Consultation Slots, AI Phone Confirmation, and Real-Time Firebase Cloud Sync.

---

## 📁 Clean Project Structure

```text
TRUESLOT/
├── public/                     # Static public assets (Favicon, Logo, SVG Icons)
├── functions/                  # Firebase Cloud Functions (TypeScript Backend API)
│   ├── src/
│   │   └── index.ts            # Atomic slot booking, Outpero webhooks, reminders
│   ├── package.json
│   └── tsconfig.json
├── src/                        # Main React Frontend Application
│   ├── assets/                 # Brand assets & logos (TRUESLOT.png, etc.)
│   ├── components/             # All UI components, page views, and modals
│   │   ├── react-bits/         # Particle background canvas effect
│   │   ├── AdminLogin.jsx      # Admin login authentication screen
│   │   ├── AdminPanel.jsx      # SuperAdmin management control panel
│   │   ├── AiCallSimulatorModal.jsx # Outpero AI telecall testing modal
│   │   ├── BookingModal.jsx    # Patient appointment booking & hold modal
│   │   ├── DoctorCard.jsx      # Doctor listing presentation card
│   │   ├── DoctorDashboard.jsx # Doctor portal: schedule, shifts & slots
│   │   ├── DoctorsPage.jsx     # Patient doctor discovery & filter directory
│   │   ├── Footer.jsx          # Global application footer & language switch
│   │   ├── Header.jsx          # Global navigation header & role switcher
│   │   ├── HeroSection.jsx     # Landing hero search & quick stats banner
│   │   ├── HospitalDashboard.jsx # Hospital staff portal & patient management
│   │   ├── HospitalsDirectory.jsx# Hospital discovery directory
│   │   ├── MyAppointments.jsx  # Patient booked appointments & status view
│   │   └── PatientHome.jsx     # Main public patient landing page
│   ├── context/                # Global React Context providers
│   │   ├── AuthContext.jsx     # Authentication state & role switching
│   │   ├── BookingContext.jsx  # Live Firestore subscriptions & slot state
│   │   └── LanguageContext.jsx # Bilingual translations (English & Telugu)
│   ├── services/               # External APIs & Cloud SDK integrations
│   │   ├── firebase.js         # Firebase App, Firestore & Auth initialization
│   │   ├── firestoreService.js # Firestore CRUD operations & real-time sync
│   │   ├── excelService.js     # Excel report export (.xlsx) using ExcelJS
│   │   └── outperoService.js   # Outpero AI voice telecalling trigger API
│   ├── utils/                  # Pure utility helpers
│   │   └── slotHelper.js       # 10-minute shift slot generator & parser
│   ├── App.jsx                 # Main application routes & layout wrapper
│   ├── index.css               # Tailwind CSS directives & global styling
│   └── main.jsx                # Application root DOM mount point
├── .env                        # Live environment variables (Firebase, Outpero)
├── .env.example                # Environment variable template
├── .firebaserc                 # Firebase CLI active project configuration
├── firebase.json               # Firebase deployment configuration
├── firestore.rules             # Firestore cloud security rules
├── index.html                  # HTML entry point (Poppins font & meta tags)
├── package.json                # Project dependencies and npm scripts
├── postcss.config.js           # PostCSS configuration
├── tailwind.config.js          # Tailwind CSS styling configuration
└── vite.config.js              # Vite build tool configuration
```

---

## 🏥 Key Architecture & Modules

### 1. State Management & Real-time Firebase Sync (`src/context/`)
- **`AuthContext.jsx`**: Handles authentication for Patients, Doctors, Hospital Staff, and Platform SuperAdmin (`/admin`).
- **`BookingContext.jsx`**: Real-time Firestore subscriptions for 6 core collections (`hospitals`, `doctors`, `appointments`, `callLogs`, `hospitalStaff`, `subscriptionPlans`). Automatically expires held slots after 15 minutes.
- **`LanguageContext.jsx`**: Seamless language toggle between **English** and **తెలుగు (Telugu)** across all pages.

### 2. Firestore Cloud Collections (`src/services/firestoreService.js`)
- `hospitals`: Hospital listings, contact information, addresses, and specialties.
- `doctors`: Doctor profiles, 10-minute shift schedules, consultation fees, and hospital affiliations.
- `appointments`: Patient bookings with statuses (`pending_ai_confirmation`, `confirmed`, `completed`, `cancelled`).
- `callLogs`: AI confirmation telecall history and Outpero webhook records.
- `hospitalStaff`: Hospital receptionists and administrative staff logins.
- `subscriptionPlans`: Platform SaaS subscription plans (`Starter`, `Professional`, `AI Receptionist`).

### 3. Consultation Slots (`src/utils/slotHelper.js`)
- Doctors operate strictly in **10-minute consultation intervals** (e.g. `09:00 AM`, `09:10 AM`, `09:20 AM`).
- Morning and evening shifts are automatically partitioned into 10-minute slots.

---

## 🚀 Available Scripts

```bash
# Start Vite development server
npm run dev

# Run production build
npm run build

# Preview production build locally
npm run preview

# Run Oxlint linter
npm run lint
```
