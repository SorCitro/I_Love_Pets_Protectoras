"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import {
  createUserWithEmailAndPassword,
  GoogleAuthProvider,
  onAuthStateChanged,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  type User,
} from "firebase/auth";
import { doc, getDoc, setDoc, writeBatch } from "firebase/firestore";
import { auth, db } from "./firebase";
import type { AnimalShelter, UserProfile } from "./types";

interface AuthState {
  loading: boolean;
  user: User | null;
  profile: UserProfile | null;
  isShelter: boolean;
  refreshProfile: () => Promise<void>;
}

const Ctx = createContext<AuthState | null>(null);

async function loadProfile(u: User): Promise<UserProfile> {
  const snap = await getDoc(doc(db, "users", u.uid));
  if (snap.exists()) return { id: u.uid, ...(snap.data() as Omit<UserProfile, "id">) };
  // Compte nou (p. ex. primer accés amb Google): creem el perfil amb el mateix format que l'app.
  const [name, ...rest] = (u.displayName ?? "").split(" ");
  const profile = { name: name ?? "", surname: rest.join(" "), email: u.email ?? "", photoUrl: u.photoURL ?? "", isAnimalShelter: false };
  await setDoc(doc(db, "users", u.uid), profile);
  return { id: u.uid, ...profile };
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<Omit<AuthState, "refreshProfile">>({ loading: true, user: null, profile: null, isShelter: false });

  const refresh = async (u: User | null) => {
    if (!u) return setState({ loading: false, user: null, profile: null, isShelter: false });
    try {
      const profile = await loadProfile(u);
      setState({ loading: false, user: u, profile, isShelter: Boolean(profile.isAnimalShelter) });
    } catch (e) {
      console.error(e);
      setState({ loading: false, user: u, profile: null, isShelter: false });
    }
  };

  useEffect(() => onAuthStateChanged(auth, (u) => void refresh(u)), []);

  return <Ctx.Provider value={{ ...state, refreshProfile: () => refresh(auth.currentUser) }}>{children}</Ctx.Provider>;
}

export function useAuth() {
  const v = useContext(Ctx);
  if (!v) throw new Error("useAuth fora de AuthProvider");
  return v;
}

export function displayName(p: UserProfile | null, u: User | null): string {
  const full = [p?.name, p?.surname].filter(Boolean).join(" ").trim();
  return full || u?.displayName || u?.email || "";
}

/* ---------- Accions ---------- */

export const login = (email: string, password: string) => signInWithEmailAndPassword(auth, email, password);
export const loginWithGoogle = () => signInWithPopup(auth, new GoogleAuthProvider());
export const logout = () => signOut(auth);
export const resetPassword = (email: string) => sendPasswordResetEmail(auth, email);

export async function signupPerson(data: { email: string; password: string; name: string; surname: string }) {
  const cred = await createUserWithEmailAndPassword(auth, data.email, data.password);
  await setDoc(doc(db, "users", cred.user.uid), {
    name: data.name,
    surname: data.surname,
    email: data.email,
    photoUrl: "",
    isAnimalShelter: false,
  });
  return cred.user;
}

/** Igual que a l'app: el document de la protectora té el mateix id que l'usuari. */
export async function signupShelter(data: {
  email: string;
  password: string;
  name: string;
  phone: string;
  address: string;
  city: string;
  postalCode: string;
}) {
  const cred = await createUserWithEmailAndPassword(auth, data.email, data.password);
  const uid = cred.user.uid;
  const batch = writeBatch(db);
  batch.set(doc(db, "users", uid), { name: data.name, surname: "", email: data.email, photoUrl: "", isAnimalShelter: true });
  const shelter: Omit<AnimalShelter, "id"> = {
    name: data.name,
    email: data.email,
    phone: data.phone,
    imageUrl: "",
    address: { address: data.address, city: data.city, postalCode: data.postalCode },
  };
  batch.set(doc(db, "animal_shelters", uid), shelter);
  await batch.commit();
  return cred.user;
}

export function authErrorKey(e: unknown) {
  const code = (e as { code?: string })?.code ?? "";
  if (["auth/invalid-credential", "auth/wrong-password", "auth/user-not-found", "auth/invalid-email"].includes(code))
    return "auth.err.credentials" as const;
  if (code === "auth/email-already-in-use") return "auth.err.emailInUse" as const;
  if (code === "auth/weak-password") return "auth.err.weakPassword" as const;
  return "auth.err.generic" as const;
}
