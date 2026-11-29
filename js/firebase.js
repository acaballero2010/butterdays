import { initializeApp } from 'firebase/app';
import {
  getFirestore,
  doc,
  setDoc,
  onSnapshot,
  collection,
  query,
  where,
  serverTimestamp
} from 'firebase/firestore';
import {
  getAuth,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signInWithPopup,
  GoogleAuthProvider,
  sendPasswordResetEmail,
  signOut,
  updateProfile,
  onAuthStateChanged
} from 'firebase/auth';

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
 * Auth helpers (Email/Password via Firebase Auth when configured).
 */
export async function firebaseSignUp(email, password, displayName, phone = '') {
  if (!auth) return null;
  const cred = await createUserWithEmailAndPassword(auth, email, password);
  if (displayName) {
    await updateProfile(cred.user, { displayName });
  }
  if (db) {
    await setDoc(
      doc(db, 'customers', cred.user.uid),
      {
        uid: cred.user.uid,
        name: displayName || email.split('@')[0],
        email,
        phone,
        points: 25,
        totalSpend: 0,
        orderCount: 0,
        tags: ['Sweet Club'],
        createdAt: serverTimestamp()
      },
      { merge: true }
    );
  }
  return cred.user;
}

export async function firebaseSignIn(email, password) {
  if (!auth) return null;
  const cred = await signInWithEmailAndPassword(auth, email, password);
  return cred.user;
}

export async function firebaseGoogleSignIn() {
  if (!auth) return null;
  const provider = new GoogleAuthProvider();
  const cred = await signInWithPopup(auth, provider);
  if (db && cred.user) {
    await setDoc(
      doc(db, 'customers', cred.user.uid),
      {
        uid: cred.user.uid,
        name: cred.user.displayName || (cred.user.email ? cred.user.email.split('@')[0] : 'Member'),
        email: cred.user.email || '',
        tags: ['Sweet Club'],
        lastLoginAt: serverTimestamp()
      },
      { merge: true }
    );
  }
  return cred.user;
}

export async function firebaseResetPassword(email) {
  if (!auth) return false;
  await sendPasswordResetEmail(auth, email);
  return true;
}

export async function firebaseSignOut() {
  if (!auth) return;
  await signOut(auth);
}

export function subscribeToAuthChanges(callback) {
  if (!auth) return () => {};
  return onAuthStateChanged(auth, callback);
}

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

/**
 * Saves a placed order to Firestore for signed-in customers.
 */
export async function saveOrderToCloud(orderRecord) {
  if (!db || !auth || !auth.currentUser) return false;
  try {
    const uid = auth.currentUser.uid;
    await setDoc(doc(db, 'orders', String(orderRecord.id)), {
      id: orderRecord.id,
      customerUid: uid,
      customerName: orderRecord.customerName,
      customerEmail: orderRecord.customerEmail || auth.currentUser.email || '',
      pickupLabel: orderRecord.pickupLabel,
      total: orderRecord.total,
      paymentMethod: orderRecord.paymentMethod || 'counter',
      paymentStatus: orderRecord.paymentStatus || 'pay_at_counter',
      promoCode: orderRecord.promoCode || '',
      giftNote: orderRecord.giftNote || '',
      stage: orderRecord.stage ?? 1,
      createdAtText: orderRecord.createdAt || '',
      createdAt: serverTimestamp(),
      items: (orderRecord.items || []).map((it) => ({
        id: it.id,
        name: it.name,
        drizzleIds: (it.drizzles || []).map((d) => d.id)
      }))
    });
    return true;
  } catch {
    return false;
  }
}

/**
 * Subscribes to the signed-in customer's live orders in Firestore.
 */
export function subscribeToCustomerOrders(uid, onOrders) {
  if (!db || !uid) return () => {};
  const q = query(collection(db, 'orders'), where('customerUid', '==', uid));
  return onSnapshot(
    q,
    (snap) => {
      const list = snap.docs
        .map((d) => d.data())
        .sort((a, b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0));
      if (typeof onOrders === 'function') onOrders(list);
    },
    () => {
      // Ignore permission/offline errors
    }
  );
}
