import {
  collection,
  doc,
  getDoc,
  getDocs,
  query,
  runTransaction,
  serverTimestamp,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
  type DocumentData,
  type QueryDocumentSnapshot,
} from "firebase/firestore";
import { db } from "./firebase";
import { POLICY } from "./policy";
import type { Animal, AnimalCategory, AnimalShelter, VisitRequest, VisitType, WalkBooking, WalkSlot } from "./types";

const withId = <T,>(s: QueryDocumentSnapshot<DocumentData>) => ({ id: s.id, ...s.data() }) as T;

/* ---------- Lectures de les col·leccions existents ---------- */

export async function listAnimals(): Promise<Animal[]> {
  const snap = await getDocs(collection(db, "animals"));
  return snap.docs.map((d) => withId<Animal>(d)).sort((a, b) => (a.name ?? "").localeCompare(b.name ?? ""));
}

export async function listShelterAnimals(shelterId: string): Promise<Animal[]> {
  const snap = await getDocs(query(collection(db, "animals"), where("animalShelter", "==", shelterId)));
  return snap.docs.map((d) => withId<Animal>(d)).sort((a, b) => (a.name ?? "").localeCompare(b.name ?? ""));
}

export async function getAnimal(id: string): Promise<Animal | null> {
  const s = await getDoc(doc(db, "animals", id));
  return s.exists() ? ({ id: s.id, ...s.data() } as Animal) : null;
}

export async function getShelter(id: string): Promise<AnimalShelter | null> {
  const s = await getDoc(doc(db, "animal_shelters", id));
  return s.exists() ? ({ id: s.id, ...s.data() } as AnimalShelter) : null;
}

export async function listCategories(): Promise<AnimalCategory[]> {
  const snap = await getDocs(collection(db, "animal_categories"));
  return snap.docs.map((d) => withId<AnimalCategory>(d));
}

/* ---------- Visites d'adopció / acollida ---------- */

/** Un sol registre actiu per persona, animal i tipus: l'id ho garanteix. */
export const visitId = (uid: string, animalId: string, type: VisitType) => `${uid}_${animalId}_${type}`;

export const ACTIVE_VISIT = ["pending", "counter_proposed", "confirmed"] as const;

