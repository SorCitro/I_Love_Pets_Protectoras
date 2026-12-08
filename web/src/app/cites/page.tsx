"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { useAuth } from "@/lib/auth";
import { useNow } from "@/lib/useNow";
import { cancelWalk, listMyVisits, listMyWalks, userAcceptsCounter, userCancelsVisit } from "@/lib/data";
import { useI18n } from "@/lib/i18n";
import type { VisitRequest, WalkBooking } from "@/lib/types";
import type { MessageKey } from "@/lib/i18n-messages";
import { LoginPrompt } from "@/components/LoginPrompt";
import { Notice, PageTitle, Spinner, StatusChip } from "@/components/ui";

const visitWhen = (v: VisitRequest) => (v.scheduledAt ?? v.shelterProposedAt ?? v.proposedAt).toMillis();

export default function MyAppointmentsPage() {
  const { t } = useI18n();
  const { user, loading } = useAuth();
  const [visits, setVisits] = useState<VisitRequest[] | null>(null);
  const [walks, setWalks] = useState<WalkBooking[] | null>(null);
  const [error, setError] = useState(false);
  const now = useNow();

  const load = useCallback(() => {
    if (!user) return;
    Promise.all([listMyVisits(user.uid), listMyWalks(user.uid)])
      .then(([v, w]) => (setVisits(v), setWalks(w)))
      .catch((e) => (console.error(e), setError(true)));
  }, [user]);
  useEffect(load, [load]);

  if (loading) return <Spinner />;
  if (!user)
    return (
      <div className="mx-auto max-w-md">
        <LoginPrompt text={t("my.loginNeeded")} />
      </div>
    );

  const activeV = (visits ?? []).filter((v) => ["pending", "counter_proposed", "confirmed"].includes(v.status) && visitWhen(v) > now - 3600e3);
  const pastV = (visits ?? []).filter((v) => !activeV.includes(v));
  const activeW = (walks ?? []).filter((w) => w.status === "booked" && w.endAt.toMillis() > now);
  const pastW = (walks ?? []).filter((w) => !activeW.includes(w));
  activeV.sort((a, b) => visitWhen(a) - visitWhen(b));
  activeW.sort((a, b) => a.startAt.toMillis() - b.startAt.toMillis());
  pastV.sort((a, b) => b.updatedAt?.toMillis?.() - a.updatedAt?.toMillis?.());
  pastW.sort((a, b) => b.startAt.toMillis() - a.startAt.toMillis());

  return (
    <div className="space-y-10">
      <PageTitle sub={t("home.notice")}>{t("my.title")}</PageTitle>
      {error && <Notice tone="error">{t("common.error")}</Notice>}
      {!visits || !walks ? (
        <Spinner />
      ) : (
        <>
          <section className="space-y-3">
            <h2 className="text-xl font-extrabold">{t("my.visits")}</h2>
            {activeV.length === 0 && <p className="text-muted">{t("my.none")}</p>}
            {activeV.map((v) => (
              <VisitItem key={v.id} v={v} onChange={load} />
            ))}
          </section>
          <section className="space-y-3">
            <h2 className="text-xl font-extrabold">{t("my.walks")}</h2>
            {activeW.length === 0 && <p className="text-muted">{t("my.none")}</p>}
            {activeW.map((w) => (
              <WalkItem key={w.id} w={w} onChange={load} />
            ))}
          </section>
          {(pastV.length > 0 || pastW.length > 0) && (
            <details className="group">
              <summary className="cursor-pointer text-lg font-extrabold text-muted">{t("my.past")}</summary>
              <div className="mt-3 space-y-3 opacity-80">
                {pastV.map((v) => (
                  <VisitItem key={v.id} v={v} onChange={load} />
                ))}
                {pastW.map((w) => (
                  <WalkItem key={w.id} w={w} onChange={load} />
                ))}
              </div>
            </details>
          )}
        </>
      )}
    </div>
  );
}

