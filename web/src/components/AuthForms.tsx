"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { authErrorKey, login, loginWithGoogle, resetPassword, signupPerson, signupShelter, useAuth } from "@/lib/auth";
import { useI18n } from "@/lib/i18n";
import type { MessageKey } from "@/lib/i18n-messages";
import { Notice } from "./ui";

/** Només deixem tornar a rutes internes */
function useNext() {
  const sp = useSearchParams();
  const n = sp.get("next");
  return n && n.startsWith("/") && !n.startsWith("//") ? n : null;
}

function useRedirectWhenLoggedIn(fallback: string) {
  const { user, loading, isShelter } = useAuth();
  const router = useRouter();
  const next = useNext();
  useEffect(() => {
    if (!loading && user) router.replace(next ?? (isShelter ? "/panell" : fallback));
  }, [loading, user, isShelter, next, fallback, router]);
}

function Shell({ title, children, footer }: { title: string; children: ReactNode; footer?: ReactNode }) {
  return (
    <div className="mx-auto max-w-md">
      <div className="card space-y-5 p-6 sm:p-8">
        <h1 className="text-2xl font-extrabold">{title}</h1>
        {children}
      </div>
      {footer && <div className="mt-4 space-y-1 text-center text-sm text-muted">{footer}</div>}
    </div>
  );
}

function Field(props: { id: string; label: string; type?: string; value: string; onChange: (v: string) => void; autoComplete?: string; required?: boolean }) {
  return (
    <div>
      <label htmlFor={props.id} className="label">
        {props.label}
      </label>
      <input
        id={props.id}
        type={props.type ?? "text"}
        value={props.value}
        required={props.required ?? true}
        autoComplete={props.autoComplete}
        onChange={(e) => props.onChange(e.target.value)}
        className="field"
      />
    </div>
  );
}

function GoogleButton({ onError }: { onError: (k: MessageKey) => void }) {
  const { t } = useI18n();
  return (
    <>
      <button type="button" className="btn-secondary w-full" onClick={() => loginWithGoogle().catch((e) => onError(authErrorKey(e)))}>
        <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden>
          <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" />
          <path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
          <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z" />
          <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" />
        </svg>
        {t("auth.google")}
      </button>
      <div className="flex items-center gap-3 text-xs font-bold uppercase text-muted">
        <span className="h-px flex-1 bg-black/10" />
        {t("auth.or")}
        <span className="h-px flex-1 bg-black/10" />
      </div>
    </>
  );
}

export function LoginForm() {
  const { t } = useI18n();
  const next = useNext();
  useRedirectWhenLoggedIn("/");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [err, setErr] = useState<MessageKey | null>(null);
  const [info, setInfo] = useState<MessageKey | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setErr(null);
    try {
      await login(email.trim(), password);
    } catch (e) {
      setErr(authErrorKey(e));
    } finally {
      setBusy(false);
    }
  }

  const q = next ? `?next=${encodeURIComponent(next)}` : "";
  return (
    <Shell
      title={t("auth.login.title")}
      footer={
        <>
          <p>
            {t("auth.noAccount")}{" "}
            <Link href={`/registre${q}`} className="font-bold text-brand-dark underline">
              {t("nav.signup")}
            </Link>
          </p>
          <p>
            {t("auth.isShelter")}{" "}
            <Link href="/registre-protectora" className="font-bold text-brand-dark underline">
              {t("auth.shelterSignup.title")}
            </Link>
          </p>
        </>
      }
    >
      <GoogleButton onError={setErr} />
      <form onSubmit={submit} className="space-y-4">
        <Field id="email" label={t("auth.email")} type="email" autoComplete="email" value={email} onChange={setEmail} />
        <Field id="password" label={t("auth.password")} type="password" autoComplete="current-password" value={password} onChange={setPassword} />
        {err && <Notice tone="error">{t(err)}</Notice>}
        {info && <Notice tone="success">{t(info)}</Notice>}
        <button type="submit" disabled={busy} className="btn-primary w-full">
          {t("auth.submitLogin")}
        </button>
        <button
          type="button"
          className="w-full text-sm font-semibold text-muted underline"
          onClick={() =>
            email
              ? resetPassword(email.trim())
                  .then(() => setInfo("auth.resetSent"))
                  .catch((e) => setErr(authErrorKey(e)))
              : document.getElementById("email")?.focus()
          }
        >
          {t("auth.forgot")}
        </button>
      </form>
    </Shell>
  );
}

