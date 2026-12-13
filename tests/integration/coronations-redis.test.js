import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { RedisClient } from "bun";
import { CORONATION_EVAL_SCRIPT } from "../../app/api/coronations/redis.ts";

const REDIS_URL = process.env.TEST_REDIS_URL ?? "redis://127.0.0.1:6389";
const client = new RedisClient(REDIS_URL);
const prefix = `joel-kojo:test:${crypto.randomUUID().slice(0, 8)}`;

function keys(suffix) {
  return {
    total: `${prefix}:total:${suffix}`,
    rate: `${prefix}:rl:${suffix}`,
    batch: (id) => `${prefix}:batch:${id}`,
  };
}

async function applyBatch({ delta, batchId = "", totalKey, rateKey, batchKey }) {
  const keysList = batchKey ? [totalKey, rateKey, batchKey] : [totalKey, rateKey];
  return client.send("EVAL", [
    CORONATION_EVAL_SCRIPT,
    String(keysList.length),
    ...keysList,
    String(delta),
    "300",
    batchId,
  ]);
}

beforeAll(async () => {
  await client.ping();
});

afterAll(async () => {
  const existing = await client.keys(`${prefix}:*`);
  if (existing.length > 0) await client.del(...existing);
  client.close();
});

describe("coronation EVAL transaction", () => {
  test("legacy-mode batch increments a pre-existing total", async () => {
    const k = keys("legacy");
    await client.set(k.total, 100);
    const [status, total] = await applyBatch({ delta: 1, totalKey: k.total, rateKey: k.rate, batchKey: "" });
    expect(status).toBe(200);
    expect(total).toBe(101);
  });

  test("20 concurrent retries of one batch increment exactly once", async () => {
    const k = keys("dup");
    const batchId = crypto.randomUUID();
    const results = await Promise.all(
      Array.from({ length: 20 }, () => applyBatch({ delta: 5, batchId, totalKey: k.total, rateKey: k.rate, batchKey: k.batch(batchId) })),
    );
    for (const [status, total] of results) {
      expect(status).toBe(200);
      expect(total).toBe(5);
    }
    expect(results.filter((r) => r[2] === 0).length).toBe(1);
    expect(Number(await client.get(k.total))).toBe(5);
    expect(Number(await client.get(k.rate))).toBe(5);
  });

  test("20 distinct batches of 25 stop exactly at the 300 limit", async () => {
    const k = keys("limit");
    const results = await Promise.all(
      Array.from({ length: 20 }, (_, i) => {
        const batchId = crypto.randomUUID();
        return applyBatch({ delta: 25, batchId, totalKey: k.total, rateKey: k.rate, batchKey: k.batch(batchId) });
      }),
    );
    expect(results.filter((r) => r[0] === 200).length).toBe(12);
    expect(results.filter((r) => r[0] === 429).length).toBe(8);
    expect(Number(await client.get(k.total))).toBe(300);
    expect(Number(await client.get(k.rate))).toBe(300);
  });

  test("retrying an accepted batch still succeeds when quota is full", async () => {
    const k = keys("retry-full");
    const batchId = crypto.randomUUID();
    const first = await applyBatch({ delta: 25, batchId, totalKey: k.total, rateKey: k.rate, batchKey: k.batch(batchId) });
    expect(first[0]).toBe(200);
    await client.set(k.rate, 300);
    const retry = await applyBatch({ delta: 25, batchId, totalKey: k.total, rateKey: k.rate, batchKey: k.batch(batchId) });
    expect(retry[0]).toBe(200);
    expect(retry[2]).toBe(1);
    expect(Number(await client.get(k.total))).toBe(25);
  });

  test("same batch id with a different delta conflicts", async () => {
    const k = keys("conflict");
    const batchId = crypto.randomUUID();
    await applyBatch({ delta: 5, batchId, totalKey: k.total, rateKey: k.rate, batchKey: k.batch(batchId) });
    const conflict = await applyBatch({ delta: 7, batchId, totalKey: k.total, rateKey: k.rate, batchKey: k.batch(batchId) });
    expect(conflict[0]).toBe(409);
    expect(Number(await client.get(k.total))).toBe(5);
  });

  test("rate and dedup keys carry bounded TTLs", async () => {
    const k = keys("ttl");
    const batchId = crypto.randomUUID();
    await applyBatch({ delta: 3, batchId, totalKey: k.total, rateKey: k.rate, batchKey: k.batch(batchId) });
    const rateTtl = await client.ttl(k.rate);
    const batchTtl = await client.ttl(k.batch(batchId));
    expect(rateTtl).toBeGreaterThanOrEqual(1);
    expect(rateTtl).toBeLessThanOrEqual(60);
    expect(batchTtl).toBeGreaterThanOrEqual(1);
    expect(batchTtl).toBeLessThanOrEqual(600);
  });
});
