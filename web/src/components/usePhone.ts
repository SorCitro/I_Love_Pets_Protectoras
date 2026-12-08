"use client";

import { useState } from "react";

const KEY = "ilpp.phone";

/** Recorda el telèfon de l'últim cop (només en aquest navegador) */
export function usePhone() {
  const [phone, setPhone] = useState(() => (typeof window === "undefined" ? "" : (window.localStorage.getItem(KEY) ?? "")));
  const remember = (p: string) => window.localStorage.setItem(KEY, p);
  return [phone, setPhone, remember] as const;
}

export const validPhone = (p: string) => p.replace(/[^\d+]/g, "").length >= 9;
