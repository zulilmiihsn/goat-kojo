"use client";

import { createContext, useContext, useEffect, useRef, useState, useSyncExternalStore } from "react";

export const CORONATION_KEY = "joel-kojo-coronations";

const FLUSH_DELAY_MS = 700;
const MAX_BATCH = 25;
const GET_TIMEOUT_MS = 4000;
const RETRY_DELAY_MS = 1000;
const MAX_FLOATS = 14;
const FLOAT_LIFETIME_MS = 1300;

export type CoronationMode = "loading" | "global" | "local";
export type CoronationSnapshot = {
  total: number | null;
  mode: CoronationMode;
  limitedUntil: number | null;
  syncError: string | null;
};
export type CoronationStore = {
  subscribe: (listener: () => void) => () => void;
  getSnapshot: () => CoronationSnapshot;
  getServerSnapshot: () => CoronationSnapshot;
  coronate: () => void;
  resetLocal: () => void;
  dispose: () => void;
};
export type CoronationFloat = { id: number; x: number; drift: number; tilt: number; size: number };

export const CoronationContext = createContext<CoronationStore | null>(null);

const SERVER_SNAPSHOT: CoronationSnapshot = { total: null, mode: "loading", limitedUntil: null, syncError: null };

type InFlight = { batchId: string | null; delta: number; attempts: number; handedOff?: boolean };

function readLocalCount() {
  try {
    if (typeof window === "undefined") return 0;
    const stored = Number(window.localStorage.getItem(CORONATION_KEY));
    return Number.isFinite(stored) && stored > 0 ? Math.floor(stored) : 0;
  } catch {
    return 0;
  }
}

function writeLocalCount(count: number) {
  try {
    window.localStorage.setItem(CORONATION_KEY, String(count));
  } catch {
    // Ignore storage errors; the in-memory count still advances.
  }
}

function removeLocalCount() {
  try {
    window.localStorage.removeItem(CORONATION_KEY);
  } catch {
    // Ignore storage errors.
  }
}

function isSafeCount(value: unknown): value is number {
  return typeof value === "number" && Number.isSafeInteger(value) && value >= 0;
}

