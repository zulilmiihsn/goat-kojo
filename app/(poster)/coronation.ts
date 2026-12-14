"use client";

import { createContext, useContext, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { CORONATION_KEY } from "./coronationClient";
import {
  createCoronationCounter,
  type CoronationMode,
  type CoronationSnapshot,
  type CoronationStore,
} from "./coronationStore";

export { CORONATION_KEY, createCoronationCounter, type CoronationMode, type CoronationSnapshot, type CoronationStore };

const MAX_FLOATS = 14;
const FLOAT_LIFETIME_MS = 1300;

export type CoronationFloat = { id: number; x: number; drift: number; tilt: number; size: number };

export const CoronationContext = createContext<CoronationStore | null>(null);

export function useCoronationCounter() {
  const store = useContext(CoronationContext);
  if (!store) throw new Error("useCoronationCounter must be used within CoronationProvider.");
  const snapshot = useSyncExternalStore(store.subscribe, store.getSnapshot, store.getServerSnapshot);
  return { ...snapshot, coronate: store.coronate, resetLocal: store.resetLocal };
}

export function useCoronationFloats(motion: boolean) {
  const [floats, setFloats] = useState<CoronationFloat[]>([]);
  const timers = useRef(new Map<number, ReturnType<typeof setTimeout>>());
  const idRef = useRef(0);

  useEffect(() => {
    const activeTimers = timers.current;
    return () => {
      activeTimers.forEach((timer) => clearTimeout(timer));
      activeTimers.clear();
    };
  }, []);

  function spawnFloat() {
    if (!motion) return;
    const id = ++idRef.current;
    const item: CoronationFloat = {
      id,
      x: 20 + Math.random() * 60,
      drift: (Math.random() - 0.5) * 70,
      tilt: (Math.random() - 0.5) * 40,
      size: 0.8 + Math.random() * 0.6,
    };
    setFloats((prev) => [...prev.slice(-(MAX_FLOATS - 1)), item]);
    const timer = setTimeout(() => {
      timers.current.delete(id);
      setFloats((prev) => prev.filter((float) => float.id !== id));
    }, FLOAT_LIFETIME_MS);
    timers.current.set(id, timer);
  }

  return { floats, spawnFloat };
}
