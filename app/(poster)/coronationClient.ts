export const CORONATION_KEY = "joel-kojo-coronations";

const GET_TIMEOUT_MS = 4000;
const POST_TIMEOUT_MS = 5000;

export function readLocalCount(): number {
  try {
    if (typeof window === "undefined") return 0;
    const stored = Number(window.localStorage.getItem(CORONATION_KEY));
    return Number.isFinite(stored) && stored > 0 ? Math.floor(stored) : 0;
  } catch {
    return 0;
  }
}

export function writeLocalCount(count: number): void {
  try {
    window.localStorage.setItem(CORONATION_KEY, String(count));
  } catch {
    // Ignore storage errors; the in-memory count still advances.
  }
}

export function removeLocalCount(): void {
  try {
    window.localStorage.removeItem(CORONATION_KEY);
  } catch {
    // Ignore storage errors.
  }
}

export function isSafeCount(value: unknown): value is number {
  return typeof value === "number" && Number.isSafeInteger(value) && value >= 0;
}

export function parseRetryAfterMs(response: Response): number {
  const retryAfter = Number(response.headers.get("Retry-After"));
  return (Number.isFinite(retryAfter) && retryAfter > 0 ? retryAfter : 60) * 1000;
}

export async function fetchCoronationTotal(): Promise<{ count: number; serverV2: boolean }> {
  const response = await fetch("/api/coronations", {
    cache: "no-store",
    signal: AbortSignal.timeout(GET_TIMEOUT_MS),
  });
  const data = (await response.json().catch(() => null)) as { count?: unknown; version?: unknown } | null;
  if (!response.ok || !data || !isSafeCount(data.count)) {
    throw new Error("Total unavailable.");
  }
  return { count: data.count, serverV2: data.version === 2 };
}

export async function postCoronationBatch(
  delta: number,
  batchId: string | null,
): Promise<{ response: Response; count: number | null }> {
  const response = await fetch("/api/coronations", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(batchId ? { delta, batchId } : { delta }),
    signal: AbortSignal.timeout(POST_TIMEOUT_MS),
  });
  const data = (await response.json().catch(() => null)) as { count?: unknown } | null;
  return { response, count: data && isSafeCount(data.count) ? data.count : null };
}

export function sendKeepaliveBatch(delta: number, batchId: string | null): void {
  void fetch("/api/coronations", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(batchId ? { delta, batchId } : { delta }),
    keepalive: true,
  }).catch(() => {});
}
