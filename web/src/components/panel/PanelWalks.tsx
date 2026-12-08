"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { cancelWalk, createSlots, deleteOpenSlot, listShelterAnimals, listShelterSlots, listShelterWalkBookings } from "@/lib/data";
import { useI18n } from "@/lib/i18n";
import { useNow } from "@/lib/useNow";
import { addDays, dayKey, planSlots, POLICY } from "@/lib/policy";
import type { Animal, AnimalSchedule, WalkBooking, WalkSlot } from "@/lib/types";
import type { MessageKey } from "@/lib/i18n-messages";
import { Notice, Spinner } from "../ui";

const DAY_FIELDS: [number, keyof AnimalSchedule][] = [
  [1, "canMon"], [2, "canTue"], [3, "canWed"], [4, "canThu"], [5, "canFri"], [6, "canSat"], [0, "canSun"],
];

/** "9:00" -> "09:00" (l'app desa hores sense zero inicial) */
const hhmm = (s?: string) => {
  const m = s?.match(/^(\d{1,2}):(\d{2})$/);
  return m ? `${m[1].padStart(2, "0")}:${m[2]}` : null;
};

/** Horari setmanal que l'animal ja tenia a l'app (camp schedule) */
function scheduleOf(animal?: Animal) {
  const s = animal?.schedule;
  if (!s) return null;
  const weekdays = DAY_FIELDS.filter(([, f]) => s[f]).map(([d]) => d);
  const start = hhmm(s.startTime);
  const end = hhmm(s.endTime);
  return weekdays.length && start && end && start < end ? { weekdays, start, end } : null;
}

export function PanelWalks({ shelterId }: { shelterId: string }) {
  const { t } = useI18n();
  const [animals, setAnimals] = useState<Animal[] | null>(null);
  const [slots, setSlots] = useState<WalkSlot[]>([]);
  const [bookings, setBookings] = useState<WalkBooking[]>([]);
  const [error, setError] = useState(false);

  const load = useCallback(() => {
    Promise.all([listShelterAnimals(shelterId), listShelterSlots(shelterId), listShelterWalkBookings(shelterId)])
      .then(([a, s, b]) => (setAnimals(a), setSlots(s), setBookings(b)))
      .catch((e) => (console.error(e), setError(true)));
  }, [shelterId]);
  useEffect(load, [load]);

  if (error) return <Notice tone="error">{t("common.error")}</Notice>;
  if (!animals) return <Spinner />;
  const walkAnimals = animals.filter((a) => a.services?.walks);
  return (
    <div className="grid gap-8 lg:grid-cols-[22rem_1fr]">
      <Generator animals={walkAnimals.length ? walkAnimals : animals} onCreated={load} />
      <SlotList animals={animals} slots={slots} bookings={bookings} onChange={load} />
    </div>
  );
}

