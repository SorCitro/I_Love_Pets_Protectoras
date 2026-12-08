"use client";

import { useI18n } from "@/lib/i18n";
import { ageInYears } from "@/lib/policy";
import type { Animal } from "@/lib/types";

export function useAge(animal: Animal): string | null {
  const { t } = useI18n();
  const b = animal.birthdate;
  if (!b || typeof b.toDate !== "function") return null;
  const years = ageInYears(b.toDate());
  if (years < 1) return t("animal.months");
  if (years === 1) return t("animal.year");
  return t("animal.years", { n: years });
}
