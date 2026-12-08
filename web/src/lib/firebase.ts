import { getApp, getApps, initializeApp, type FirebaseOptions } from "firebase/app";
import { connectAuthEmulator, getAuth } from "firebase/auth";
import { connectFirestoreEmulator, getFirestore } from "firebase/firestore";
import { connectStorageEmulator, getStorage } from "firebase/storage";

/**
 * Configuració del projecte Firebase existent (el mateix que fa servir l'app Android).
 * Els valors surten de "Configuració del projecte > Les teves apps > App web" a la
 * consola de Firebase i es posen com a variables d'entorn a Vercel.
 */
const config: FirebaseOptions = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID ?? "ilpp-f1aa4",
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
};

export const firebaseConfigured = Boolean(config.apiKey && config.appId);

const useEmulators = process.env.NEXT_PUBLIC_USE_FIREBASE_EMULATORS === "true";

export const app = getApps().length
  ? getApp()
  : // Sense configuració fem servir un valor de mostra perquè la web compili i mostri l'avís
    initializeApp({ ...config, apiKey: config.apiKey || "missing-config" });

export const auth = getAuth(app);
export const db = getFirestore(app);
export const storage = getStorage(app);

declare global {
  var __ilppEmulatorsConnected: boolean | undefined;
}

if (useEmulators && typeof window !== "undefined" && !globalThis.__ilppEmulatorsConnected) {
  globalThis.__ilppEmulatorsConnected = true;
  connectAuthEmulator(auth, "http://127.0.0.1:9099", { disableWarnings: true });
  connectFirestoreEmulator(db, "127.0.0.1", 8080);
  connectStorageEmulator(storage, "127.0.0.1", 9199);
}
