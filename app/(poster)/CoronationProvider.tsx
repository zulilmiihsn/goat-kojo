"use client";

import { useEffect, useState, type ReactNode } from "react";
import { CoronationContext, createCoronationCounter } from "./coronation";

export default function CoronationProvider({ children }: { children: ReactNode }) {
  const [store] = useState(() => createCoronationCounter());

  useEffect(() => () => store.dispose(), [store]);

  return <CoronationContext.Provider value={store}>{children}</CoronationContext.Provider>;
}
