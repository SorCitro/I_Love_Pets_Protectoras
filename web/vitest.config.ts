import { defineConfig } from "vitest/config";

// Els tests de regles (firebase/) tenen el seu propi package i necessiten l'emulador.
export default defineConfig({ test: { include: ["src/**/*.test.ts"] } });
