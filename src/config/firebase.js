import { initializeApp } from 'firebase/app';
import { getAuth, initializeAuth, getReactNativePersistence } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';

// TODO: Replace with your actual Firebase config keys
const firebaseConfig = {
  apiKey: "AIzaSyAIXYzil9YlYrpk5xKAtR1-n64CgvErw_M",
  authDomain: "force-player-register-app.firebaseapp.com",
  projectId: "force-player-register-app",
  storageBucket: "force-player-register-app.firebasestorage.app",
  messagingSenderId: "821807942524",
  appId: "1:821807942524:web:7c9c6542bfe8dd629872f9",
  measurementId: "G-D4FNC9PTNB"
};

const app = initializeApp(firebaseConfig);

// Initialize Auth with persistence
let auth;
if (Platform.OS === 'web') {
  auth = getAuth(app);
} else {
  auth = initializeAuth(app, {
    persistence: getReactNativePersistence(AsyncStorage)
  });
}

// Initialize Firestore with settings to improve connectivity
import { initializeFirestore } from 'firebase/firestore';
const db = initializeFirestore(app, {
  experimentalForceLongPolling: true,
});

export { auth, db };
