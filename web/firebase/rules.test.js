// Tests de les regles de Firestore per a les col·leccions noves de la web.
// S'executen contra l'emulador: `npm test` dins de web/firebase.
import { readFileSync } from "node:fs";
import { afterAll, beforeAll, beforeEach, describe, it } from "vitest";
import { assertFails, assertSucceeds, initializeTestEnvironment } from "@firebase/rules-unit-testing";
import { doc, getDoc, runTransaction, serverTimestamp, setDoc, Timestamp, updateDoc, deleteDoc, writeBatch } from "firebase/firestore";

const H = 3600 * 1000;
const at = (ms) => Timestamp.fromMillis(Date.now() + ms);

let env;
beforeAll(async () => {
  env = await initializeTestEnvironment({
    projectId: "demo-ilpp",
    firestore: { rules: readFileSync(new URL("./firestore.rules", import.meta.url), "utf8"), host: "127.0.0.1", port: 8080 },
  });
});
afterAll(() => env.cleanup());

beforeEach(async () => {
  await env.clearFirestore();
  await env.withSecurityRulesDisabled(async (ctx) => {
    const db = ctx.firestore();
    await setDoc(doc(db, "animals/rex"), { name: "Rex", animalShelter: "shelter1" });
    await setDoc(doc(db, "animal_shelters/shelter1"), { name: "Protectora 1" });
    await setDoc(doc(db, "walk_slots/slot1"), {
      animal: "rex", animalShelter: "shelter1", startAt: at(48 * H), endAt: at(49 * H), status: "open", createdAt: at(0),
    });
  });
});

const as = (uid) => env.authenticatedContext(uid).firestore();

const visit = (over = {}) => ({
  type: "adoption", animal: "rex", animalName: "Rex", animalShelter: "shelter1", user: "anna",
  userName: "Anna", userEmail: "anna@example.com", userPhone: "600000000", userMessage: "",
  proposedAt: at(48 * H), shelterProposedAt: null, shelterMessage: "", scheduledAt: null,
  status: "pending", cancelledBy: null, createdAt: serverTimestamp(), updatedAt: serverTimestamp(), ...over,
});

async function seedVisit(over = {}) {
  await env.withSecurityRulesDisabled((ctx) =>
    setDoc(doc(ctx.firestore(), "visit_requests/anna_rex_adoption"), { ...visit(), createdAt: at(0), updatedAt: at(0), ...over }),
  );
}

