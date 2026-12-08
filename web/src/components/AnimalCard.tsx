"use client";

import Link from "next/link";
import type { Animal } from "@/lib/types";
import { AnimalImage, ServiceChips } from "./ui";
import { useAge } from "./useAge";

export function AnimalCard({ animal }: { animal: Animal }) {
  const age = useAge(animal);
  const meta = [animal.details?.breed, age, animal.address?.city].filter(Boolean).join(" · ");
  return (
    <Link href={`/animals/${animal.id}`} className="card group block overflow-hidden transition hover:-translate-y-0.5">
      <AnimalImage animal={animal} className="aspect-[4/3] w-full transition duration-500 group-hover:scale-[1.03]" />
      <div className="space-y-2 p-4">
        <div>
          <h3 className="text-lg font-extrabold">{animal.name}</h3>
          {meta && <p className="text-sm text-muted">{meta}</p>}
        </div>
        <ServiceChips animal={animal} />
      </div>
    </Link>
  );
}
