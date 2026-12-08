"use client";

import { useState } from "react";

/** Moment de referència fix per a un render (evita cridar Date.now() durant el render) */
export function useNow(): number {
  const [now] = useState(() => Date.now());
  return now;
}
