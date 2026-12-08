"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { displayName, useAuth } from "@/lib/auth";
import { createVisitRequest } from "@/lib/data";
import { useI18n } from "@/lib/i18n";
import { addDays, checkVisitDate, dayKey, POLICY, zonedDate } from "@/lib/policy";
import type { Animal, VisitType } from "@/lib/types";
import type { MessageKey } from "@/lib/i18n-messages";
import { LoginPrompt } from "./LoginPrompt";
import { Notice } from "./ui";
import { usePhone, validPhone } from "./usePhone";

export function VisitRequestForm({ animal }: { animal: Animal }) {
  const { t, formatDateTime } = useI18n();
  const { user, profile, isShelter } = useAuth();
  const types = (["adoption", "hosting"] as const).filter((k) => animal.services?.[k]);
  const [type, setType] = useState<VisitType>(types[0]);
  const [day, setDay] = useState("");
  const [time, setTime] = useState("");
  const [phone, setPhone, rememberPhone] = usePhone();
  const [message, setMessage] = useState("");
  const [ack, setAck] = useState(false);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<{ tone: "success" | "error" | "info"; text: string } | null>(null);

  const today = dayKey(new Date());
  const minDay = addDays(today, 1);
  const maxDay = addDays(today, POLICY.visitMaxDaysAhead);

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!user) return;
    const date = zonedDate(day, time);
    const err = checkVisitDate(date);
    if (err)
      return setResult({
        tone: "error",
        text: t(`visit.err.${err}` as MessageKey, {
          h: POLICY.visitMinNoticeHours,
          d: POLICY.visitMaxDaysAhead,
          from: POLICY.visitEarliestHour,
          to: POLICY.visitLatestHour,
        }),
      });
    if (!validPhone(phone)) return setResult({ tone: "error", text: t("visit.err.phone") });
    if (!ack) return setResult({ tone: "error", text: t("visit.err.ack") });
    setBusy(true);
    setResult(null);
    try {
      const r = await createVisitRequest({
        uid: user.uid,
        animal,
        type,
        proposedAt: date,
        userName: displayName(profile, user),
        userEmail: user.email ?? profile?.email ?? "",
        userPhone: phone.trim(),
        userMessage: message.trim(),
      });
      rememberPhone(phone.trim());
      if (r === "already_active") setResult({ tone: "info", text: t("visit.alreadyActive") });
      else {
        setResult({ tone: "success", text: `${t("visit.sent")} (${formatDateTime(date)})` });
        setDay("");
        setTime("");
        setMessage("");
        setAck(false);
      }
    } catch (e) {
      console.error(e);
      setResult({ tone: "error", text: t("common.error") });
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="card space-y-4 p-6" aria-labelledby="visit-title">
      <div>
        <h2 id="visit-title" className="text-xl font-extrabold">
          {t("visit.title")}
        </h2>
        <p className="mt-1 text-sm text-muted">{t("visit.intro")}</p>
      </div>

      {!user ? (
        <LoginPrompt />
      ) : isShelter ? null : (
        <form onSubmit={submit} className="space-y-4" noValidate>
          {types.length > 1 && (
            <fieldset>
              <legend className="label">{t("visit.type")}</legend>
              <div className="flex gap-2">
                {types.map((k) => (
                  <label
                    key={k}
                    className={`flex-1 cursor-pointer rounded-xl border px-4 py-2.5 text-center font-bold transition ${
                      type === k ? "border-brand bg-brand-soft text-brand-dark" : "border-black/10 bg-white"
                    }`}
                  >
                    <input type="radio" name="type" value={k} checked={type === k} onChange={() => setType(k)} className="sr-only" />
                    {t(`service.${k}` as MessageKey)}
                  </label>
                ))}
              </div>
            </fieldset>
          )}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label" htmlFor="visit-day">
                {t("visit.date")}
              </label>
              <input id="visit-day" type="date" required min={minDay} max={maxDay} value={day} onChange={(e) => setDay(e.target.value)} className="field" />
            </div>
            <div>
              <label className="label" htmlFor="visit-time">
                {t("visit.time")}
              </label>
              <input
                id="visit-time"
                type="time"
                required
                step={900}
                min={`${String(POLICY.visitEarliestHour).padStart(2, "0")}:00`}
                max={`${POLICY.visitLatestHour}:00`}
                value={time}
                onChange={(e) => setTime(e.target.value)}
                className="field"
              />
            </div>
          </div>
          <div>
            <label className="label" htmlFor="visit-phone">
              {t("visit.phone")}
            </label>
            <input id="visit-phone" type="tel" autoComplete="tel" required value={phone} onChange={(e) => setPhone(e.target.value)} className="field" />
          </div>
          <div>
            <label className="label" htmlFor="visit-msg">
              {t("visit.message")}
            </label>
            <textarea
              id="visit-msg"
              rows={3}
              maxLength={2000}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder={t("visit.messagePlaceholder")}
              className="field"
            />
          </div>
          <label className="flex items-start gap-3 text-sm">
            <input type="checkbox" checked={ack} onChange={(e) => setAck(e.target.checked)} className="mt-0.5 size-4 accent-brand" />
            <span>{t("visit.ack")}</span>
          </label>
          {result && (
            <Notice tone={result.tone}>
              {result.text}{" "}
              {result.tone !== "error" && (
                <Link href="/cites" className="underline">
                  {t("nav.myAppointments")} →
                </Link>
              )}
            </Notice>
          )}
          <button type="submit" disabled={busy} className="btn-primary w-full">
            {t("visit.submit")}
          </button>
        </form>
      )}
    </section>
  );
}
