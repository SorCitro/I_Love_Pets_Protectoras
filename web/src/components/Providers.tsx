"use client";

import type { ReactNode } from "react";
import { I18nProvider } from "@/lib/i18n";
import { AuthProvider } from "@/lib/auth";
import { ConfigWarning } from "./ConfigWarning";

export function Providers({ children }: { children: ReactNode }) {
  return (
    <I18nProvider>
      <AuthProvider>
        <ConfigWarning />
        {children}
      </AuthProvider>
    </I18nProvider>
  );
}