function Generator({ animals, onCreated }: { animals: Animal[]; onCreated: () => void }) {
  const { t } = useI18n();
  const today = dayKey(new Date());
  const now = useNow();
  const initial = scheduleOf(animals[0]);
  const [animalId, setAnimalId] = useState(animals[0]?.id ?? "");
  const [from, setFrom] = useState(today);
  const [to, setTo] = useState(addDays(today, 13));
  const [weekdays, setWeekdays] = useState<number[]>(initial?.weekdays ?? [1, 2, 3, 4, 5]);
  const [start, setStart] = useState(initial?.start ?? "10:00");
  const [end, setEnd] = useState(initial?.end ?? "13:00");
  const [minutes, setMinutes] = useState<number>(POLICY.walkDefaultMinutes);
  const [fromSchedule, setFromSchedule] = useState(Boolean(initial));
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<number | null>(null);

  function chooseAnimal(id: string) {
    setAnimalId(id);
    // Si l'animal ja tenia horari a l'app, el fem servir com a punt de partida
    const s = scheduleOf(animals.find((a) => a.id === id));
    if (s) {
      setWeekdays(s.weekdays);
      setStart(s.start);
      setEnd(s.end);
    }
    setFromSchedule(Boolean(s));
  }

  const planned = useMemo(
    () => planSlots({ fromDay: from, toDay: to, weekdays, startTime: start, endTime: end, minutes }).filter((s) => s.start.getTime() > now),
    [from, to, weekdays, start, end, minutes, now],
  );
  const tooMany = planned.length > POLICY.slotGeneratorMax;

  async function create() {
    const animal = animals.find((a) => a.id === animalId);
    if (!animal || !planned.length || tooMany) return;
    setBusy(true);
    try {
      await createSlots(animal, planned);
      setDone(planned.length);
      onCreated();
    } catch (e) {
      console.error(e);
      alert(t("common.error"));
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="card h-fit space-y-4 p-5">
      <div>
        <h2 className="text-lg font-extrabold">{t("panel.walks.generator")}</h2>
        <p className="mt-1 text-sm text-muted">{t("panel.walks.generatorHelp")}</p>
      </div>
      <div>
        <label className="label" htmlFor="g-animal">{t("panel.walks.animal")}</label>
        <select id="g-animal" className="field" value={animalId} onChange={(e) => chooseAnimal(e.target.value)}>
          {animals.map((a) => (
            <option key={a.id} value={a.id}>{a.name}</option>
          ))}
        </select>
        {fromSchedule && <p className="mt-1 text-xs text-muted">{t("panel.walks.fromSchedule")}</p>}
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="label" htmlFor="g-from">{t("panel.walks.from")}</label>
          <input id="g-from" type="date" className="field" min={today} value={from} onChange={(e) => setFrom(e.target.value)} />
        </div>
        <div>
          <label className="label" htmlFor="g-to">{t("panel.walks.to")}</label>
          <input id="g-to" type="date" className="field" min={from} max={addDays(today, POLICY.walkMaxDaysAhead + 30)} value={to} onChange={(e) => setTo(e.target.value)} />
        </div>
      </div>
      <fieldset>
        <legend className="label">{t("panel.walks.weekdays")}</legend>
        <div className="flex flex-wrap gap-1.5">
          {DAY_FIELDS.map(([d]) => (
            <button
              key={d}
              type="button"
              aria-pressed={weekdays.includes(d)}
              onClick={() => setWeekdays((w) => (w.includes(d) ? w.filter((x) => x !== d) : [...w, d]))}
              className={`size-10 rounded-full text-sm font-bold transition ${weekdays.includes(d) ? "bg-brand text-white" : "bg-cream text-muted"}`}
            >
              {t(`weekday.${d}` as MessageKey)}
            </button>
          ))}
        </div>
      </fieldset>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="label" htmlFor="g-start">{t("panel.walks.start")}</label>
          <input id="g-start" type="time" step={900} className="field" value={start} onChange={(e) => setStart(e.target.value)} />
        </div>
        <div>
          <label className="label" htmlFor="g-end">{t("panel.walks.end")}</label>
          <input id="g-end" type="time" step={900} className="field" value={end} onChange={(e) => setEnd(e.target.value)} />
        </div>
      </div>
      <div>
        <label className="label" htmlFor="g-min">{t("panel.walks.duration")}</label>
        <select id="g-min" className="field" value={minutes} onChange={(e) => setMinutes(Number(e.target.value))}>
          {[30, 45, 60, 90, 120].map((m) => (
            <option key={m} value={m}>{m}</option>
          ))}
        </select>
      </div>
      {tooMany ? (
        <Notice tone="error">{t("panel.walks.tooMany", { n: POLICY.slotGeneratorMax })}</Notice>
      ) : (
        <p className="text-sm font-semibold">{t("panel.walks.preview", { n: planned.length })}</p>
      )}
      {done !== null && <Notice tone="success">{t("panel.walks.created", { n: done })}</Notice>}
      <button className="btn-primary w-full" disabled={busy || !animalId || !planned.length || tooMany} onClick={create}>
        {t("panel.walks.create")}
      </button>
    </section>
  );
}

function SlotList({ animals, slots, bookings, onChange }: { animals: Animal[]; slots: WalkSlot[]; bookings: WalkBooking[]; onChange: () => void }) {
  const { t, formatDate, formatTime } = useI18n();
  const [busyId, setBusyId] = useState<string | null>(null);
  const now = useNow();
  const names = new Map(animals.map((a) => [a.id, a.name]));
  const bookingBySlot = new Map(bookings.filter((b) => b.status === "booked").map((b) => [b.slot, b]));
  const upcoming = slots.filter((s) => s.endAt.toMillis() > now);
  const byDay = new Map<string, WalkSlot[]>();
  for (const s of upcoming) {
    const k = dayKey(s.startAt.toDate());
    byDay.set(k, [...(byDay.get(k) ?? []), s]);
  }

  const act = async (id: string, fn: () => Promise<unknown>) => {
    setBusyId(id);
    try {
      await fn();
      onChange();
    } catch (e) {
      console.error(e);
      alert(t("common.error"));
    } finally {
      setBusyId(null);
    }
  };

  return (
    <section className="space-y-4">
      <h2 className="text-lg font-extrabold">{t("panel.walks.upcoming")}</h2>
      {upcoming.length === 0 && <p className="text-muted">{t("panel.walks.none")}</p>}
      {[...byDay.entries()].map(([day, list]) => (
        <div key={day} className="card overflow-hidden">
          <p className="bg-brand-soft px-5 py-2.5 text-sm font-extrabold first-letter:uppercase text-brand-dark">{formatDate(list[0].startAt.toDate())}</p>
          <ul className="divide-y divide-black/5">
            {list.map((s) => {
              const b = bookingBySlot.get(s.id);
              return (
                <li key={s.id} className="flex flex-wrap items-center gap-3 px-5 py-3 text-sm">
                  <span className="w-28 font-bold tabular-nums">
                    {formatTime(s.startAt.toDate())}–{formatTime(s.endAt.toDate())}
                  </span>
                  <span className="w-28 font-semibold">{names.get(s.animal) ?? "—"}</span>
                  <span className="flex-1">
                    {s.status === "open" ? (
                      <span className="chip bg-emerald-50 text-emerald-800">{t("panel.walks.free")}</span>
                    ) : b ? (
                      <>
                        <b>{b.userName}</b> ·{" "}
                        <a className="text-brand-dark underline" href={`tel:${b.userPhone}`}>{b.userPhone}</a>
                      </>
                    ) : (
                      <span className="chip bg-amber-50 text-amber-800">{t("status.booked")}</span>
                    )}
                  </span>
                  {s.status === "open" ? (
                    <button className="text-sm font-bold text-heart hover:underline disabled:opacity-50" disabled={busyId === s.id} onClick={() => act(s.id, () => deleteOpenSlot(s.id))}>
                      {t("panel.walks.delete")}
                    </button>
                  ) : b ? (
                    <button
                      className="text-sm font-bold text-heart hover:underline disabled:opacity-50"
                      disabled={busyId === s.id}
                      onClick={() => confirm(t("my.cancelConfirm")) && act(s.id, () => cancelWalk(b, "shelter"))}
                    >
                      {t("panel.walks.cancelBooking")}
                    </button>
                  ) : null}
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </section>
  );
}
