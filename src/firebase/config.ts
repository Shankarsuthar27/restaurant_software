import { initializeApp, getApps } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import { getStorage } from 'firebase/storage';

export const firebaseConfig = {
  apiKey: 'AIzaSyDjV73OruUnFyYPpmk0D9_YjXzCkkygPKo',
  authDomain: 'hotel-aravali-20101.firebaseapp.com',
  projectId: 'hotel-aravali-20101',
  storageBucket: 'hotel-aravali-20101.firebasestorage.app',
  messagingSenderId: '70247603413',
  appId: '1:70247603413:web:8e264861de08cb6aff165c',
  measurementId: 'G-Y2CT5YWTMP',
};

export const app = getApps().length ? getApps()[0] : initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);
export const storage = getStorage(app);

export const DEFAULT_PROPERTY_ID = 'nivasa_restaurant';
