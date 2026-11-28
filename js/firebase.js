import { initializeApp } from 'firebase/app';
import { getFirestore, doc, setDoc, onSnapshot } from 'firebase/firestore';
import { getAuth } from 'firebase/auth';

const env = typeof import.meta !== 'undefined' && import.meta.env ? import.meta.env : {};

const firebaseConfig = {
  apiKey: env.VITE_FIREBASE_API_KEY || '',
  authDomain: env.VITE_FIREBASE_AUTH_DOMAIN || '',
  projectId: env.VITE_FIREBASE_PROJECT_ID || '',
  storageBucket: env.VITE_FIREBASE_STORAGE_BUCKET || '',
  messagingSenderId: env.VITE_FIREBASE_MESSAGING_SENDER_ID || '',
  appId: env.VITE_FIREBASE_APP_ID || ''
};

export const isFirebaseConfigured = Boolean(firebaseConfig.apiKey && firebaseConfig.projectId);

let app = null;
let db = null;
let auth = null;

if (isFirebaseConfigured) {
  app = initializeApp(firebaseConfig);
  db = getFirestore(app);
  auth = getAuth(app);
}

export { db, auth };

/**
 * Subscribes to live Firestore storeConfig/main updates when Firebase is configured.
 */
export function subscribeToCloudStoreConfig(onUpdate) {
  if (!db) return () => {};
  const ref = doc(db, 'storeConfig', 'main');
  return onSnapshot(
    ref,
    (snap) => {
      if (snap.exists() && typeof onUpdate === 'function') {
        onUpdate(snap.data());
      }
    },
    () => {
      // Fall back silently to localStorage if offline or rules deny access
    }
  );
}

/**
 * Persists storeConfig to Firestore when Firebase is configured and user is an admin.
 */
export async function pushCloudStoreConfig(configPayload) {
  if (!db) return false;
  try {
    await setDoc(doc(db, 'storeConfig', 'main'), configPayload, { merge: true });
    return true;
  } catch {
    return false;
  }
}
