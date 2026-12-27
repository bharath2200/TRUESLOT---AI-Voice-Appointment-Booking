import { initializeApp, getApps, getApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import { getAnalytics, isSupported } from 'firebase/analytics';

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || "AIzaSyDqZ2NL6EkN1DTOWSORc8a7_t336gwjJLE",
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || "medqueue-237c8.firebaseapp.com",
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || "medqueue-237c8",
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || "medqueue-237c8.firebasestorage.app",
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || "652156512135",
  appId: import.meta.env.VITE_FIREBASE_APP_ID || "1:652156512135:web:4c72676418badb74fc1522",
  measurementId: import.meta.env.VITE_FIREBASE_MEASUREMENT_ID || "G-T735755NN0",
};

// Initialize Firebase App singleton
const app = !getApps().length ? initializeApp(firebaseConfig) : getApp();

export const auth = getAuth(app);
export const db = getFirestore(app);

// Initialize Firebase Analytics safely in supported browser environments
export let analytics = null;
if (typeof window !== 'undefined') {
  isSupported().then((supported) => {
    if (supported) {
      analytics = getAnalytics(app);
    }
  }).catch(() => {
    // Analytics unavailable or blocked by adblock
  });
}

export default app;
