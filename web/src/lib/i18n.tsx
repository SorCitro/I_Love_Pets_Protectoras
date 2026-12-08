"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useSyncExternalStore, type ReactNode } from "react";
import { LOCALES, messages, type Locale, type MessageKey } from "./i18n-messages";
import { POLICY } from "./policy";

type Vars = Record<string, string | number>;

interface I18n {
  locale: Locale;
  setLocale: (l: Locale) => void;
  t: (key: MessageKey, vars?: Vars) => string;
  formatDateTime: (d: Date) => string;
  formatDate: (d: Date) => string;
  formatTime: (d: Date) => string;
}

const Ctx = createContext<I18n | null>(null);
const STORAGE_KEY = "ilpp.locale";

// L'idioma triat es guarda al navegador; per defecte, català.
const listeners = new Set<() => void>();
function subscribe(fn: () => void) {
  listeners.add(fn);
  window.addEventListener("storage", fn);
  return () => {
    listeners.delete(fn);
    window.removeEventListener("storage", fn);
  };
}
function readLocale(): Locale {
  const saved = window.localStorage.getItem(STORAGE_KEY) as Locale | null;
  return saved && LOCALES.includes(saved) ? saved : "ca";
}

export function I18nProvider({ children }: { children: ReactNode }) {
  const locale = useSyncExternalStore(subscribe, readLocale, () => "ca" as Locale);

  useEffect(() => {
    document.documentElement.lang = locale;
  }, [locale]);

  const setLocale = useCallback((l: Locale) => {
    window.localStorage.setItem(STORAGE_KEY, l);
    listeners.forEach((fn) => fn());
  }, []);

  const value = useMemo<I18n>(() => {
    const tag = locale === "ca" ? "ca-ES" : "es-ES";
    const dt = new Intl.DateTimeFormat(tag, { dateStyle: "full", timeStyle: "short", timeZone: POLICY.timeZone });
    const d = new Intl.DateTimeFormat(tag, { weekday: "long", day: "numeric", month: "long", timeZone: POLICY.timeZone });
    const tm = new Intl.DateTimeFormat(tag, { hour: "2-digit", minute: "2-digit", timeZone: POLICY.timeZone });
    return {
      locale,
      setLocale,
      t: (key, vars) => {
        let s: string = messages[locale][key] ?? messages.ca[key] ?? key;
        if (vars) for (const [k, v] of Object.entries(vars)) s = s.replaceAll(`{${k}}`, String(v));
        return s;
      },
      formatDateTime: (x) => dt.format(x),
      formatDate: (x) => d.format(x),
      formatTime: (x) => tm.format(x),
    };
  }, [locale, setLocale]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useI18n() {
  const v = useContext(Ctx);
  if (!v) throw new Error("useI18n fora de I18nProvider");
  return v;
}
