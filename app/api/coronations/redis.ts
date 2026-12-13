import { createHash } from "node:crypto";

export const TOTAL_KEY = "joel-kojo:coronations";
export const RATE_LIMIT_PER_MINUTE = 300;
const REDIS_TIMEOUT_MS = 2000;

export const CORONATION_EVAL_SCRIPT = `
local delta = tonumber(ARGV[1])
local limit = tonumber(ARGV[2])
local totalKey = KEYS[1]
local rateKey = KEYS[2]
local batchKey = KEYS[3]
local totalRaw = redis.call('GET', totalKey)
local total = 0
if totalRaw then
  total = tonumber(totalRaw)
  if not total or total ~= math.floor(total) or total < 0 then return {500, 0, 0, 0} end
end
if batchKey then
  local prev = redis.call('GET', batchKey)
  if prev then
    if tonumber(prev) ~= delta then return {409, total, 0, 0} end
    local ttl = redis.call('TTL', rateKey)
    if ttl < 0 then ttl = 60 end
    return {200, total, 1, ttl}
  end
end
local usedRaw = redis.call('GET', rateKey)
local used = 0
if usedRaw then
  used = tonumber(usedRaw)
  if not used or used ~= math.floor(used) or used < 0 then return {500, 0, 0, 0} end
end
if used + delta > limit then
  local ttl = redis.call('TTL', rateKey)
  if ttl < 0 then ttl = 60 end
  return {429, total, 0, ttl}
end
redis.call('INCRBY', rateKey, delta)
if redis.call('TTL', rateKey) < 0 then redis.call('EXPIRE', rateKey, 60) end
total = redis.call('INCRBY', totalKey, delta)
if batchKey then redis.call('SET', batchKey, delta, 'EX', 600) end
return {200, total, 0, redis.call('TTL', rateKey)}
`;

export type BatchOutcome =
  | { status: 200; total: number; duplicate: boolean }
  | { status: 409; total: number }
  | { status: 429; total: number; retryAfter: number };

type RedisConfig = { url: string; token: string };

function pickConfig(url: string | undefined, token: string | undefined): RedisConfig | null {
  if (!url || !token) return null;
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    return null;
  }
  if (parsed.protocol !== "https:") return null;
  return { url: url.replace(/\/$/, ""), token };
}

export function redisConfig(): RedisConfig | null {
  return (
    pickConfig(process.env.UPSTASH_REDIS_REST_URL, process.env.UPSTASH_REDIS_REST_TOKEN) ??
    pickConfig(process.env.KV_REST_API_URL, process.env.KV_REST_API_TOKEN)
  );
}

export function rateKeyForIdentity(identity: string) {
  const digest = createHash("sha256").update(identity).digest("hex").slice(0, 24);
  return `joel-kojo:coronations:rl:${digest}`;
}

export function batchKeyForId(batchId: string) {
  return `joel-kojo:coronations:batch:${batchId}`;
}

async function redisCommand(command: Array<string | number>): Promise<unknown> {
  const config = redisConfig();
  if (!config) throw new Error("Counter storage is not configured.");
  const response = await fetch(config.url, {
    method: "POST",
    headers: { Authorization: `Bearer ${config.token}`, "Content-Type": "application/json" },
    body: JSON.stringify(command),
    cache: "no-store",
    redirect: "error",
    signal: AbortSignal.timeout(REDIS_TIMEOUT_MS),
  });
  if (!response.ok) throw new Error(`Counter storage responded with ${response.status}.`);
  const reply = (await response.json()) as { result?: unknown; error?: string };
  if (reply.error) throw new Error("Counter storage returned an error.");
  return reply.result;
}

function toSafeCount(value: unknown): number {
  const count = typeof value === "string" ? Number(value) : value;
  if (typeof count !== "number" || !Number.isSafeInteger(count) || count < 0) {
    throw new Error("Counter storage returned an invalid total.");
  }
  return count;
}

export async function getCoronationTotal(): Promise<number> {
  const result = await redisCommand(["GET", TOTAL_KEY]);
  if (result === null || result === undefined) return 0;
  return toSafeCount(result);
}

export async function applyCoronationBatch(input: {
  identity: string;
  delta: number;
  batchId?: string;
}): Promise<BatchOutcome> {
  const rateKey = rateKeyForIdentity(input.identity);
  const keys = input.batchId ? [TOTAL_KEY, rateKey, batchKeyForId(input.batchId)] : [TOTAL_KEY, rateKey];
  const result = await redisCommand([
    "EVAL",
    CORONATION_EVAL_SCRIPT,
    keys.length,
    ...keys,
    input.delta,
    RATE_LIMIT_PER_MINUTE,
    input.batchId ?? "",
  ]);
  if (!Array.isArray(result) || result.length < 2) {
    throw new Error("Counter storage returned an invalid batch reply.");
  }
  const [statusRaw, totalRaw, duplicateRaw, ttlRaw] = result;
  const status = Number(statusRaw);
  const total = toSafeCount(totalRaw);
  if (status === 200) {
    return { status: 200, total, duplicate: Number(duplicateRaw) === 1 };
  }
  if (status === 409) {
    return { status: 409, total };
  }
  if (status === 429) {
    const retryAfter = Number(ttlRaw);
    return { status: 429, total, retryAfter: Number.isFinite(retryAfter) && retryAfter > 0 ? Math.floor(retryAfter) : 60 };
  }
  throw new Error("Counter storage rejected the batch transaction.");
}
