import {
  fetchCoronationTotal,
  parseRetryAfterMs,
  postCoronationBatch,
  readLocalCount,
  removeLocalCount,
  sendKeepaliveBatch,
  writeLocalCount,
} from "./coronationClient";

const FLUSH_DELAY_MS = 700;
const MAX_BATCH = 25;
const RETRY_DELAY_MS = 1000;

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

const SERVER_SNAPSHOT: CoronationSnapshot = { total: null, mode: "loading", limitedUntil: null, syncError: null };

type InFlight = { batchId: string | null; delta: number; attempts: number; handedOff?: boolean };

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
      const result = await fetchCoronationTotal();
      if (gen !== generation || disposed) return false;
      mode = "global";
      confirmedCount = result.count;
      serverV2 = result.serverV2;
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
    let count: number | null;
    try {
      ({ response, count } = await postCoronationBatch(flight.delta, flight.batchId));
    } catch {
      await handleSendFailure(flight);
      return;
    }

    if (response.status === 200 && count !== null) {
      settleHandedOff(flight);
      generation++;
      confirmedCount = count;
      if (inFlight === flight) inFlight = null;
      syncError = null;
      emit();
      if (pending > 0) void flush();
      return;
    }

    if (response.status === 429) {
      settleHandedOff(flight);
      if (count !== null) {
        generation++;
        confirmedCount = count;
      }
      if (inFlight === flight) inFlight = null;
      pending = 0;
      limitedUntil = Date.now() + parseRetryAfterMs(response);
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
      if (response.status === 409 && count !== null) {
        generation++;
        confirmedCount = count;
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
      sendKeepaliveBatch(batch.delta, batch.batchId);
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

  return {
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
}
