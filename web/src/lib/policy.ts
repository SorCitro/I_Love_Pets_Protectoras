/**
 * Normes de funcionament de les cites. Són valors per defecte: es poden ajustar aquí
 * (i, si cal, també a firebase/firestore.rules, on hi ha els mateixos límits).
 */
export const POLICY = {
  /** Zona horària en què es mostren les dates */
  timeZone: "Europe/Madrid",
  /** Visites d'adopció/acollida: antelació mínima de la proposta (hores) */
  visitMinNoticeHours: 24,
  /** Visites d'adopció/acollida: com a molt, d'aquí a quants dies */
  visitMaxDaysAhead: 60,
  /** Visites: franja horària que es pot proposar (la protectora confirma igualment) */
  visitEarliestHour: 9,
  visitLatestHour: 20,
  /** Passejos: durada per defecte de cada franja (minuts) */
  walkDefaultMinutes: 60,
  /** Passejos: es poden reservar fins a X hores abans de començar */
  walkMinNoticeHours: 2,
  /** Passejos: es mostren franges fins a X dies vista */
  walkMaxDaysAhead: 30,
  /** Passejos: màxim de reserves actives per persona alhora */
  walkMaxActivePerUser: 3,
  /** Generador de franges: màxim de franges per cop */
  slotGeneratorMax: 200,
} as const;

const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;

export type VisitDateError = "invalid" | "too_soon" | "too_far" | "outside_hours";

export function checkVisitDate(date: Date, now = new Date()): VisitDateError | null {
  if (Number.isNaN(date.getTime())) return "invalid";
  if (date.getTime() < now.getTime() + POLICY.visitMinNoticeHours * HOUR) return "too_soon";
  if (date.getTime() > now.getTime() + POLICY.visitMaxDaysAhead * DAY) return "too_far";
  const h = hourInZone(date);
  if (h < POLICY.visitEarliestHour || h >= POLICY.visitLatestHour) return "outside_hours";
  return null;
}

export function isSlotBookable(startAt: Date, now = new Date()): boolean {
  const t = startAt.getTime();
  return t >= now.getTime() + POLICY.walkMinNoticeHours * HOUR && t <= now.getTime() + POLICY.walkMaxDaysAhead * DAY;
}

function hourInZone(date: Date): number {
  const parts = new Intl.DateTimeFormat("en-GB", { hour: "numeric", hourCycle: "h23", timeZone: POLICY.timeZone }).formatToParts(date);
  return Number(parts.find((p) => p.type === "hour")?.value ?? "0");
}

/** "2026-12-08" + "10:30" -> Date interpretant-ho a l'hora de Madrid */
export function zonedDate(day: string, time: string): Date {
  const [y, m, d] = day.split("-").map(Number);
  const [hh, mm] = time.split(":").map(Number);
  if ([y, m, d, hh, mm].some((n) => Number.isNaN(n))) return new Date(NaN);
  // Primer suposem UTC i després corregim amb el desplaçament real de la zona en aquell moment.
  const guess = Date.UTC(y, m - 1, d, hh, mm);
  const offset = zoneOffsetMinutes(new Date(guess));
  const result = new Date(guess - offset * 60000);
  // Correcció per si el canvi d'hora cau just entre mig
  const offset2 = zoneOffsetMinutes(result);
  return offset2 === offset ? result : new Date(guess - offset2 * 60000);
}

function zoneOffsetMinutes(date: Date): number {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: POLICY.timeZone,
    hourCycle: "h23",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  }).formatToParts(date);
  const get = (t: string) => Number(parts.find((p) => p.type === t)?.value);
  const asUtc = Date.UTC(get("year"), get("month") - 1, get("day"), get("hour"), get("minute"));
  return Math.round((asUtc - Math.floor(date.getTime() / 60000) * 60000) / 60000);
}

/** Dia (YYYY-MM-DD) d'una data a la zona de Madrid */
export function dayKey(date: Date): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: POLICY.timeZone, year: "numeric", month: "2-digit", day: "2-digit" }).format(date);
}

/** Dia de la setmana (0 = diumenge) d'un dia YYYY-MM-DD */
export function weekdayOf(day: string): number {
  const [y, m, d] = day.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d)).getUTCDay();
}

export function addDays(day: string, n: number): string {
  const [y, m, d] = day.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + n));
  return dt.toISOString().slice(0, 10);
}

export interface SlotPlan {
  fromDay: string;
  toDay: string;
  weekdays: number[]; // 0 = diumenge
  startTime: string; // "10:00"
  endTime: string; // "13:00"
  minutes: number;
}

/** Calcula les franges (inici, fi) que generaria una plantilla setmanal */
export function planSlots(plan: SlotPlan): { start: Date; end: Date }[] {
  const out: { start: Date; end: Date }[] = [];
  if (plan.minutes < 15 || plan.fromDay > plan.toDay) return out;
  const [sh, sm] = plan.startTime.split(":").map(Number);
  const [eh, em] = plan.endTime.split(":").map(Number);
  const startMin = sh * 60 + sm;
  const endMin = eh * 60 + em;
  for (let day = plan.fromDay; day <= plan.toDay; day = addDays(day, 1)) {
    if (!plan.weekdays.includes(weekdayOf(day))) continue;
    for (let t = startMin; t + plan.minutes <= endMin; t += plan.minutes) {
      const hhmm = (v: number) => `${String(Math.floor(v / 60)).padStart(2, "0")}:${String(v % 60).padStart(2, "0")}`;
      out.push({ start: zonedDate(day, hhmm(t)), end: zonedDate(day, hhmm(t + plan.minutes)) });
      if (out.length > POLICY.slotGeneratorMax) return out;
    }
  }
  return out;
}

export function ageInYears(birth: Date, now = new Date()): number {
  let age = now.getFullYear() - birth.getFullYear();
  const m = now.getMonth() - birth.getMonth();
  if (m < 0 || (m === 0 && now.getDate() < birth.getDate())) age--;
  return age;
}
