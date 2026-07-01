import { initializeApp, getApps } from 'firebase/app';
import { initializeAuth, getAuth, getReactNativePersistence } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import { getStorage } from 'firebase/storage';
import AsyncStorage from '@react-native-async-storage/async-storage';

const firebaseConfig = {
  apiKey: "AIzaSyDVVMnyzF42quIvdAQg9TREM_WsLxpYzsM",
  authDomain: "connectsphere-39010.firebaseapp.com",
  projectId: "connectsphere-39010",
  storageBucket: "connectsphere-39010.firebasestorage.app",
  messagingSenderId: "174450771494",
  appId: "1:174450771494:web:1893674921fd2155dd48e7",
  measurementId: "G-JLEWVZR32C"
};

// Cegah duplicate initialization
const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApps()[0];

let auth;
try {
  auth = initializeAuth(app, {
    persistence: getReactNativePersistence(AsyncStorage)
  });
} catch (e) {
  auth = getAuth(app);
}

export { auth };
export const db = getFirestore(app);
export const storage = getStorage(app);
export default app;