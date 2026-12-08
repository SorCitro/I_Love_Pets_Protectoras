import { describe, expect, it } from "vitest";
import { checkVisitDate, isSlotBookable, planSlots, zonedDate, dayKey, ageInYears } from "./policy";

describe("zonedDate", () => {
  it("interpreta l'hora a Madrid a l'hivern (UTC+1)", () => {
    expect(zonedDate("2026-12-10", "10:00").toISOString()).toBe("2026-12-10T09:00:00.000Z");
  });
  it("interpreta l'hora a Madrid a l'estiu (UTC+2)", () => {
    expect(zonedDate("2026-07-10", "10:00").toISOString()).toBe("2026-07-10T08:00:00.000Z");
  });
  it("dayKey torna el dia local", () => {
    expect(dayKey(new Date("2026-12-10T23:30:00Z"))).toBe("2026-12-11");
  });
});

describe("checkVisitDate", () => {
  const now = new Date("2026-12-08T08:00:00Z");
  it("accepta una data correcta", () => {
    expect(checkVisitDate(zonedDate("2026-12-10", "11:00"), now)).toBeNull();
  });
  it("rebutja amb menys de 24h", () => {
    expect(checkVisitDate(zonedDate("2026-12-08", "18:00"), now)).toBe("too_soon");
  });
  it("rebutja massa lluny", () => {
    expect(checkVisitDate(zonedDate("2027-03-01", "11:00"), now)).toBe("too_far");
  });
  it("rebutja fora d'horari", () => {
    expect(checkVisitDate(zonedDate("2026-12-10", "21:00"), now)).toBe("outside_hours");
    expect(checkVisitDate(zonedDate("2026-12-10", "08:30"), now)).toBe("outside_hours");
  });
});

describe("isSlotBookable", () => {
  const now = new Date("2026-12-08T08:00:00Z");
  it("no deixa reservar a menys de 2h", () => {
    expect(isSlotBookable(new Date("2026-12-08T09:00:00Z"), now)).toBe(false);
    expect(isSlotBookable(new Date("2026-12-08T11:00:00Z"), now)).toBe(true);
  });
});

describe("planSlots", () => {
  it("genera franges només els dies triats", () => {
    // 2026-12-07 és dilluns
    const slots = planSlots({ fromDay: "2026-12-07", toDay: "2026-12-13", weekdays: [1, 3], startTime: "10:00", endTime: "12:30", minutes: 60 });
    expect(slots).toHaveLength(4);
    expect(dayKey(slots[0].start)).toBe("2026-12-07");
    expect(dayKey(slots[2].start)).toBe("2026-12-09");
    expect(slots[0].start.toISOString()).toBe("2026-12-07T09:00:00.000Z");
    expect(slots[1].end.toISOString()).toBe("2026-12-07T11:00:00.000Z");
  });
  it("no genera res si el rang és invertit", () => {
    expect(planSlots({ fromDay: "2026-12-10", toDay: "2026-12-01", weekdays: [1], startTime: "10:00", endTime: "12:00", minutes: 60 })).toEqual([]);
  });
});

describe("ageInYears", () => {
  it("calcula l'edat", () => {
    expect(ageInYears(new Date("2020-12-09"), new Date("2026-12-08"))).toBe(5);
  });
});