export function SignupForm() {
  const { t } = useI18n();
  const next = useNext();
  useRedirectWhenLoggedIn("/");
  const [f, setF] = useState({ name: "", surname: "", email: "", password: "" });
  const [err, setErr] = useState<MessageKey | null>(null);
  const [busy, setBusy] = useState(false);
  const set = (k: keyof typeof f) => (v: string) => setF((p) => ({ ...p, [k]: v }));

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setErr(null);
    try {
      await signupPerson({ ...f, email: f.email.trim(), name: f.name.trim(), surname: f.surname.trim() });
    } catch (e) {
      setErr(authErrorKey(e));
      setBusy(false);
    }
  }

  return (
    <Shell
      title={t("auth.signup.title")}
      footer={
        <p>
          {t("auth.haveAccount")}{" "}
          <Link href={`/entra${next ? `?next=${encodeURIComponent(next)}` : ""}`} className="font-bold text-brand-dark underline">
            {t("nav.login")}
          </Link>
        </p>
      }
    >
      <Link
        href="/registre-protectora"
        className="flex items-center justify-between gap-3 rounded-2xl border border-brand/20 bg-brand-soft px-4 py-3 transition hover:border-brand"
      >
        <span>
          <span className="block font-extrabold text-brand-dark">{t("auth.iAmShelter")}</span>
          <span className="block text-sm text-muted">{t("auth.iAmShelterHint")}</span>
        </span>
        <span aria-hidden className="text-xl text-brand-dark">→</span>
      </Link>
      <GoogleButton onError={setErr} />
      <form onSubmit={submit} className="space-y-4">
        <div className="grid grid-cols-2 gap-3">
          <Field id="name" label={t("auth.name")} autoComplete="given-name" value={f.name} onChange={set("name")} />
          <Field id="surname" label={t("auth.surname")} autoComplete="family-name" value={f.surname} onChange={set("surname")} />
        </div>
        <Field id="email" label={t("auth.email")} type="email" autoComplete="email" value={f.email} onChange={set("email")} />
        <Field id="password" label={t("auth.password")} type="password" autoComplete="new-password" value={f.password} onChange={set("password")} />
        <p className="text-xs text-muted">{t("auth.privacy")}</p>
        {err && <Notice tone="error">{t(err)}</Notice>}
        <button type="submit" disabled={busy} className="btn-primary w-full">
          {t("auth.submitSignup")}
        </button>
      </form>
    </Shell>
  );
}

export function ShelterSignupForm() {
  const { t } = useI18n();
  useRedirectWhenLoggedIn("/panell");
  const [f, setF] = useState({ name: "", email: "", password: "", phone: "", address: "", city: "", postalCode: "" });
  const [err, setErr] = useState<MessageKey | null>(null);
  const [busy, setBusy] = useState(false);
  const set = (k: keyof typeof f) => (v: string) => setF((p) => ({ ...p, [k]: v }));
  const { refreshProfile } = useAuth();

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setErr(null);
    try {
      await signupShelter({ ...f, email: f.email.trim(), name: f.name.trim() });
      await refreshProfile();
    } catch (e) {
      setErr(authErrorKey(e));
      setBusy(false);
    }
  }

  return (
    <Shell title={t("auth.shelterSignup.title")}>
      <form onSubmit={submit} className="space-y-4">
        <Field id="name" label={t("auth.shelterName")} autoComplete="organization" value={f.name} onChange={set("name")} />
        <Field id="email" label={t("auth.email")} type="email" autoComplete="email" value={f.email} onChange={set("email")} />
        <Field id="password" label={t("auth.password")} type="password" autoComplete="new-password" value={f.password} onChange={set("password")} />
        <Field id="phone" label={t("auth.phone")} type="tel" autoComplete="tel" value={f.phone} onChange={set("phone")} />
        <Field id="address" label={t("auth.address")} autoComplete="street-address" value={f.address} onChange={set("address")} />
        <div className="grid grid-cols-[1fr_8rem] gap-3">
          <Field id="city" label={t("auth.city")} autoComplete="address-level2" value={f.city} onChange={set("city")} />
          <Field id="cp" label={t("auth.postalCode")} autoComplete="postal-code" value={f.postalCode} onChange={set("postalCode")} />
        </div>
        {err && <Notice tone="error">{t(err)}</Notice>}
        <button type="submit" disabled={busy} className="btn-primary w-full">
          {t("auth.submitSignup")}
        </button>
      </form>
    </Shell>
  );
}
