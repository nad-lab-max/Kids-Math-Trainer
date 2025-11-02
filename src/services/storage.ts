import { initializeApp, FirebaseApp } from 'firebase/app';
import {
  getFirestore,
  Firestore,
  doc,
  getDoc,
  setDoc,
} from 'firebase/firestore';
import { SaveState } from '../types';

// ================================
// 1) Helpers & constants
// ================================

// Clé locale par joueur
const STORAGE_KEY_PREFIX = 'fsrs-profile-';

// Pseudo -> id stable (supprime accents, espaces, ponctuation)
export function sanitizePlayerName(name: string): string {
  return name
    .normalize('NFD') // décompose les accents
    .replace(/\p{Diacritic}/gu, '') // retire les diacritiques (é -> e)
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_') // remplace tout ce qui n’est pas alphanum par _
    .replace(/^_+|_+$/g, ''); // retire les _ en début/fin
}

// Throttle cloud writes (évite "Write stream exhausted")
const CLOUD_SAVE_INTERVAL_MS = 10_000; // 10s
let lastCloudSaveMs = 0;
let pendingState: { pid: string; state: SaveState } | null = null;
let pendingTimer: ReturnType<typeof setTimeout> | null = null;

// ================================
// 2) Firebase init (cloud)
// ================================

// Lis d'abord les variables d'env Vite si dispo, sinon garde ta config actuelle.
// (Tu peux ensuite supprimer les valeurs en dur si tu passes tout en .env)
const firebaseConfig = {
  apiKey:
    (import.meta as any)?.env?.VITE_FIREBASE_API_KEY ??
    'AIzaSyAnBI0orRcvVZ7s0wqkRUtEpPfllZkXNaU',
  authDomain:
    (import.meta as any)?.env?.VITE_FIREBASE_AUTH_DOMAIN ??
    'calcul-mental-a.firebaseapp.com',
  projectId:
    (import.meta as any)?.env?.VITE_FIREBASE_PROJECT_ID ?? 'calcul-mental-a',
  storageBucket:
    (import.meta as any)?.env?.VITE_FIREBASE_STORAGE_BUCKET ??
    'calcul-mental-a.firebasestorage.app',
  messagingSenderId:
    (import.meta as any)?.env?.VITE_FIREBASE_MESSAGING_SENDER_ID ??
    '900334267005',
  appId:
    (import.meta as any)?.env?.VITE_FIREBASE_APP_ID ??
    '1:900334267005:web:31edb75c75c87cf596df14',
};

let _db: Firestore | null = null;

function hasMinimalFirebaseConfig(cfg: typeof firebaseConfig): boolean {
  return Boolean(cfg?.projectId && cfg?.apiKey);
}

function getDb(): Firestore | null {
  if (_db !== null) return _db;

  try {
    if (!hasMinimalFirebaseConfig(firebaseConfig)) {
      console.warn(
        '[storage] Firebase config missing. Cloud disabled, using local only.'
      );
      _db = null;
      return null;
    }
    const app: FirebaseApp = initializeApp(firebaseConfig);
    _db = getFirestore(app);
    return _db;
  } catch (err) {
    console.warn('[storage] Firebase init failed, using local only.', err);
    _db = null;
    return null;
  }
}

// ================================
// 3) LOAD profile (cloud -> sinon local)
// ================================
export async function loadProfile(
  playerName: string
): Promise<SaveState | null> {
  const pid = sanitizePlayerName(playerName);

  const db = getDb();
  if (db) {
    try {
      const ref = doc(db, 'players', pid);
      const snap = await getDoc(ref);
      console.log(
        '[storage] loadProfile cloud try',
        pid,
        'exists=',
        snap.exists()
      );
      if (snap.exists()) {
        console.log('[storage] loadProfile cloud ok');
        return snap.data() as SaveState;
      }
    } catch (err) {
      console.warn('[storage] loadProfile cloud failed, fallback local', err);
    }
  }

  const localRaw = localStorage.getItem(STORAGE_KEY_PREFIX + pid);
  if (localRaw) {
    try {
      const data = JSON.parse(localRaw) as SaveState;
      console.log('[storage] loadProfile local ok', pid);
      return data;
    } catch {
      console.warn('[storage] loadProfile local parse error', pid);
      return null;
    }
  }

  console.log('[storage] loadProfile none', pid);
  return null;
}

// ================================
// 4) SAVE profile (local immédiat + cloud throttlé)
// ================================

/**
 * Sauvegarde l'état du joueur.
 * - Toujours en local immédiatement (localStorage)
 * - Cloud Firestore throttlé (au plus 1 écriture / CLOUD_SAVE_INTERVAL_MS)
 * - Si `immediate === true`, tente une écriture cloud immédiate
 */
export async function saveProfile(
  playerName: string,
  state: SaveState,
  options?: { immediate?: boolean }
): Promise<void> {
  const pid = sanitizePlayerName(playerName);

  // 1) Local immédiat
  try {
    localStorage.setItem(STORAGE_KEY_PREFIX + pid, JSON.stringify(state));
  } catch (e) {
    console.warn('[storage] saveProfile local failed', e);
  }

  // 2) Cloud throttlé (ou immédiat si demandé)
  const db = getDb();
  if (!db) return;

  const now = Date.now();
  const elapsed = now - lastCloudSaveMs;

  const doCloudSave = async (retry = false) => {
    const db2 = getDb();
    if (!db2) return;

    const item = pendingState;
    pendingState = null;
    if (pendingTimer) {
      clearTimeout(pendingTimer);
      pendingTimer = null;
    }
    if (!item) return;

    try {
      const ref = doc(db2, 'players', item.pid);
      await setDoc(ref, item.state);
      lastCloudSaveMs = Date.now();
      // console.log('[storage] saveProfile cloud ok', item.pid);
    } catch (err) {
      console.warn('[storage] saveProfile cloud failed', err);
      // petit retry après 2s en cas d’échec réseau ponctuel
      if (!retry) {
        setTimeout(() => doCloudSave(true), 2000);
      }
    }
  };

  // Alimente l’état en attente
  pendingState = { pid, state };

  // écriture immédiate si demandée OU si l’intervalle est écoulé
  if (options?.immediate || elapsed >= CLOUD_SAVE_INTERVAL_MS) {
    if (pendingTimer) {
      clearTimeout(pendingTimer);
      pendingTimer = null;
    }
    await doCloudSave();
    return;
  }

  // sinon, (re)programme une seule écriture quand l’intervalle sera écoulé
  if (pendingTimer) clearTimeout(pendingTimer);
  const delay = Math.max(0, CLOUD_SAVE_INTERVAL_MS - elapsed);
  pendingTimer = setTimeout(doCloudSave, delay);
}

// ================================
// 5) Flush best-effort (à la fermeture d’onglet)
// ================================

export async function flushPendingSaves(): Promise<void> {
  if (!pendingState) return;
  const db = getDb();
  if (!db) return;

  try {
    const { pid, state } = pendingState;
    const ref = doc(db, 'players', pid);
    await setDoc(ref, state);
    lastCloudSaveMs = Date.now();
    pendingState = null;
    if (pendingTimer) {
      clearTimeout(pendingTimer);
      pendingTimer = null;
    }
    console.log('[storage] flushPendingSaves cloud ok', pid);
  } catch (err) {
    console.warn('[storage] flushPendingSaves failed', err);
  }
}
