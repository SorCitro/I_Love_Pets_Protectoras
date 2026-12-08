"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { listShelterAnimals } from "@/lib/data";
import { useI18n } from "@/lib/i18n";
import type { Animal } from "@/lib/types";
import { AnimalImage, Notice, ServiceChips, Spinner } from "../ui";

export function PanelAnimals({ shelterId }: { shelterId: string }) {
  const { t } = useI18n();
  const [list, setList] = useState<Animal[] | null>(null);
  useEffect(() => {
    listShelterAnimals(shelterId).then(setList).catch(() => setList([]));
  }, [shelterId]);
  if (!list) return <Spinner />;
  return (
    <div className="space-y-4">
      <Notice>{t("panel.animals.editInApp")}</Notice>
      {list.length === 0 && <p className="text-muted">{t("panel.animals.none")}</p>}
      <div className="grid gap-3 sm:grid-cols-2">
        {list.map((a) => (
          <Link key={a.id} href={`/animals/${a.id}`} className="card flex items-center gap-4 p-3 hover:-translate-y-0.5 transition">
            <AnimalImage animal={a} className="size-16 shrink-0 rounded-2xl" />
            <div className="space-y-1">
              <p className="font-extrabold">{a.name}</p>
              <ServiceChips animal={a} />
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
