"use client";

import { useEffect, useMemo, useState } from "react";
import { listAnimals, listCategories } from "@/lib/data";
import { useI18n } from "@/lib/i18n";
import type { Animal, AnimalCategory } from "@/lib/types";
import { AnimalCard } from "@/components/AnimalCard";
import { Notice, Spinner } from "@/components/ui";
import type { MessageKey } from "@/lib/i18n-messages";

type ServiceFilter = "all" | "adoption" | "hosting" | "walks";

const normalize = (s: string) => s.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();

export default function HomePage() {
  const { t } = useI18n();
  const [animals, setAnimals] = useState<Animal[] | null>(null);
  const [categories, setCategories] = useState<AnimalCategory[]>([]);
  const [error, setError] = useState(false);
  const [q, setQ] = useState("");
  const [service, setService] = useState<ServiceFilter>("all");
  const [category, setCategory] = useState("all");

  useEffect(() => {
    listAnimals().then(setAnimals).catch((e) => (console.error(e), setError(true)));
    listCategories().then(setCategories).catch(() => setCategories([]));
  }, []);

  const filtered = useMemo(() => {
    if (!animals) return [];
    const nq = normalize(q.trim());
    return animals.filter((a) => {
      if (service !== "all" && !a.services?.[service]) return false;
      if (category !== "all" && a.animalCategory !== category) return false;
      if (!nq) return true;
      const hay = normalize([a.name, a.description, a.details?.breed, a.details?.type, a.address?.city].filter(Boolean).join(" "));
      return hay.includes(nq);
    });
  }, [animals, q, service, category]);

  const usedCategories = categories.filter((c) => animals?.some((a) => a.animalCategory === c.id));

  return (
    <div className="space-y-10">
      <section className="grid items-center gap-8 md:grid-cols-[1.2fr_1fr]">
        <div>
          <p className="mb-3 text-sm font-extrabold uppercase tracking-widest text-heart">{t("brand.tagline")}</p>
          <h1 className="text-4xl font-extrabold leading-tight tracking-tight sm:text-5xl">{t("home.title")}</h1>
          <p className="mt-4 max-w-xl text-lg text-muted">{t("home.subtitle")}</p>
        </div>
        <div className="card p-6">
          <h2 id="com-funciona" className="mb-4 text-lg font-extrabold">{t("home.how.title")}</h2>
          <ol className="space-y-4">
            {(["adopt", "walk", "test"] as const).map((k, i) => (
              <li key={k} className="flex gap-3">
                <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-brand text-sm font-extrabold text-white">{i + 1}</span>
                <div>
                  <p className="font-bold">{t(`home.how.${k}.title` as MessageKey)}</p>
                  <p className="text-sm text-muted">{t(`home.how.${k}.text` as MessageKey)}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <Notice tone="warn">{t("home.notice")}</Notice>

      <section className="space-y-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <input
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder={t("filter.search")}
            aria-label={t("filter.search")}
            className="field sm:max-w-sm"
          />
          <div className="flex flex-wrap gap-1.5" role="group" aria-label={t("filter.service")}>
            {(["all", "adoption", "hosting", "walks"] as const).map((s) => (
              <button
                key={s}
                onClick={() => setService(s)}
                aria-pressed={service === s}
                className={`rounded-full px-3.5 py-2 text-sm font-bold transition ${
                  service === s ? "bg-ink text-white" : "bg-white text-muted hover:text-ink"
                }`}
              >
                {s === "all" ? t("filter.all") : t(`service.${s}` as MessageKey)}
              </button>
            ))}
          </div>
          {usedCategories.length > 1 && (
            <select value={category} onChange={(e) => setCategory(e.target.value)} className="field sm:w-44" aria-label={t("filter.category")}>
              <option value="all">{t("filter.category")}: {t("filter.all")}</option>
              {usedCategories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name ?? c.id}
                </option>
              ))}
            </select>
          )}
        </div>

        {error ? (
          <Notice tone="error">{t("common.error")}</Notice>
        ) : !animals ? (
          <Spinner />
        ) : animals.length === 0 ? (
          <p className="py-10 text-center text-muted">{t("home.empty")}</p>
        ) : filtered.length === 0 ? (
          <p className="py-10 text-center text-muted">{t("home.noResults")}</p>
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {filtered.map((a) => (
              <AnimalCard key={a.id} animal={a} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
