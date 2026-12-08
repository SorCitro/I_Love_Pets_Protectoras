"use client";

import { useState } from "react";

const KEY = "ilpp.phone";

/** Recorda el telèfon de l'últim cop (només en aquest navegador) */
export function usePhone() {
  const [phone, setPhone] = useState(() => (typeof window === "undefined" ? "" : (window.localStorage.getItem(KEY) ?? "")));
  const remember = (p: string) => window.localStorage.setItem(KEY, p);
  /** Torna a llegir el valor desat (p. ex. si s'ha desat des d'un altre formulari de la pàgina) */
  const reload = () => setPhone((cur) => cur || (window.localStorage.getItem(KEY) ?? ""));
  return [phone, setPhone, remember, reload] as const;
}

export const validPhone = (p: string) => p.replace(/[^\d+]/g, "").length >= 9;
