"use client";

import { firebaseConfigured } from "@/lib/firebase";
import { useI18n } from "@/lib/i18n";

export function ConfigWarning() {
  const { t } = useI18n();
  if (firebaseConfigured || process.env.NEXT_PUBLIC_USE_FIREBASE_EMULATORS === "true") return null;
  return <div className="bg-amber-100 px-4 py-2 text-center text-sm text-amber-900">{t("config.missing")}</div>;
}
