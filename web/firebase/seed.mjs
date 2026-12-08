// Dades de prova per a l'emulador local (NO s'executa mai contra el projecte real).
// Ús: amb els emuladors engegats (npm run emulators), `node seed.mjs`.
import { initializeTestEnvironment } from "@firebase/rules-unit-testing";
import { doc, setDoc, Timestamp } from "firebase/firestore";

const AUTH = "http://127.0.0.1:9099";
const PROJECT = "demo-ilpp";

async function createUser(email, password, displayName) {
  const r = await fetch(`${AUTH}/identitytoolkit.googleapis.com/v1/accounts:signUp?key=demo`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ email, password, displayName, returnSecureToken: true }),
  });
  const j = await r.json();
  if (!j.localId) throw new Error(JSON.stringify(j));
  return j.localId;
}

const env = await initializeTestEnvironment({ projectId: PROJECT, firestore: { host: "127.0.0.1", port: 8080 } });
const shelter = await createUser("protectora@demo.cat", "demo1234", "Protectora Demo");
const anna = await createUser("anna@demo.cat", "demo1234", "Anna Puig");

const years = (n) => Timestamp.fromMillis(Date.now() - n * 365.25 * 864e5);
const week = { canMon: true, canTue: false, canWed: true, canThu: false, canFri: true, canSat: true, canSun: false, startTime: "10:00", endTime: "13:00" };

await env.withSecurityRulesDisabled(async (ctx) => {
  const db = ctx.firestore();
  await setDoc(doc(db, "users", shelter), { name: "Protectora Demo", surname: "", email: "protectora@demo.cat", photoUrl: "", isAnimalShelter: true });
  await setDoc(doc(db, "animal_shelters", shelter), {
    name: "Protectora Demo", email: "protectora@demo.cat", phone: "934 000 000", imageUrl: "",
    address: { address: "Carrer dels Gossos, 12", city: "Sabadell", postalCode: "08201" },
  });
  await setDoc(doc(db, "users", anna), { name: "Anna", surname: "Puig", email: "anna@demo.cat", photoUrl: "", isAnimalShelter: false });
  await setDoc(doc(db, "animal_categories", "dog"), { name: "Gossos" });
  await setDoc(doc(db, "animal_categories", "cat"), { name: "Gats" });
  await setDoc(doc(db, "animal_categories", "other"), { name: "Altres" });
  const animals = [
    ["fuet", "Fuet", "dog", "/demo/dog.jpg", 3, "Mascle", "Mestís", "18kg", { adoption: true, hosting: true, walks: true }, "Molt afectuós i juganer. S'entén bé amb altres gossos i li encanta córrer per la muntanya."],
    ["maduixa", "Maduixa", "cat", "/demo/cat.jpg", 2, "Femella", "Europea", "4kg", { adoption: true, hosting: false, walks: false }, "Tranquil·la i curiosa. Ideal per a un pis sense gaire soroll."],
    ["calcot", "Calçot", "dog", "/demo/perro.jpg", 8, "Mascle", "Podenc", "22kg", { adoption: true, hosting: true, walks: true }, "Gran i assossegat, busca una família que li doni una jubilació còmoda."],
    ["brownie", "Brownie", "other", "/demo/rabbit.jpg", 1, "Femella", "Conill nan", "1,5kg", { adoption: true, hosting: true, walks: false }, "Petita i sociable. Necessita espai per saltar cada dia."],
  ];
  for (const [id, name, cat, img, age, gender, breed, weight, services, desc] of animals) {
    await setDoc(doc(db, "animals", id), {
      name, birthdate: years(age), description: desc, imageUrl: img, animalShelter: shelter, animalCategory: cat,
      address: { address: "Carrer dels Gossos, 12", city: "Sabadell", postalCode: "08201" },
      details: { gender, breed, type: cat, weight }, services, schedule: week,
    });
  }
});
await env.cleanup();
console.log("Dades de prova creades. Protectora: protectora@demo.cat / demo1234 · Persona: anna@demo.cat / demo1234");
