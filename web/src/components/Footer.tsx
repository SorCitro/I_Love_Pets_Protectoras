"use client";

import { useI18n } from "@/lib/i18n";

export function Footer() {
  const { t } = useI18n();
  return (
    <footer className="mt-12 border-t border-black/5 py-8 text-center text-sm text-muted">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/brand/logo_heart.svg" alt="" className="mx-auto mb-2 h-6 w-auto opacity-80" />
      {t("footer.text")}
    </footer>
  );
}
