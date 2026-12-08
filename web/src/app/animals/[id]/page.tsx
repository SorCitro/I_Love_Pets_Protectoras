"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { getAnimal, getShelter } from "@/lib/data";
import { useI18n } from "@/lib/i18n";
import type { Animal, AnimalShelter } from "@/lib/types";
import { AnimalImage, Notice, ServiceChips, Spinner } from "@/components/ui";
import { useAge } from "@/components/useAge";
import { VisitRequestForm } from "@/components/VisitRequestForm";
import { WalkSlotPicker } from "@/components/WalkSlotPicker";

export default function AnimalPage() {
  const { id } = useParams<{ id: string }>();
  const { t } = useI18n();
  const [animal, setAnimal] = useState<Animal | null | undefined>(undefined);
  const [shelter, setShelter] = useState<AnimalShelter | null>(null);

  useEffect(() => {
    getAnimal(id)
      .then((a) => {
        setAnimal(a);
        if (a?.animalShelter) getShelter(a.animalShelter).then(setShelter).catch(() => setShelter(null));
      })
      .catch(() => setAnimal(null));
  }, [id]);

  if (animal === undefined) return <Spinner />;
  if (animal === null)
    return (
      <div className="space-y-4 py-10 text-center">
        <p className="text-muted">{t("animal.notFound")}</p>
        <Link href="/" className="btn-secondary">
          {t("animal.back")}
        </Link>
      </div>
    );

  return <AnimalDetail animal={animal} shelter={shelter} />;
}

function AnimalDetail({ animal, shelter }: { animal: Animal; shelter: AnimalShelter | null }) {
  const { t } = useI18n();
  const age = useAge(animal);
  const s = animal.services ?? {};
  const facts = [
    [t("animal.age"), age],
    [t("animal.gender"), animal.details?.gender],
    [t("animal.breed"), animal.details?.breed],
    [t("animal.weight"), animal.details?.weight],
  ].filter(([, v]) => v) as [string, string][];
  const where = [animal.address?.address, animal.address?.postalCode, animal.address?.city].filter(Boolean).join(", ");

  return (
    <div className="space-y-8">
      <Link href="/" className="text-sm font-bold text-brand-dark hover:underline">
        ← {t("animal.back")}
      </Link>

      <div className="grid gap-8 lg:grid-cols-[1.1fr_1fr]">
        <div className="space-y-6">
          <AnimalImage animal={animal} className="aspect-[4/3] w-full rounded-3xl" />
          <div className="card space-y-4 p-6">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <h1 className="text-4xl font-extrabold tracking-tight">{animal.name}</h1>
              <ServiceChips animal={animal} />
            </div>
            {facts.length > 0 && (
              <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                {facts.map(([k, v]) => (
                  <div key={k} className="rounded-2xl bg-cream px-3 py-2">
                    <dt className="text-xs font-bold uppercase tracking-wide text-muted">{k}</dt>
                    <dd className="font-bold">{v}</dd>
                  </div>
                ))}
              </dl>
            )}
            {animal.description && <p className="whitespace-pre-line leading-relaxed">{animal.description}</p>}
          </div>
          {(shelter || where) && (
            <div className="card space-y-1 p-6 text-sm">
              <p className="text-xs font-bold uppercase tracking-wide text-muted">{t("animal.shelter")}</p>
              {shelter?.name && <p className="text-lg font-extrabold">{shelter.name}</p>}
              {where && (
                <p>
                  <span className="font-semibold">{t("animal.where")}:</span> {where}
                </p>
              )}
              {shelter?.phone && (
                <p>
                  <span className="font-semibold">{t("auth.phone")}:</span>{" "}
                  <a href={`tel:${shelter.phone}`} className="text-brand-dark underline">
                    {shelter.phone}
                  </a>
                </p>
              )}
            </div>
          )}
        </div>

        <div className="space-y-6">
          <Notice tone="warn">{t("home.notice")}</Notice>
          {(s.adoption || s.hosting) && <VisitRequestForm animal={animal} />}
          {s.walks && <WalkSlotPicker animal={animal} />}
          {!s.adoption && !s.hosting && !s.walks && <Notice>{t("animal.noServices")}</Notice>}
        </div>
      </div>
    </div>
  );
}
