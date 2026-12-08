"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { logout, useAuth } from "@/lib/auth";
import { useI18n } from "@/lib/i18n";
import { LOCALES } from "@/lib/i18n-messages";

export function Header() {
  const { t, locale, setLocale } = useI18n();
  const { user, isShelter, loading } = useAuth();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  const links = [
    { href: "/", label: t("nav.animals") },
    ...(user ? [{ href: "/cites", label: t("nav.myAppointments") }] : []),
    ...(isShelter ? [{ href: "/panell", label: t("nav.panel") }] : []),
  ];

  return (
    <header className="sticky top-0 z-30 border-b border-black/5 bg-cream/90 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center gap-4 px-4 py-3 sm:px-6">
        <Link href="/" className="flex shrink-0 items-center" aria-label="I Love Pets Protectores">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/brand/logo.svg" alt="I Love Pets Protectores" className="h-9 w-auto sm:h-10" />
        </Link>

        <nav className="ml-4 hidden items-center gap-1 md:flex">
          {links.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              className={`rounded-full px-3.5 py-2 text-sm font-bold transition ${
                pathname === l.href ? "bg-brand-soft text-brand-dark" : "text-muted hover:text-ink"
              }`}
            >
              {l.label}
            </Link>
          ))}
        </nav>

        <div className="ml-auto flex items-center gap-2">
          <div className="flex rounded-full border border-black/10 bg-white p-0.5 text-xs font-bold" role="group" aria-label={t("lang.label")}>
            {LOCALES.map((l) => (
              <button
                key={l}
                onClick={() => setLocale(l)}
                aria-pressed={locale === l}
                className={`rounded-full px-2.5 py-1 uppercase transition ${locale === l ? "bg-brand text-white" : "text-muted hover:text-ink"}`}
              >
                {l}
              </button>
            ))}
          </div>
          {!loading &&
            (user ? (
              <button onClick={() => void logout()} className="btn-secondary hidden sm:inline-flex">
                {t("nav.logout")}
              </button>
            ) : (
              <Link href="/entra" className="btn-primary hidden sm:inline-flex">
                {t("nav.login")}
              </Link>
            ))}
          <button className="btn-secondary px-3 md:hidden" onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-label="Menú">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
              <path d="M4 7h16M4 12h16M4 17h16" />
            </svg>
          </button>
        </div>
      </div>
      {open && (
        <nav className="border-t border-black/5 px-4 pb-4 md:hidden" onClick={() => setOpen(false)}>
          {links.map((l) => (
            <Link key={l.href} href={l.href} className="block rounded-xl px-3 py-3 font-bold">
              {l.label}
            </Link>
          ))}
          {user ? (
            <button onClick={() => void logout()} className="block w-full rounded-xl px-3 py-3 text-left font-bold text-heart">
              {t("nav.logout")}
            </button>
          ) : (
            <Link href="/entra" className="block rounded-xl px-3 py-3 font-bold text-brand-dark">
              {t("nav.login")}
            </Link>
          )}
        </nav>
      )}
    </header>
  );
}
