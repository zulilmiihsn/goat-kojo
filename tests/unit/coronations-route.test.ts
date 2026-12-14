import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { createHash } from "node:crypto";
import { NextRequest } from "next/server";

process.env.UPSTASH_REDIS_REST_URL = "https://fake-redis.invalid";
process.env.UPSTASH_REDIS_REST_TOKEN = "test-token";
delete process.env.KV_REST_API_URL;
delete process.env.KV_REST_API_TOKEN;

const { GET, POST } = await import("../../app/api/coronations/route");

type RedisPayload = { result?: unknown; error?: string };
type RedisCommand = unknown[];

const UUID = "123e4567-e89b-42d3-a456-426614174000";
const realFetch = globalThis.fetch;
let calls: RedisCommand[] = [];
let replyFor: (body: RedisCommand) => RedisPayload = () => ({ result: null });

function installFetch(handler: (body: RedisCommand, init?: RequestInit) => Response | Promise<Response>): void {
  calls = [];
  globalThis.fetch = (async (_url: string | URL | Request, init?: RequestInit) => {
    const body = typeof init?.body === "string" ? (JSON.parse(init.body) as RedisCommand) : [];
    calls.push(body);
    return handler(body, init);
  }) as typeof fetch;
}

function redisReply(payload: RedisPayload): Response {
  return new Response(JSON.stringify(payload), { status: 200, headers: { "Content-Type": "application/json" } });
}

function postRequest(body: unknown, headers: Record<string, string> = {}): NextRequest {
  return new NextRequest("http://localhost/api/coronations", {
    method: "POST",
    headers: { "Content-Type": "application/json", ...headers },
    body: typeof body === "string" ? body : JSON.stringify(body),
  });
}

function setNodeEnv(value: string): void {
  (process.env as Record<string, string | undefined>).NODE_ENV = value;
}

beforeEach(() => {
  replyFor = () => ({ result: null });
  installFetch((body) => redisReply(replyFor(body)));
  setNodeEnv("test");
});

afterEach(() => {
  globalThis.fetch = realFetch;
});

describe("GET /api/coronations", () => {
  test("returns count, version 2, and no-store", async () => {
    replyFor = () => ({ result: "42" });
    const res = await GET();
    expect(res.status).toBe(200);
    expect(res.headers.get("cache-control")).toBe("no-store");
    expect(await res.json()).toEqual({ count: 42, version: 2 });
  });

  test("missing key counts as zero", async () => {
    replyFor = () => ({ result: null });
    const res = await GET();
    expect(await res.json()).toEqual({ count: 0, version: 2 });
  });

  test("redis error reply yields generic 503", async () => {
    replyFor = () => ({ error: "WRONGTYPE something secret-ish" });
    const res = await GET();
    expect(res.status).toBe(503);
    expect(res.headers.get("retry-after")).toBe("5");
    const body = (await res.json()) as { count: number | null };
    expect(body.count).toBeNull();
    expect(JSON.stringify(body)).not.toContain("secret-ish");
  });

  test("invalid totals yield 503", async () => {
    for (const bad of ["-1", "1.5", "not-a-number"]) {
      replyFor = () => ({ result: bad });
      const res = await GET();
      expect(res.status).toBe(503);
    }
  });
});

describe("POST /api/coronations validation", () => {
  test("rejects non-JSON content type with 415", async () => {
    const req = new NextRequest("http://localhost/api/coronations", {
      method: "POST",
      headers: { "Content-Type": "text/plain" },
      body: JSON.stringify({ delta: 1 }),
    });
    const res = await POST(req);
    expect(res.status).toBe(415);
    expect(calls.length).toBe(0);
  });

  test("rejects CORS-safelisted content-type smuggling with 415", async () => {
    const req = new NextRequest("http://localhost/api/coronations", {
      method: "POST",
      headers: { "Content-Type": "text/plain; x=application/json" },
      body: JSON.stringify({ delta: 1 }),
    });
    const res = await POST(req);
    expect(res.status).toBe(415);
    expect(calls.length).toBe(0);
  });

  test("rejects oversized body with 413", async () => {
    const req = postRequest({ delta: 1, batchId: UUID, pad: "x".repeat(1100) });
    const res = await POST(req);
    expect(res.status).toBe(413);
  });

  test("rejects malformed JSON with 400", async () => {
    const res = await POST(postRequest("{nope"));
    expect(res.status).toBe(400);
  });

  test("rejects array body and unknown keys with 400", async () => {
    expect((await POST(postRequest([1, 2]))).status).toBe(400);
    expect((await POST(postRequest({ delta: 1, extra: true }))).status).toBe(400);
  });

  test("rejects invalid delta values with 400", async () => {
    for (const delta of [0, 26, 1.5, "5", null]) {
      const res = await POST(postRequest({ delta }));
      expect(res.status).toBe(400);
    }
    expect(calls.length).toBe(0);
  });

  test("rejects invalid batchId with 400", async () => {
    for (const batchId of ["nope", 42, "123e4567-e89b-12d3-a456-426614174000"]) {
      const res = await POST(postRequest({ delta: 1, batchId }));
      expect(res.status).toBe(400);
    }
    expect(calls.length).toBe(0);
  });
});

