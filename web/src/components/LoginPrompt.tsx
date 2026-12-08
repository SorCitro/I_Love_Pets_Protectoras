"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useI18n } from "@/lib/i18n";

export function LoginPrompt({ text }: { text?: string }) {
  const { t } = useI18n();
  const pathname = usePathname();
  const next = encodeURIComponent(pathname);
  return (
    <div className="space-y-3 rounded-2xl bg-brand-soft p-4 text-center">
      <p className="font-semibold text-brand-dark">{text ?? t("auth.loginToContinue")}</p>
      <div className="flex flex-wrap justify-center gap-2">
        <Link href={`/entra?next=${next}`} className="btn-primary">
          {t("nav.login")}
        </Link>
        <Link href={`/registre?next=${next}`} className="btn-secondary">
          {t("nav.signup")}
        </Link>
      </div>
    </div>
  );
}
