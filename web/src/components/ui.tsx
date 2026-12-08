"use client";

import type { ReactNode } from "react";
import { useI18n } from "@/lib/i18n";
import type { Animal, VisitStatus } from "@/lib/types";
import type { MessageKey } from "@/lib/i18n-messages";

export function Spinner() {
  const { t } = useI18n();
  return (
    <div className="flex items-center justify-center gap-3 py-16 text-muted" role="status">
      <span className="size-5 animate-spin rounded-full border-2 border-brand/30 border-t-brand" />
      {t("common.loading")}
    </div>
  );
}

export function Notice({ tone = "info", children }: { tone?: "info" | "success" | "error" | "warn"; children: ReactNode }) {
  const styles = {
    info: "bg-brand-soft text-brand-dark",
    success: "bg-emerald-50 text-emerald-800",
    error: "bg-heart-soft text-heart",
    warn: "bg-amber-50 text-amber-900",
  }[tone];
  return (
    <div className={`rounded-2xl px-4 py-3 text-sm font-semibold ${styles}`} role={tone === "error" ? "alert" : "status"}>
      {children}
    </div>
  );
}

const SERVICE_STYLE = {
  adoption: "bg-heart-soft text-heart",
  hosting: "bg-amber-50 text-amber-800",
  walks: "bg-emerald-50 text-emerald-800",
} as const;

export function ServiceChips({ animal }: { animal: Animal }) {
  const { t } = useI18n();
  const s = animal.services ?? {};
  const list = (["adoption", "hosting", "walks"] as const).filter((k) => s[k]);
  return (
    <div className="flex flex-wrap gap-1.5">
      {list.map((k) => (
        <span key={k} className={`chip ${SERVICE_STYLE[k]}`}>
          {t(`service.${k}` as MessageKey)}
        </span>
      ))}
    </div>
  );
}

const STATUS_STYLE: Record<VisitStatus | "booked", string> = {
  pending: "bg-amber-50 text-amber-800",
  counter_proposed: "bg-brand-soft text-brand-dark",
  confirmed: "bg-emerald-50 text-emerald-800",
  booked: "bg-emerald-50 text-emerald-800",
  declined: "bg-black/5 text-muted",
  cancelled: "bg-black/5 text-muted",
};

export function StatusChip({ status }: { status: VisitStatus | "booked" }) {
  const { t } = useI18n();
  return <span className={`chip ${STATUS_STYLE[status]}`}>{t(`status.${status}` as MessageKey)}</span>;
}

export function AnimalImage({ animal, className = "" }: { animal: Pick<Animal, "imageUrl" | "name">; className?: string }) {
  if (!animal.imageUrl)
    return (
      <div className={`flex items-center justify-center bg-brand-soft ${className}`}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/brand/logo_footprint.svg" alt="" className="h-1/3 w-auto opacity-40" />
      </div>
    );
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={animal.imageUrl} alt={animal.name} className={`object-cover ${className}`} loading="lazy" />;
}

export function PageTitle({ children, sub }: { children: ReactNode; sub?: ReactNode }) {
  return (
    <div className="mb-6">
      <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">{children}</h1>
      {sub && <p className="mt-2 max-w-2xl text-muted">{sub}</p>}
    </div>
  );
}