describe("POST /api/coronations outcomes", () => {
  test("new batch returns total and uses hashed forwarded identity only", async () => {
    replyFor = () => ({ result: [200, 105, 0, 60] });
    const res = await POST(
      postRequest({ delta: 5, batchId: UUID }, { "x-vercel-forwarded-for": "203.0.113.7", "x-forwarded-for": "198.51.100.9" }),
    );
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ count: 105, version: 2, duplicate: false });
    const digest = createHash("sha256").update("203.0.113.7").digest("hex").slice(0, 24);
    const evalCall = calls.find((c) => c[0] === "EVAL");
    expect(JSON.stringify(evalCall)).toContain(`joel-kojo:coronations:rl:${digest}`);
    expect(JSON.stringify(evalCall)).not.toContain("198.51.100.9");
    expect(evalCall).toContain(`joel-kojo:coronations:batch:${UUID}`);
  });

  test("legacy delta-only POST still works", async () => {
    replyFor = () => ({ result: [200, 101, 0, 60] });
    const res = await POST(postRequest({ delta: 1 }));
    expect(res.status).toBe(200);
    expect(((await res.json()) as { count: number }).count).toBe(101);
  });

  test("duplicate batch passes through duplicate=true", async () => {
    replyFor = () => ({ result: [200, 105, 1, 42] });
    const res = await POST(postRequest({ delta: 5, batchId: UUID }, { "x-vercel-forwarded-for": "203.0.113.7" }));
    expect(await res.json()).toEqual({ count: 105, version: 2, duplicate: true });
  });

  test("batch conflict yields 409", async () => {
    replyFor = () => ({ result: [409, 100, 0, 0] });
    const res = await POST(postRequest({ delta: 5, batchId: UUID }, { "x-vercel-forwarded-for": "203.0.113.7" }));
    expect(res.status).toBe(409);
  });

  test("rate limited yields 429 with count and Retry-After", async () => {
    replyFor = () => ({ result: [429, 400, 0, 37] });
    const res = await POST(postRequest({ delta: 5, batchId: UUID }, { "x-vercel-forwarded-for": "203.0.113.7" }));
    expect(res.status).toBe(429);
    expect(res.headers.get("retry-after")).toBe("37");
    expect(await res.json()).toMatchObject({ count: 400, limited: true });
  });

  test("production without trusted identity fails closed before Redis", async () => {
    setNodeEnv("production");
    const res = await POST(postRequest({ delta: 1, batchId: UUID }));
    expect(res.status).toBe(503);
    expect(calls.length).toBe(0);
  });

  test("production with invalid forwarded IP fails closed", async () => {
    setNodeEnv("production");
    const res = await POST(postRequest({ delta: 1 }, { "x-vercel-forwarded-for": "not-an-ip" }));
    expect(res.status).toBe(503);
    expect(calls.length).toBe(0);
  });

  test("redis timeout yields 503", async () => {
    installFetch(() => {
      const error = new Error("The operation was aborted due to timeout");
      error.name = "TimeoutError";
      throw error;
    });
    const res = await POST(postRequest({ delta: 1 }, { "x-vercel-forwarded-for": "203.0.113.7" }));
    expect(res.status).toBe(503);
    expect(((await res.json()) as { count: number | null }).count).toBeNull();
  });
});
