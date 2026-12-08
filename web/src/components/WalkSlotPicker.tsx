"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { displayName, useAuth } from "@/lib/auth";
import { bookSlot, listAnimalOpenSlots } from "@/lib/data";
import { useI18n } from "@/lib/i18n";
import { dayKey, isSlotBookable, POLICY } from "@/lib/policy";
import type { Animal, WalkSlot } from "@/lib/types";
import { LoginPrompt } from "./LoginPrompt";
import { Notice } from "./ui";
import { usePhone, validPhone } from "./usePhone";

export function WalkSlotPicker({ animal }: { animal: Animal }) {
  const { t, formatDate, formatTime, formatDateTime } = useI18n();
  const { user, profile, isShelter } = useAuth();
  const [slots, setSlots] = useState<WalkSlot[] | null>(null);
  const [selected, setSelected] = useState<WalkSlot | null>(null);
  const [phone, setPhone, rememberPhone, reloadPhone] = usePhone();
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<{ tone: "success" | "error" | "info"; text: string } | null>(null);

  const load = useCallback(() => {
    listAnimalOpenSlots(animal.id)
      .then((s) => setSlots(s.filter((x) => isSlotBookable(x.startAt.toDate()))))
      .catch(() => setSlots([]));
  }, [animal.id]);
  useEffect(load, [load]);

  const byDay = useMemo(() => {
    const m = new Map<string, WalkSlot[]>();
    for (const s of slots ?? []) {
      const k = dayKey(s.startAt.toDate());
      m.set(k, [...(m.get(k) ?? []), s]);
    }
    return [...m.entries()];
  }, [slots]);

  async function confirm() {
    if (!user || !selected) return;
    if (!validPhone(phone)) return setResult({ tone: "error", text: t("visit.err.phone") });
    setBusy(true);
    setResult(null);
    try {
      const r = await bookSlot({
        uid: user.uid,
        slotId: selected.id,
        animalName: animal.name ?? "",
        userName: displayName(profile, user),
        userEmail: user.email ?? "",
        userPhone: phone.trim(),
      });
      rememberPhone(phone.trim());
      if (r === "ok") setResult({ tone: "success", text: `${t("walk.booked")} (${formatDateTime(selected.startAt.toDate())})` });
      else if (r === "limit") setResult({ tone: "info", text: t("walk.limit", { n: POLICY.walkMaxActivePerUser }) });
      else setResult({ tone: "error", text: t("walk.taken") });
      setSelected(null);
      load();
    } catch (e) {
      console.error(e);
      setResult({ tone: "error", text: t("common.error") });
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="card space-y-4 p-6" aria-labelledby="walk-title">
      <div>
        <h2 id="walk-title" className="text-xl font-extrabold">
          {t("walk.title")}
        </h2>
        <p className="mt-1 text-sm text-muted">{t("walk.intro")}</p>
      </div>

      {slots === null ? null : slots.length === 0 ? (
        <p className="rounded-2xl bg-cream px-4 py-3 text-sm text-muted">{t("walk.none")}</p>
      ) : (
        <div className="max-h-96 space-y-4 overflow-y-auto pr-1">
          {byDay.map(([day, list]) => (
            <div key={day}>
              <p className="mb-2 text-sm font-bold first-letter:uppercase">{formatDate(list[0].startAt.toDate())}</p>
              <div className="flex flex-wrap gap-2">
                {list.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    disabled={!user || isShelter}
                    onClick={() => (setSelected(s), setResult(null), reloadPhone())}
                    aria-pressed={selected?.id === s.id}
                    className={`rounded-xl border px-3 py-2 text-sm font-bold transition disabled:cursor-default ${
                      selected?.id === s.id ? "border-brand bg-brand text-white" : "border-black/10 bg-white hover:border-brand"
                    }`}
                  >
                    {formatTime(s.startAt.toDate())}–{formatTime(s.endAt.toDate())}
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {!user && slots && slots.length > 0 && <LoginPrompt />}

      {selected && (
        <div className="space-y-3 rounded-2xl bg-brand-soft p-4">
          <p className="font-bold text-brand-dark">
            {t("walk.confirmTitle")} {formatDateTime(selected.startAt.toDate())}
          </p>
          <div>
            <label className="label" htmlFor="walk-phone">
              {t("visit.phone")}
            </label>
            <input id="walk-phone" type="tel" autoComplete="tel" value={phone} onChange={(e) => setPhone(e.target.value)} className="field" />
          </div>
          <p className="text-xs text-muted">{t("walk.firstTime")}</p>
          <div className="flex gap-2">
            <button onClick={confirm} disabled={busy} className="btn-primary flex-1">
              {t("walk.confirm")}
            </button>
            <button onClick={() => setSelected(null)} className="btn-secondary">
              {t("common.cancel")}
            </button>
          </div>
        </div>
      )}

      {result && (
        <Notice tone={result.tone}>
          {result.text}{" "}
          {result.tone === "success" && (
            <Link href="/cites" className="underline">
              {t("nav.myAppointments")} →
            </Link>
          )}
        </Notice>
      )}
    </section>
  );
}
