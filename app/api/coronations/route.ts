import { createHash } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";

export const dynamic = "force-dynamic";

const TOTAL_KEY = "joel-kojo:coronations";
const MAX_DELTA = 25;
const RATE_LIMIT_PER_MINUTE = 300;

type RedisReply = { result?: unknown; error?: string };

function redisConfig() {
  const url = process.env.UPSTASH_REDIS_REST_URL ?? process.env.KV_REST_API_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN ?? process.env.KV_REST_API_TOKEN;
  return url && token ? { url: url.replace(/\/$/, ""), token } : null;
}

async function redis(commands: (string | number)[][]): Promise<RedisReply[]> {
  const config = redisConfig();
  if (!config) throw new Error("Counter storage is not configured.");
  const response = await fetch(`${config.url}/pipeline`, {
    method: "POST",
    headers: { Authorization: `Bearer ${config.token}`, "Content-Type": "application/json" },
    body: JSON.stringify(commands),
    cache: "no-store",
  });
  if (!response.ok) throw new Error(`Counter storage responded with ${response.status}.`);
  const replies = (await response.json()) as RedisReply[];
  const failed = replies.find((reply) => reply.error);
  if (failed) throw new Error(failed.error);
  return replies;
}

function toCount(value: unknown) {
  const count = Number(value ?? 0);
  return Number.isFinite(count) && count >= 0 ? Math.floor(count) : 0;
}

function clientKey(request: NextRequest) {
  const ip =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    request.headers.get("x-real-ip") ||
    "unknown";
  const digest = createHash("sha256").update(ip).digest("hex").slice(0, 24);
  return `joel-kojo:coronations:rl:${digest}`;
}

function unavailable(error: unknown) {
  console.error("Coronation counter unavailable:", error);
  return NextResponse.json({ count: null }, { status: 503 });
}

export async function GET() {
  if (!redisConfig()) return NextResponse.json({ count: null }, { status: 503 });
  try {
    const [total] = await redis([["GET", TOTAL_KEY]]);
    return NextResponse.json({ count: toCount(total.result) });
  } catch (error) {
    return unavailable(error);
  }
}

export async function POST(request: NextRequest) {
  if (!redisConfig()) return NextResponse.json({ count: null }, { status: 503 });

  let delta: unknown;
  try {
    delta = ((await request.json()) as { delta?: unknown }).delta;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }
  if (typeof delta !== "number" || !Number.isInteger(delta) || delta < 1 || delta > MAX_DELTA) {
    return NextResponse.json({ error: `delta must be an integer between 1 and ${MAX_DELTA}.` }, { status: 400 });
  }

  try {
    const rateKey = clientKey(request);
    const [used] = await redis([
      ["INCRBY", rateKey, delta],
      ["EXPIRE", rateKey, 60, "NX"],
    ]);
    if (toCount(used.result) > RATE_LIMIT_PER_MINUTE) {
      const [total] = await redis([["GET", TOTAL_KEY]]);
      return NextResponse.json({ count: toCount(total.result), limited: true }, { status: 429 });
    }

    const [total] = await redis([["INCRBY", TOTAL_KEY, delta]]);
    return NextResponse.json({ count: toCount(total.result) });
  } catch (error) {
    return unavailable(error);
  }
}