describe("visit_requests", () => {
  it("una persona pot demanar una visita", async () => {
    await assertSucceeds(setDoc(doc(as("anna"), "visit_requests/anna_rex_adoption"), visit()));
  });
  it("no es pot demanar en nom d'una altra persona", async () => {
    await assertFails(setDoc(doc(as("bob"), "visit_requests/anna_rex_adoption"), visit()));
  });
  it("l'id ha de coincidir", async () => {
    await assertFails(setDoc(doc(as("anna"), "visit_requests/qualsevol"), visit()));
  });
  it("la protectora ha de ser la de l'animal", async () => {
    await assertFails(setDoc(doc(as("anna"), "visit_requests/anna_rex_adoption"), visit({ animalShelter: "altra" })));
  });
  it("no es pot proposar amb menys de 24h", async () => {
    await assertFails(setDoc(doc(as("anna"), "visit_requests/anna_rex_adoption"), visit({ proposedAt: at(2 * H) })));
  });
  it("no es pot crear ja confirmada", async () => {
    await assertFails(setDoc(doc(as("anna"), "visit_requests/anna_rex_adoption"), visit({ status: "confirmed" })));
  });
  it("cal telèfon", async () => {
    await assertFails(setDoc(doc(as("anna"), "visit_requests/anna_rex_adoption"), visit({ userPhone: "" })));
  });
  it("la transacció de creació funciona (llegeix un document inexistent)", async () => {
    const db = as("anna");
    await assertSucceeds(
      runTransaction(db, async (tx) => {
        const ref = doc(db, "visit_requests/anna_rex_adoption");
        await tx.get(ref);
        tx.set(ref, visit());
      }),
    );
  });
  it("només la persona i la protectora la poden llegir", async () => {
    await seedVisit();
    await assertSucceeds(getDoc(doc(as("anna"), "visit_requests/anna_rex_adoption")));
    await assertSucceeds(getDoc(doc(as("shelter1"), "visit_requests/anna_rex_adoption")));
    await assertFails(getDoc(doc(as("bob"), "visit_requests/anna_rex_adoption")));
    await assertFails(getDoc(doc(env.unauthenticatedContext().firestore(), "visit_requests/anna_rex_adoption")));
  });
  it("la protectora confirma la data proposada", async () => {
    await seedVisit();
    const ref = doc(as("shelter1"), "visit_requests/anna_rex_adoption");
    const snap = await getDoc(ref);
    await assertSucceeds(updateDoc(ref, { status: "confirmed", scheduledAt: snap.data().proposedAt, shelterMessage: "Fins aviat", updatedAt: serverTimestamp() }));
  });
  it("la persona no es pot confirmar ella mateixa", async () => {
    await seedVisit();
    const ref = doc(as("anna"), "visit_requests/anna_rex_adoption");
    const snap = await getDoc(ref);
    await assertFails(updateDoc(ref, { status: "confirmed", scheduledAt: snap.data().proposedAt, updatedAt: serverTimestamp() }));
  });
  it("una altra protectora no la pot tocar", async () => {
    await seedVisit();
    await assertFails(updateDoc(doc(as("shelter2"), "visit_requests/anna_rex_adoption"), { status: "declined", shelterMessage: "", updatedAt: serverTimestamp() }));
  });
  it("contraproposta i acceptació", async () => {
    await seedVisit();
    const proposed = at(72 * H);
    await assertSucceeds(
      updateDoc(doc(as("shelter1"), "visit_requests/anna_rex_adoption"), {
        status: "counter_proposed", shelterProposedAt: proposed, shelterMessage: "Millor dijous", updatedAt: serverTimestamp(),
      }),
    );
    await assertFails(
      updateDoc(doc(as("anna"), "visit_requests/anna_rex_adoption"), { status: "confirmed", scheduledAt: at(10 * H), updatedAt: serverTimestamp() }),
    );
    await assertSucceeds(
      updateDoc(doc(as("anna"), "visit_requests/anna_rex_adoption"), { status: "confirmed", scheduledAt: proposed, updatedAt: serverTimestamp() }),
    );
  });
  it("la persona pot anul·lar", async () => {
    await seedVisit({ status: "confirmed" });
    await assertSucceeds(
      updateDoc(doc(as("anna"), "visit_requests/anna_rex_adoption"), { status: "cancelled", cancelledBy: "user", updatedAt: serverTimestamp() }),
    );
  });
  it("es pot tornar a demanar després d'anul·lar, però no si està activa", async () => {
    await seedVisit({ status: "pending" });
    await assertFails(setDoc(doc(as("anna"), "visit_requests/anna_rex_adoption"), visit()));
    await seedVisit({ status: "cancelled" });
    await assertSucceeds(setDoc(doc(as("anna"), "visit_requests/anna_rex_adoption"), visit()));
  });
  it("no es pot esborrar", async () => {
    await seedVisit();
    await assertFails(deleteDoc(doc(as("anna"), "visit_requests/anna_rex_adoption")));
  });
});

const booking = (over = {}) => ({
  slot: "slot1", animal: "rex", animalName: "Rex", animalShelter: "shelter1", user: "anna",
  userName: "Anna", userEmail: "anna@example.com", userPhone: "600000000",
  status: "booked", cancelledBy: null, createdAt: serverTimestamp(), updatedAt: serverTimestamp(), ...over,
});

async function book(uid) {
  const db = as(uid);
  return runTransaction(db, async (tx) => {
    const slotRef = doc(db, "walk_slots/slot1");
    const s = (await tx.get(slotRef)).data();
    tx.update(slotRef, { status: "booked" });
    tx.set(doc(db, "walk_slot_bookings/slot1"), booking({ user: uid, startAt: s.startAt, endAt: s.endAt }));
  });
}