export function createCoronationCounter(): CoronationStore {
  let mode: CoronationMode = "loading";
  let confirmedCount: number | null = null;
  let localCount = readLocalCount();
  let pending = 0;
  let leavePendingDelta = 0;
  let inFlight: InFlight | null = null;
  let limitedUntil: number | null = null;
  let syncError: string | null = null;
  let serverV2 = false;
  let started = false;
  let disposed = false;
  let generation = 0;
  let flushTimer: ReturnType<typeof setTimeout> | undefined;
  let retryTimer: ReturnType<typeof setTimeout> | undefined;
  let limitTimer: ReturnType<typeof setTimeout> | undefined;

  const listeners = new Set<() => void>();
  let snapshot: CoronationSnapshot = SERVER_SNAPSHOT;

  function displayTotal(): number | null {
    if (mode === "global") return (confirmedCount ?? 0) + pending + (inFlight?.delta ?? 0) + leavePendingDelta;
    if (mode === "local") return localCount;
    return null;
  }

  function emit() {
    const next: CoronationSnapshot = { total: displayTotal(), mode, limitedUntil, syncError };
    if (
      next.total !== snapshot.total ||
      next.mode !== snapshot.mode ||
      next.limitedUntil !== snapshot.limitedUntil ||
      next.syncError !== snapshot.syncError
    ) {
      snapshot = Object.freeze(next);
      listeners.forEach((listener) => listener());
    }
  }

  function isLimited() {
    return limitedUntil !== null && Date.now() < limitedUntil;
  }

  function scheduleFlush() {
    if (disposed) return;
    clearTimeout(flushTimer);
    flushTimer = setTimeout(() => {
      void flush();
    }, FLUSH_DELAY_MS);
  }

  async function loadTotal(): Promise<boolean> {
    const gen = ++generation;
    try {
      const response = await fetch("/api/coronations", {
        cache: "no-store",
        signal: AbortSignal.timeout(GET_TIMEOUT_MS),
      });
      const data = (await response.json().catch(() => null)) as { count?: unknown; version?: unknown } | null;
      if (gen !== generation || disposed) return false;
      if (!response.ok || !data || !isSafeCount(data.count)) {
        throw new Error("Total unavailable.");
      }
      mode = "global";
      confirmedCount = data.count;
      serverV2 = data.version === 2;
      leavePendingDelta = 0;
      emit();
      return true;
    } catch {
      if (gen !== generation) return false;
      if (mode === "loading") {
        mode = "local";
        syncError = "unavailable";
        emit();
      }
      return false;
    }
  }

  async function flush() {
    if (disposed || mode !== "global" || inFlight || pending === 0 || isLimited()) return;
    const delta = Math.min(pending, MAX_BATCH);
    pending -= delta;
    inFlight = { batchId: serverV2 ? crypto.randomUUID() : null, delta, attempts: 0 };
    emit();
    await sendInFlight();
  }

  function settleHandedOff(flight: InFlight) {
    if (flight.handedOff) {
      flight.handedOff = false;
      leavePendingDelta = Math.max(0, leavePendingDelta - flight.delta);
    }
  }

  async function sendInFlight() {
    const flight = inFlight;
    if (!flight) return;
    let response: Response;
    try {
      response = await fetch("/api/coronations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(flight.batchId ? { delta: flight.delta, batchId: flight.batchId } : { delta: flight.delta }),
        signal: AbortSignal.timeout(5000),
      });
    } catch {
      await handleSendFailure(flight);
      return;
    }

    const data = (await response.json().catch(() => null)) as { count?: unknown } | null;

    if (response.status === 200 && data && isSafeCount(data.count)) {
      settleHandedOff(flight);
      generation++;
      confirmedCount = data.count;
      if (inFlight === flight) inFlight = null;
      syncError = null;
      emit();
      if (pending > 0) void flush();
      return;
    }

    if (response.status === 429) {
      settleHandedOff(flight);
      if (data && isSafeCount(data.count)) {
        generation++;
        confirmedCount = data.count;
      }
      if (inFlight === flight) inFlight = null;
      pending = 0;
      const retryAfter = Number(response.headers.get("Retry-After"));
      limitedUntil = Date.now() + (Number.isFinite(retryAfter) && retryAfter > 0 ? retryAfter : 60) * 1000;
      syncError = "limited";
      emit();
      clearTimeout(limitTimer);
      limitTimer = setTimeout(() => {
        limitedUntil = null;
        if (syncError === "limited") syncError = null;
        emit();
        if (pending > 0) scheduleFlush();
      }, Math.max(0, limitedUntil - Date.now()));
      return;
    }

    if (response.status === 400 || response.status === 409 || response.status === 413 || response.status === 415) {
      settleHandedOff(flight);
      if (response.status === 409 && data && isSafeCount(data.count)) {
        generation++;
        confirmedCount = data.count;
      }
      if (inFlight === flight) inFlight = null;
      syncError = "sync_failed";
      emit();
      if (pending > 0 && !isLimited()) scheduleFlush();
      return;
    }

    await handleSendFailure(flight);
  }

  async function handleSendFailure(flight: InFlight) {
    if (flight.handedOff) {
      settleHandedOff(flight);
      return;
    }
    if (inFlight !== flight) return;
    if (serverV2 && flight.attempts < 1) {
      flight.attempts += 1;
      retryTimer = setTimeout(() => {
        void sendInFlight();
      }, RETRY_DELAY_MS);
      return;
    }
    inFlight = null;
    syncError = "sync_failed";
    emit();
    const reconciled = await loadTotal();
    if (reconciled && pending > 0 && !isLimited()) scheduleFlush();
  }

  function flushOnLeave() {
    if (mode !== "global" || isLimited()) return;
    if (inFlight && !inFlight.batchId) return;
    const batches: Array<{ delta: number; batchId: string | null }> = [];
    if (inFlight) {
      inFlight.handedOff = true;
      batches.push({ delta: inFlight.delta, batchId: inFlight.batchId });
      leavePendingDelta += inFlight.delta;
      inFlight = null;
    }
    if (pending > 0) {
      let remaining = pending;
      pending = 0;
      while (remaining > 0) {
        const delta = Math.min(remaining, MAX_BATCH);
        remaining -= delta;
        batches.push({ delta, batchId: serverV2 ? crypto.randomUUID() : null });
        leavePendingDelta += delta;
      }
    }
    if (batches.length === 0) return;
    clearTimeout(flushTimer);
    clearTimeout(retryTimer);
    emit();
    for (const batch of batches) {
      void fetch("/api/coronations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(batch.batchId ? { delta: batch.delta, batchId: batch.batchId } : { delta: batch.delta }),
        keepalive: true,
      }).catch(() => {});
    }
  }

  function onPageShow(event: PageTransitionEvent) {
    if (event.persisted && mode === "global") void loadTotal();
  }

  function onVisibilityChange() {
    if (document.visibilityState === "hidden") {
      flushOnLeave();
    } else if (mode === "global") {
      void loadTotal();
    }
  }

  function start() {
    if (started) return;
    started = true;
    disposed = false;
    if (typeof window !== "undefined") {
      window.addEventListener("pagehide", flushOnLeave);
      window.addEventListener("pageshow", onPageShow);
    }
    if (typeof document !== "undefined") {
      document.addEventListener("visibilitychange", onVisibilityChange);
    }
    void loadTotal().then((ok) => {
      if (ok && pending > 0) scheduleFlush();
    });
  }

  function dispose() {
    disposed = true;
    generation++;
    if (typeof window !== "undefined") {
      window.removeEventListener("pagehide", flushOnLeave);
      window.removeEventListener("pageshow", onPageShow);
    }
    if (typeof document !== "undefined") {
      document.removeEventListener("visibilitychange", onVisibilityChange);
    }
    clearTimeout(flushTimer);
    clearTimeout(retryTimer);
    clearTimeout(limitTimer);
    listeners.clear();
    started = false;
  }

  const store: CoronationStore = {
    subscribe(listener) {
      listeners.add(listener);
      if (listeners.size === 1) start();
      return () => {
        listeners.delete(listener);
      };
    },
    getSnapshot() {
      return snapshot;
    },
    getServerSnapshot() {
      return SERVER_SNAPSHOT;
    },
    coronate() {
      localCount += 1;
      writeLocalCount(localCount);
      if (mode === "local") {
        emit();
        return;
      }
      pending += 1;
      if (mode === "global") {
        if (pending >= MAX_BATCH && !inFlight) {
          clearTimeout(flushTimer);
          void flush();
        } else {
          scheduleFlush();
        }
      }
      emit();
    },
    resetLocal() {
      localCount = 0;
      removeLocalCount();
      emit();
    },
    dispose,
  };

  return store;
}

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

  useEffect(
    () => () => {
      timers.current.forEach((timer) => clearTimeout(timer));
      timers.current.clear();
    },
    [],
  );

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