function VisitItem({ v, onChange }: { v: VisitRequest; onChange: () => void }) {
  const { t, formatDateTime } = useI18n();
  const [busy, setBusy] = useState(false);
  const run = (fn: () => Promise<unknown>) => async () => {
    setBusy(true);
    try {
      await fn();
      onChange();
    } catch (e) {
      console.error(e);
      alert(t("common.error"));
    } finally {
      setBusy(false);
    }
  };
  const canCancel = ["pending", "counter_proposed", "confirmed"].includes(v.status);
  return (
    <article className="card flex flex-col gap-3 p-5 sm:flex-row sm:items-start">
      <div className="flex-1 space-y-1.5">
        <div className="flex flex-wrap items-center gap-2">
          <Link href={`/animals/${v.animal}`} className="text-lg font-extrabold hover:underline">
            {v.animalName}
          </Link>
          <span className="chip bg-cream text-muted">{t(`service.${v.type}` as MessageKey)}</span>
          <StatusChip status={v.status} />
        </div>
        {v.status === "confirmed" && v.scheduledAt ? (
          <p className="font-bold first-letter:uppercase">{formatDateTime(v.scheduledAt.toDate())}</p>
        ) : (
          <p className="text-sm">
            {t("my.youProposed")}: <span className="font-semibold">{formatDateTime(v.proposedAt.toDate())}</span>
          </p>
        )}
        {v.status === "counter_proposed" && v.shelterProposedAt && (
          <p className="text-sm text-brand-dark">
            {t("my.shelterProposes")}: <span className="font-extrabold">{formatDateTime(v.shelterProposedAt.toDate())}</span>
          </p>
        )}
        {v.shelterMessage && (
          <p className="rounded-xl bg-cream px-3 py-2 text-sm">
            <span className="font-semibold">{t("my.shelterMessage")}:</span> {v.shelterMessage}
          </p>
        )}
      </div>
      <div className="flex gap-2 sm:flex-col">
        {v.status === "counter_proposed" && (
          <button disabled={busy} onClick={run(() => userAcceptsCounter(v))} className="btn-primary">
            {t("my.accept")}
          </button>
        )}
        {canCancel && (
          <button disabled={busy} onClick={() => confirm(t("my.cancelConfirm")) && run(() => userCancelsVisit(v))()} className="btn-danger">
            {t("my.cancel")}
          </button>
        )}
      </div>
    </article>
  );
}

function WalkItem({ w, onChange }: { w: WalkBooking; onChange: () => void }) {
  const { t, formatDateTime, formatTime } = useI18n();
  const [busy, setBusy] = useState(false);
  const now = useNow();
  const upcoming = w.status === "booked" && w.startAt.toMillis() > now;
  return (
    <article className="card flex flex-col gap-3 p-5 sm:flex-row sm:items-center">
      <div className="flex-1 space-y-1">
        <div className="flex flex-wrap items-center gap-2">
          <Link href={`/animals/${w.animal}`} className="text-lg font-extrabold hover:underline">
            {w.animalName}
          </Link>
          <span className="chip bg-cream text-muted">{t("service.walks")}</span>
          <StatusChip status={w.status === "booked" ? "booked" : "cancelled"} />
        </div>
        <p className="font-bold first-letter:uppercase">
          {formatDateTime(w.startAt.toDate())} – {formatTime(w.endAt.toDate())}
        </p>
      </div>
      {upcoming && (
        <button
          disabled={busy}
          className="btn-danger"
          onClick={async () => {
            if (!confirm(t("my.cancelConfirm"))) return;
            setBusy(true);
            try {
              await cancelWalk(w, "user");
              onChange();
            } catch (e) {
              console.error(e);
              alert(t("common.error"));
            } finally {
              setBusy(false);
            }
          }}
        >
          {t("my.cancel")}
        </button>
      )}
    </article>
  );
}