describe("walk_slots i walk_slot_bookings", () => {
  it("les franges es poden llegir sense compte", async () => {
    await assertSucceeds(getDoc(doc(env.unauthenticatedContext().firestore(), "walk_slots/slot1")));
  });
  it("la protectora crea franges dels seus animals", async () => {
    const data = { animal: "rex", animalShelter: "shelter1", startAt: at(24 * H), endAt: at(25 * H), status: "open", createdAt: serverTimestamp() };
    await assertSucceeds(setDoc(doc(as("shelter1"), "walk_slots/nova"), data));
    await assertFails(setDoc(doc(as("shelter2"), "walk_slots/nova2"), { ...data, animalShelter: "shelter2" }));
    await assertFails(setDoc(doc(as("anna"), "walk_slots/nova3"), data));
  });
  it("reserva atòmica", async () => {
    await assertSucceeds(book("anna"));
    // Ja reservada: ningú més la pot agafar
    await assertFails(book("bob"));
  });
  it("no es pot marcar reservada sense crear la reserva", async () => {
    await assertFails(updateDoc(doc(as("anna"), "walk_slots/slot1"), { status: "booked" }));
  });
  it("no es pot crear una reserva sense ocupar la franja", async () => {
    let s;
    await env.withSecurityRulesDisabled(async (ctx) => {
      s = (await getDoc(doc(ctx.firestore(), "walk_slots/slot1"))).data();
    });
    await assertFails(setDoc(doc(as("anna"), "walk_slot_bookings/slot1"), booking({ startAt: s.startAt, endAt: s.endAt })));
  });
  it("la persona anul·la i la franja torna a quedar lliure; una altra la pot reservar", async () => {
    await book("anna");
    const db = as("anna");
    const b = writeBatch(db);
    b.update(doc(db, "walk_slot_bookings/slot1"), { status: "cancelled", cancelledBy: "user", updatedAt: serverTimestamp() });
    b.update(doc(db, "walk_slots/slot1"), { status: "open" });
    await assertSucceeds(b.commit());
    await assertSucceeds(book("bob"));
  });
  it("la protectora pot anul·lar una reserva", async () => {
    await book("anna");
    const db = as("shelter1");
    const b = writeBatch(db);
    b.update(doc(db, "walk_slot_bookings/slot1"), { status: "cancelled", cancelledBy: "shelter", updatedAt: serverTimestamp() });
    b.update(doc(db, "walk_slots/slot1"), { status: "open" });
    await assertSucceeds(b.commit());
  });
  it("una altra persona no pot anul·lar-la", async () => {
    await book("anna");
    const db = as("bob");
    const b = writeBatch(db);
    b.update(doc(db, "walk_slot_bookings/slot1"), { status: "cancelled", cancelledBy: "user", updatedAt: serverTimestamp() });
    b.update(doc(db, "walk_slots/slot1"), { status: "open" });
    await assertFails(b.commit());
  });
  it("les reserves són privades", async () => {
    await book("anna");
    await assertSucceeds(getDoc(doc(as("shelter1"), "walk_slot_bookings/slot1")));
    await assertFails(getDoc(doc(as("bob"), "walk_slot_bookings/slot1")));
  });
  it("no es pot esborrar una franja reservada, sí una de lliure", async () => {
    await book("anna");
    await assertFails(deleteDoc(doc(as("shelter1"), "walk_slots/slot1")));
    await env.withSecurityRulesDisabled((ctx) =>
      setDoc(doc(ctx.firestore(), "walk_slots/slot2"), { animal: "rex", animalShelter: "shelter1", startAt: at(48 * H), endAt: at(49 * H), status: "open", createdAt: at(0) }),
    );
    await assertSucceeds(deleteDoc(doc(as("shelter1"), "walk_slots/slot2")));
  });
  it("no es pot reservar una franja que comença d'aquí menys de 2h", async () => {
    await env.withSecurityRulesDisabled((ctx) => updateDoc(doc(ctx.firestore(), "walk_slots/slot1"), { startAt: at(H), endAt: at(2 * H) }));
    await assertFails(book("anna"));
  });
});
