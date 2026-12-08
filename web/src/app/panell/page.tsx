"use client";

import { useState } from "react";
import { useAuth } from "@/lib/auth";
import { useI18n } from "@/lib/i18n";
import { LoginPrompt } from "@/components/LoginPrompt";
import { Notice, PageTitle, Spinner } from "@/components/ui";
import { PanelVisits } from "@/components/panel/PanelVisits";
import { PanelWalks } from "@/components/panel/PanelWalks";
import { PanelAnimals } from "@/components/panel/PanelAnimals";

type Tab = "visits" | "walks" | "animals";

export default function PanelPage() {
  const { t } = useI18n();
  const { user, isShelter, loading, profile } = useAuth();
  const [tab, setTab] = useState<Tab>("visits");

  if (loading) return <Spinner />;
  if (!user) return <div className="mx-auto max-w-md"><LoginPrompt /></div>;
  if (!isShelter) return <Notice>{t("panel.notShelter")}</Notice>;

  return (
    <div className="space-y-6">
      <PageTitle sub={profile?.name}>{t("panel.title")}</PageTitle>
      <div className="flex gap-1 overflow-x-auto rounded-full bg-white p-1 shadow-sm sm:inline-flex" role="tablist">
        {(["visits", "walks", "animals"] as const).map((k) => (
          <button
            key={k}
            role="tab"
            aria-selected={tab === k}
            onClick={() => setTab(k)}
            className={`whitespace-nowrap rounded-full px-4 py-2 text-sm font-bold transition ${tab === k ? "bg-brand text-white" : "text-muted hover:text-ink"}`}
          >
            {t(`panel.tab.${k}`)}
          </button>
        ))}
      </div>
      <div role="tabpanel">
        {tab === "visits" && <PanelVisits shelterId={user.uid} />}
        {tab === "walks" && <PanelWalks shelterId={user.uid} />}
        {tab === "animals" && <PanelAnimals shelterId={user.uid} />}
      </div>
    </div>
  );
}
