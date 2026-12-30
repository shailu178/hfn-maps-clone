/* Browser Firebase Auth (Google Sign-In) + Firestore Web SDK Bridge */
import { initializeApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signOut as fbSignOut,
  onAuthStateChanged
} from 'firebase/auth';
import {
  getFirestore,
  collection,
  doc,
  addDoc,
  deleteDoc,
  query,
  where,
  onSnapshot
} from 'firebase/firestore';

const OperationType = {
  CREATE: 'create',
  UPDATE: 'update',
  DELETE: 'delete',
  LIST: 'list',
  GET: 'get',
  WRITE: 'write'
};

let app = null;
let auth = null;
let db = null;
let currentUser = null;
let unsubSaved = null;
let unsubWallet = null;
let authReadyPromise = null;

function handleFirestoreError(error, operationType, path) {
  const u = auth && auth.currentUser;
  const errInfo = {
    error: error instanceof Error ? error.message : String(error),
    operationType,
    path,
    authInfo: {
      userId: u ? u.uid : null,
      email: u ? u.email : null,
      emailVerified: u ? u.emailVerified : null,
      isAnonymous: u ? u.isAnonymous : null,
      tenantId: u ? u.tenantId : null,
      providerInfo: (u && u.providerData ? u.providerData : []).map((p) => ({
        providerId: p.providerId,
        email: p.email
      }))
    }
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

function getStandaloneUrl() {
  return window.location.href;
}

function isEmbeddedFrame() {
  try {
    return window.self !== window.top;
  } catch (_) {
    return true;
  }
}

async function init(callbacks = {}) {
  // Redirect 127.0.0.1 -> localhost so Firebase Auth popup origin matches authorized domain
  if (window.location.hostname === '127.0.0.1') {
    const target = new URL(window.location.href);
    target.hostname = 'localhost';
    window.location.replace(target.toString());
    return { redirected: true };
  }

  const res = await fetch('/api/config/firebase');
  if (!res.ok) {
    throw new Error('Could not load app configuration');
  }
  const cfg = await res.json();
  app = initializeApp(cfg);
  auth = getAuth(app);
  db = getFirestore(app, cfg.firestoreDatabaseId);

  authReadyPromise = new Promise((resolve) => {
    let resolved = false;
    onAuthStateChanged(auth, async (user) => {
      currentUser = user;
      if (unsubSaved) { unsubSaved(); unsubSaved = null; }
      if (unsubWallet) { unsubWallet(); unsubWallet = null; }

      if (callbacks.onAuthChange) callbacks.onAuthChange(user);

      if (user) {
        // Bootstrap server-owned wallet (creates with 4 credits if new)
        try {
          const token = await user.getIdToken();
          const meRes = await fetch('/api/me', {
            headers: { Authorization: `Bearer ${token}` }
          });
          if (meRes.ok) {
            const meData = await meRes.json();
            if (callbacks.onWalletChange && meData.wallet) {
              callbacks.onWalletChange(meData.wallet);
            }
          }
        } catch (err) {
          console.warn('Wallet bootstrap warning:', err.message);
        }

        // Real-time saved places owned by current user
        const qSaved = query(
          collection(db, 'savedPlaces'),
          where('ownerId', '==', user.uid)
        );
        unsubSaved = onSnapshot(
          qSaved,
          (snap) => {
            const items = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
            if (callbacks.onSavedChange) callbacks.onSavedChange(items);
          },
          (err) => {
            try { handleFirestoreError(err, OperationType.LIST, 'savedPlaces'); } catch (_) {}
          }
        );

        // Real-time server-owned wallet updates
        unsubWallet = onSnapshot(
          doc(db, 'userWallets', user.uid),
          (snap) => {
            if (snap.exists() && callbacks.onWalletChange) {
              callbacks.onWalletChange(snap.data());
            }
          },
          (err) => {
            try { handleFirestoreError(err, OperationType.GET, `userWallets/${user.uid}`); } catch (_) {}
          }
        );
      } else {
        if (callbacks.onSavedChange) callbacks.onSavedChange([]);
      }

      if (!resolved) { resolved = true; resolve(user); }
    });
  });

  await authReadyPromise;
  return { user: currentUser, embedded: isEmbeddedFrame(), standaloneUrl: getStandaloneUrl() };
}

async function signIn() {
  if (!auth) throw new Error('Authentication not ready');
  const provider = new GoogleAuthProvider();
  try {
    const cred = await signInWithPopup(auth, provider);
    return cred.user;
  } catch (err) {
    const code = err && err.code ? err.code : '';
    if (
      code === 'auth/popup-blocked' ||
      code === 'auth/popup-closed-by-user' ||
      code === 'auth/cancelled-popup-request' ||
      code === 'auth/unauthorized-domain'
    ) {
      const wrapped = new Error(err.message || 'Sign-in popup could not complete');
      wrapped.code = code;
      wrapped.needsStandalone = true;
      wrapped.standaloneUrl = getStandaloneUrl();
      throw wrapped;
    }
    throw err;
  }
}

async function signOut() {
  if (!auth) return;
  await fbSignOut(auth);
}

async function requireUser() {
  if (currentUser) return currentUser;
  return signIn();
}

async function savePlace(district) {
  const user = await requireUser();
  const payload = {
    ownerId: user.uid,
    districtKey: String(district.key || '').slice(0, 160),
    districtName: String(district.name || '').slice(0, 100),
    state: String(district.state || '').slice(0, 100),
    dominant: String(district.dominant || 'Other crops').slice(0, 60),
    gw: Number(district.water && district.water.gw != null ? district.water.gw : 0),
    createdAt: new Date().toISOString()
  };
  try {
    const ref = await addDoc(collection(db, 'savedPlaces'), payload);
    return { id: ref.id, ...payload };
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, 'savedPlaces');
  }
}

async function removeSavedPlace(docId) {
  await requireUser();
  try {
    await deleteDoc(doc(db, 'savedPlaces', docId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `savedPlaces/${docId}`);
  }
}

async function submitCorrection({ districtKey, locationLabel, category, note, lat, lng }) {
  const user = await requireUser();
  const payload = {
    ownerId: user.uid,
    districtKey: String(districtKey || '').slice(0, 160),
    locationLabel: String(locationLabel || '').slice(0, 180),
    category: String(category || 'General').slice(0, 80),
    note: String(note || '').trim().slice(0, 1000),
    lat: Number(lat || 0),
    lng: Number(lng || 0),
    isPublic: true,
    createdAt: new Date().toISOString()
  };
  let docRef;
  try {
    docRef = await addDoc(collection(db, 'corrections'), payload);
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, 'corrections');
  }
  // Reward +1 credit via authenticated server endpoint
  const token = await user.getIdToken();
  const r = await fetch('/api/credits/reward', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`
    },
    body: JSON.stringify({ kind: 'correction', docId: docRef.id })
  });
  const data = r.ok ? await r.json() : null;
  return { id: docRef.id, wallet: data ? data.wallet : null };
}

async function submitCropReport({ parcelId, district, state, districtKey, crop, areaHa }) {
  const user = await requireUser();
  const payload = {
    ownerId: user.uid,
    parcelId: String(parcelId || '').slice(0, 64),
    district: String(district || '').slice(0, 100),
    state: String(state || '').slice(0, 100),
    districtKey: String(districtKey || '').slice(0, 160),
    crop: String(crop || '').slice(0, 80),
    areaHa: Number(areaHa || 0),
    isPublic: true,
    createdAt: new Date().toISOString()
  };
  let docRef;
  try {
    docRef = await addDoc(collection(db, 'cropReports'), payload);
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, 'cropReports');
  }
  const token = await user.getIdToken();
  const r = await fetch('/api/credits/reward', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`
    },
    body: JSON.stringify({ kind: 'crop', docId: docRef.id })
  });
  const data = r.ok ? await r.json() : null;
  return { id: docRef.id, wallet: data ? data.wallet : null };
}

async function consumeCredit() {
  if (!currentUser) return null;
  const token = await currentUser.getIdToken();
  const r = await fetch('/api/credits/consume', {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` }
  });
  if (!r.ok) return null;
  const data = await r.json();
  return data.wallet || null;
}

window.HFN_CLOUD = {
  init,
  signIn,
  signOut,
  requireUser,
  getUser: () => currentUser,
  savePlace,
  removeSavedPlace,
  submitCorrection,
  submitCropReport,
  consumeCredit,
  isEmbeddedFrame,
  getStandaloneUrl
};
