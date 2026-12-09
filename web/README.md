# Web I Love Pets Protectores

Web per demanar cita amb protectores (adopció, acollida i passejos). Next.js + Firebase (el mateix projecte que l'app Android), pensada per publicar a Vercel.

## Posar-la en marxa

1. Firebase Console → Configuració del projecte → afegeix una **app web** i copia'n la configuració.
2. Crea `web/.env.local` (o variables a Vercel):
   ```
   NEXT_PUBLIC_FIREBASE_API_KEY=...
   NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=ilpp-f1aa4.firebaseapp.com
   NEXT_PUBLIC_FIREBASE_PROJECT_ID=ilpp-f1aa4
   NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=ilpp-f1aa4.appspot.com
   NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=915824120292
   NEXT_PUBLIC_FIREBASE_APP_ID=...
   ```
3. `npm install && npm run dev`
4. A Vercel: "Root Directory" = `web`. Afegeix el domini de Vercel a Firebase Auth → Dominis autoritzats.

## Dades

Les col·leccions de l'app (`animals`, `animal_shelters`, `users`, `animal_categories`) només es llegeixen; la web crea usuaris amb el mateix format que l'app. Les cites van a col·leccions **noves**: `visit_requests`, `walk_slots`, `walk_slot_bookings`.

## Regles de seguretat

`firebase/firestore.rules` és el fitxer **complet** de regles de Firestore (app Android + web). Es publica sencer: Firebase Console → Firestore Database → Regles → enganxar-hi tot el contingut → Publicar. Tests (47, amb l'emulador; cal Java): `cd firebase && npm install && npm test`.

Dades de prova per a l'emulador: `npm run emulators` i, en una altra terminal, `npm run seed` (dins `firebase/`). A `web/.env.local` posa `NEXT_PUBLIC_USE_FIREBASE_EMULATORS=true`.

## Normes per defecte

A `src/lib/policy.ts` (es poden ajustar).
