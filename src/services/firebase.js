// firebase.js
// Initialises Firebase and Cloud Firestore once (only if configured).

import { initializeApp, getApps } from 'firebase/app';
import { initializeFirestore, getFirestore } from 'firebase/firestore';
import { firebaseConfig, isFirebaseConfigured } from '../config/firebaseConfig';

let db = null;

export function getDb() {
  if (!isFirebaseConfigured) return null;
  if (db) return db;

  if (getApps().length === 0) {
    const app = initializeApp(firebaseConfig);
    // Long polling is more reliable than WebChannel streaming in React Native.
    db = initializeFirestore(app, { experimentalForceLongPolling: true });
  } else {
    db = getFirestore();
  }
  return db;
}
