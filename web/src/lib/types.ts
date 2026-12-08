import type { Timestamp } from "firebase/firestore";

/* ---------- Col·leccions existents (les fa servir l'app Android, no canviar-ne l'esquema) ---------- */

export interface Address {
  address?: string;
  city?: string;
  postalCode?: string;
}

export interface AnimalSchedule {
  startTime?: string;
  endTime?: string;
  canMon?: boolean;
  canTue?: boolean;
  canWed?: boolean;
  canThu?: boolean;
  canFri?: boolean;
  canSat?: boolean;
  canSun?: boolean;
}

/** animals/{id} */
export interface Animal {
  id: string;
  name: string;
  birthdate?: Timestamp | null;
  description?: string;
  imageUrl?: string;
  animalShelter: string;
  animalCategory?: string;
  address?: Address;
  details?: { gender?: string; breed?: string; type?: string; weight?: string };
  services?: { walks?: boolean; hosting?: boolean; adoption?: boolean };
  schedule?: AnimalSchedule;
}

/** animal_shelters/{uid}: mateix id que l'usuari protectora */
export interface AnimalShelter {
  id: string;
  name?: string;
  email?: string;
  phone?: string;
  imageUrl?: string;
  address?: Address;
}

/** animal_categories/{id} */
export interface AnimalCategory {
  id: string;
  name?: string;
  names?: string;
  imageUrl?: string;
}

/** users/{uid} */
export interface UserProfile {
  id: string;
  name?: string;
  surname?: string;
  email?: string;
  photoUrl?: string;
  isAnimalShelter?: boolean;
}

/* ---------- Col·leccions noves (només web, additives) ---------- */

export type VisitType = "adoption" | "hosting";

export type VisitStatus =
  | "pending" // la persona ha proposat dia i hora
  | "counter_proposed" // la protectora proposa una altra data
  | "confirmed" // data acordada
  | "declined" // la protectora no la pot atendre
  | "cancelled"; // anul·lada per qualsevol de les dues parts

/** visit_requests/{uid_animalId_type}: cita per conèixer un animal (adopció o acollida) */
export interface VisitRequest {
  id: string;
  type: VisitType;
  animal: string;
  animalName: string;
  animalShelter: string;
  user: string;
  userName: string;
  userEmail: string;
  userPhone: string;
  userMessage: string;
  proposedAt: Timestamp;
  shelterProposedAt?: Timestamp | null;
  shelterMessage?: string;
  scheduledAt?: Timestamp | null;
  status: VisitStatus;
  cancelledBy?: "user" | "shelter" | null;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export type SlotStatus = "open" | "booked";

/** walk_slots/{id}: franja de passeig publicada per la protectora (lectura pública, sense dades personals) */
export interface WalkSlot {
  id: string;
  animal: string;
  animalShelter: string;
  startAt: Timestamp;
  endAt: Timestamp;
  status: SlotStatus;
  createdAt: Timestamp;
}

/** walk_slot_bookings/{slotId}: reserva d'una franja (mateix id que la franja) */
export interface WalkBooking {
  id: string;
  slot: string;
  animal: string;
  animalName: string;
  animalShelter: string;
  user: string;
  userName: string;
  userEmail: string;
  userPhone: string;
  startAt: Timestamp;
  endAt: Timestamp;
  status: "booked" | "cancelled";
  cancelledBy?: "user" | "shelter" | null;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}
