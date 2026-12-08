"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import {
  listShelterVisits,
  shelterCancelsVisit,
  shelterConfirmsVisit,
  shelterDeclinesVisit,
  shelterProposesVisit,
} from "@/lib/data";
import { useI18n } from "@/lib/i18n";
import { useNow } from "@/lib/useNow";
import { addDays, dayKey, zonedDate } from "@/lib/policy";
import type { VisitRequest } from "@/lib/types";
import type { MessageKey } from "@/lib/i18n-messages";
import { Notice, Spinner, StatusChip } from "../ui";

const when = (v: VisitRequest) => (v.scheduledAt ?? v.shelterProposedAt ?? v.proposedAt).toMillis();

export function PanelVisits({ shelterId }: { shelterId: string }) {
  const { t } = useI18n();
  const [list, setList] = useState<VisitRequest[] | null>(null);
  const [error, setError] = useState(false);
  const now = useNow();
  const load = useCallback(() => {
    listShelterVisits(shelterId).then(setList).catch((e) => (console.error(e), setError(true)));
  }, [shelterId]);
  useEffect(load, [load]);

  if (error) return <Notice tone="error">{t("common.error")}</Notice>;
  if (!list) return <Spinner />;
  if (list.length === 0) return <p className="text-muted">{t("panel.visits.none")}</p>;

  const pending = list.filter((v) => v.status === "pending" || v.status === "counter_proposed").sort((a, b) => when(a) - when(b));
  const upcoming = list.filter((v) => v.status === "confirmed" && when(v) > now - 3600e3).sort((a, b) => when(a) - when(b));
  const other = list.filter((v) => !pending.includes(v) && !upcoming.includes(v)).sort((a, b) => when(b) - when(a));

  return (
    <div className="space-y-8">
      {[
        ["panel.visits.pending", pending],
        ["panel.visits.upcoming", upcoming],
        ["panel.visits.other", other],
      ].map(([k, items]) =>
        (items as VisitRequest[]).length ? (
          <section key={k as string} className="space-y-3">
            <h2 className="text-lg font-extrabold">
              {t(k as MessageKey)} <span className="text-muted">({(items as VisitRequest[]).length})</span>
            </h2>
            {(items as VisitRequest[]).map((v) => (
              <VisitRow key={v.id} v={v} onChange={load} />
            ))}
          </section>
        ) : null,
      )}
    </div>
  );
}

type Mode = null | "propose" | "decline" | "confirm" | "cancel";

function VisitRow({ v, onChange }: { v: VisitRequest; onChange: () => void }) {
  const { t, formatDateTime } = useI18n();
  const [mode, setMode] = useState<Mode>(null);
  const [msg, setMsg] = useState("");
  const [day, setDay] = useState(dayKey(v.proposedAt.toDate()));
  const [time, setTime] = useState("");
  const [busy, setBusy] = useState(false);
  const now = useNow();

  async function send() {
    setBusy(true);
    try {
      if (mode === "confirm") await shelterConfirmsVisit(v, msg.trim());
      if (mode === "decline") await shelterDeclinesVisit(v, msg.trim());
      if (mode === "cancel") await shelterCancelsVisit(v, msg.trim());
      if (mode === "propose") {
        const d = zonedDate(day, time);
        if (Number.isNaN(d.getTime()) || d.getTime() < Date.now()) throw new Error("bad date");
        await shelterProposesVisit(v, d, msg.trim());
      }
      setMode(null);
      setMsg("");
      onChange();
    } catch (e) {
      console.error(e);
      alert(t("common.error"));
    } finally {
      setBusy(false);
    }
  }

  const open = v.status === "pending" || v.status === "counter_proposed";
  return (
    <article className="card space-y-3 p-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start">
        <div className="flex-1 space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <Link href={`/animals/${v.animal}`} className="text-lg font-extrabold hover:underline">
              {v.animalName}
            </Link>
            <span className="chip bg-cream text-muted">{t(`service.${v.type}` as MessageKey)}</span>
            <StatusChip status={v.status} />
          </div>
          <p className="font-bold first-letter:uppercase">{formatDateTime((v.scheduledAt ?? v.proposedAt).toDate())}</p>
          {v.status === "counter_proposed" && v.shelterProposedAt && (
            <p className="text-sm text-brand-dark">
              {t("panel.visits.waitingUser")}: <b>{formatDateTime(v.shelterProposedAt.toDate())}</b>
            </p>
          )}
          <p className="text-sm">
            <b>{v.userName}</b> ·{" "}
            <a className="text-brand-dark underline" href={`tel:${v.userPhone}`}>
              {v.userPhone}
            </a>{" "}
            ·{" "}
            <a className="text-brand-dark underline" href={`mailto:${v.userEmail}`}>
              {v.userEmail}
            </a>
          </p>
          {v.userMessage && <p className="whitespace-pre-line rounded-xl bg-cream px-3 py-2 text-sm">{v.userMessage}</p>}
        </div>
        <div className="flex flex-wrap gap-2 sm:flex-col">
          {v.status === "pending" && (
            <button className="btn-primary" onClick={() => setMode("confirm")}>
              {t("panel.visits.confirm")}
            </button>
          )}
          {open && (
            <button className="btn-secondary" onClick={() => setMode("propose")}>
              {t("panel.visits.propose")}
            </button>
          )}
          {open && (
            <button className="btn-danger" onClick={() => setMode("decline")}>
              {t("panel.visits.decline")}
            </button>
          )}
          {v.status === "confirmed" && v.scheduledAt && v.scheduledAt.toMillis() > now && (
            <button className="btn-danger" onClick={() => setMode("cancel")}>
              {t("panel.visits.cancel")}
            </button>
          )}
        </div>
      </div>
      {mode && (
        <div className="space-y-3 rounded-2xl bg-brand-soft p-4">
          {mode === "propose" && (
            <div className="grid grid-cols-2 gap-3">
              <input type="date" className="field" min={dayKey(new Date())} max={addDays(dayKey(new Date()), 90)} value={day} onChange={(e) => setDay(e.target.value)} aria-label={t("visit.date")} />
              <input type="time" className="field" step={900} value={time} onChange={(e) => setTime(e.target.value)} aria-label={t("visit.time")} />
            </div>
          )}
          <textarea
            rows={2}
            className="field"
            maxLength={1000}
            placeholder={t("panel.visits.messageOptional")}
            value={msg}
            onChange={(e) => setMsg(e.target.value)}
          />
          <div className="flex gap-2">
            <button className="btn-primary" disabled={busy || (mode === "propose" && (!day || !time))} onClick={send}>
              {t("panel.visits.send")}
            </button>
            <button className="btn-secondary" onClick={() => setMode(null)}>
              {t("common.cancel")}
            </button>
          </div>
        </div>
      )}
    </article>
  );
}
