import { getApps, initializeApp } from "firebase/app";
import { browserLocalPersistence, connectAuthEmulator, indexedDBLocalPersistence, initializeAuth, type Auth } from "firebase/auth";

/**
 * The connection to Firebase, used only by accounts and Rooms.
 * These values are meant to be public. What people can see is decided by the
 * project's own rules, so a service account key must never be put here.
 */
const config = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
};

/** Whether the settings are filled in. */
export const accountsConnected = Object.values(config).every(Boolean);

/** The Realtime Database, which carries pointers and drags in Rooms. Without it Rooms still work, a little less smoothly. */
const databaseURL = process.env.NEXT_PUBLIC_FIREBASE_DATABASE_URL?.trim();
export const liveConfigured = Boolean(databaseURL);

/** For tests only: "1" uses Firebase's emulators on this computer instead of the real project. */
export const usingEmulators = process.env.NEXT_PUBLIC_FIREBASE_EMULATORS === "1";
export const firebaseApp = () => getApps()[0] ?? initializeApp({ ...config, ...(databaseURL && { databaseURL }) });

let auth: Auth | undefined;

/** Null when the settings are missing, so the rest of VOW still works. Only call this in the browser. */
export function getAccounts(): Auth | null {
  if (!accountsConnected) return null;
  if (!auth) {
    // Keeps people logged in after they close the browser.
    auth = initializeAuth(firebaseApp(), { persistence: [indexedDBLocalPersistence, browserLocalPersistence] });
    if (usingEmulators) connectAuthEmulator(auth, "http://127.0.0.1:9099", { disableWarnings: true });
  }
  return auth;
}