export async function createVisitRequest(input: {
  uid: string;
  animal: Animal;
  type: VisitType;
  proposedAt: Date;
  userName: string;
  userEmail: string;
  userPhone: string;
  userMessage: string;
}): Promise<"ok" | "already_active"> {
  const ref = doc(db, "visit_requests", visitId(input.uid, input.animal.id, input.type));
  return runTransaction(db, async (tx) => {
    const prev = await tx.get(ref);
    if (prev.exists() && (ACTIVE_VISIT as readonly string[]).includes(prev.data().status)) return "already_active";
    tx.set(ref, {
      type: input.type,
      animal: input.animal.id,
      animalName: input.animal.name ?? "",
      animalShelter: input.animal.animalShelter,
      user: input.uid,
      userName: input.userName,
      userEmail: input.userEmail,
      userPhone: input.userPhone,
      userMessage: input.userMessage,
      proposedAt: Timestamp.fromDate(input.proposedAt),
      shelterProposedAt: null,
      shelterMessage: "",
      scheduledAt: null,
      status: "pending",
      cancelledBy: null,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return "ok";
  });
}

export async function listMyVisits(uid: string): Promise<VisitRequest[]> {
  const snap = await getDocs(query(collection(db, "visit_requests"), where("user", "==", uid)));
  return snap.docs.map((d) => withId<VisitRequest>(d));
}

export async function listShelterVisits(shelterId: string): Promise<VisitRequest[]> {
  const snap = await getDocs(query(collection(db, "visit_requests"), where("animalShelter", "==", shelterId)));
  return snap.docs.map((d) => withId<VisitRequest>(d));
}

const visitRef = (id: string) => doc(db, "visit_requests", id);

export const userAcceptsCounter = (v: VisitRequest) =>
  updateDoc(visitRef(v.id), { status: "confirmed", scheduledAt: v.shelterProposedAt, updatedAt: serverTimestamp() });

export const userCancelsVisit = (v: VisitRequest) =>
  updateDoc(visitRef(v.id), { status: "cancelled", cancelledBy: "user", updatedAt: serverTimestamp() });

export const shelterConfirmsVisit = (v: VisitRequest, message: string) =>
  updateDoc(visitRef(v.id), { status: "confirmed", scheduledAt: v.proposedAt, shelterMessage: message, updatedAt: serverTimestamp() });

export const shelterProposesVisit = (v: VisitRequest, at: Date, message: string) =>
  updateDoc(visitRef(v.id), {
    status: "counter_proposed",
    shelterProposedAt: Timestamp.fromDate(at),
    shelterMessage: message,
    updatedAt: serverTimestamp(),
  });

export const shelterDeclinesVisit = (v: VisitRequest, message: string) =>
  updateDoc(visitRef(v.id), { status: "declined", shelterMessage: message, updatedAt: serverTimestamp() });

export const shelterCancelsVisit = (v: VisitRequest, message: string) =>
  updateDoc(visitRef(v.id), { status: "cancelled", cancelledBy: "shelter", shelterMessage: message, updatedAt: serverTimestamp() });

/* ---------- Passejos ---------- */

export async function listAnimalOpenSlots(animalId: string): Promise<WalkSlot[]> {
  const snap = await getDocs(query(collection(db, "walk_slots"), where("animal", "==", animalId)));
  const now = Date.now();
  return snap.docs
    .map((d) => withId<WalkSlot>(d))
    .filter((s) => s.status === "open" && s.startAt.toMillis() > now)
    .sort((a, b) => a.startAt.toMillis() - b.startAt.toMillis());
}

export async function listShelterSlots(shelterId: string): Promise<WalkSlot[]> {
  const snap = await getDocs(query(collection(db, "walk_slots"), where("animalShelter", "==", shelterId)));
  return snap.docs.map((d) => withId<WalkSlot>(d)).sort((a, b) => a.startAt.toMillis() - b.startAt.toMillis());
}

export async function createSlots(animal: Animal, slots: { start: Date; end: Date }[]) {
  for (let i = 0; i < slots.length; i += 400) {
    const batch = writeBatch(db);
    for (const s of slots.slice(i, i + 400)) {
      batch.set(doc(collection(db, "walk_slots")), {
        animal: animal.id,
        animalShelter: animal.animalShelter,
        startAt: Timestamp.fromDate(s.start),
        endAt: Timestamp.fromDate(s.end),
        status: "open",
        createdAt: serverTimestamp(),
      });
    }
    await batch.commit();
  }
}

export async function deleteOpenSlot(slotId: string) {
  // Només es pot esborrar si encara és lliure (ho comprova també la regla de seguretat)
  await runTransaction(db, async (tx) => {
    const ref = doc(db, "walk_slots", slotId);
    const s = await tx.get(ref);
    if (!s.exists() || s.data().status !== "open") throw new Error("slot_not_open");
    tx.delete(ref);
  });
}

export async function listMyWalks(uid: string): Promise<WalkBooking[]> {
  const snap = await getDocs(query(collection(db, "walk_slot_bookings"), where("user", "==", uid)));
  return snap.docs.map((d) => withId<WalkBooking>(d));
}

export async function listShelterWalkBookings(shelterId: string): Promise<WalkBooking[]> {
  const snap = await getDocs(query(collection(db, "walk_slot_bookings"), where("animalShelter", "==", shelterId)));
  return snap.docs.map((d) => withId<WalkBooking>(d));
}

/**
 * Reserva atòmica: marca la franja com a reservada i crea (o reutilitza, si se n'havia
 * anul·lat una) la reserva amb el mateix id. Si dues persones ho fan alhora, només una guanya.
 */
export async function bookSlot(input: {
  uid: string;
  slotId: string;
  animalName: string;
  userName: string;
  userEmail: string;
  userPhone: string;
}): Promise<"ok" | "taken" | "limit"> {
  const mine = await listMyWalks(input.uid);
  const active = mine.filter((b) => b.status === "booked" && b.startAt.toMillis() > Date.now()).length;
  if (active >= POLICY.walkMaxActivePerUser) return "limit";

  const slotRef = doc(db, "walk_slots", input.slotId);
  const bookingRef = doc(db, "walk_slot_bookings", input.slotId);
  try {
    return await runTransaction(db, async (tx) => {
      const slot = await tx.get(slotRef);
      if (!slot.exists() || slot.data().status !== "open") return "taken";
      const s = slot.data();
      tx.update(slotRef, { status: "booked" });
      tx.set(bookingRef, {
        slot: input.slotId,
        animal: s.animal,
        animalName: input.animalName,
        animalShelter: s.animalShelter,
        user: input.uid,
        userName: input.userName,
        userEmail: input.userEmail,
        userPhone: input.userPhone,
        startAt: s.startAt,
        endAt: s.endAt,
        status: "booked",
        cancelledBy: null,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      return "ok";
    });
  } catch (e) {
    // Si una altra persona l'ha agafat entremig, les regles rebutgen l'escriptura
    if ((e as { code?: string }).code === "permission-denied") return "taken";
    throw e;
  }
}

/** Anul·la una reserva i torna a deixar la franja lliure */
export async function cancelWalk(booking: WalkBooking, by: "user" | "shelter") {
  const batch = writeBatch(db);
  batch.update(doc(db, "walk_slot_bookings", booking.id), { status: "cancelled", cancelledBy: by, updatedAt: serverTimestamp() });
  batch.update(doc(db, "walk_slots", booking.slot), { status: "open" });
  await batch.commit();
}
