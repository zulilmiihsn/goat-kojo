import { isIP } from "node:net";
import { NextResponse, type NextRequest } from "next/server";
import { applyCoronationBatch, getCoronationTotal, redisConfig } from "./redis";

export const dynamic = "force-dynamic";

const MAX_DELTA = 25;
const MAX_BODY_BYTES = 1024;
const UUID_V4 = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function json(body: Record<string, unknown>, status: number, headers: Record<string, string> = {}) {
  return NextResponse.json(body, {
    status,
    headers: { "Cache-Control": "no-store", ...headers },
  });
}

function unavailable(reason: string) {
  console.error(`Coronation counter unavailable: ${reason}`);
  return json({ count: null, version: 2 }, 503, { "Retry-After": "5" });
}

function failureReason(error: unknown) {
  return error instanceof Error && error.name === "TimeoutError" ? "timeout" : "redis_error";
}

function getClientIdentity(request: NextRequest): string | null {
  const forwarded = request.headers.get("x-vercel-forwarded-for")?.split(",")[0]?.trim();
  if (forwarded && isIP(forwarded)) return forwarded;
  if (process.env.NODE_ENV === "production") return null;
  return "127.0.0.1";
}

type ParsedBody =
  | { ok: true; delta: number; batchId?: string }
  | { ok: false; response: NextResponse };

async function readCoronationRequest(request: NextRequest): Promise<ParsedBody> {
  const mime = (request.headers.get("content-type") ?? "").split(";")[0]?.trim().toLowerCase();
  if (mime !== "application/json") {
    return { ok: false, response: json({ error: "Content-Type must be application/json." }, 415) };
  }
  if (!request.body) {
    return { ok: false, response: json({ error: "Request body is required." }, 400) };
  }

  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > MAX_BODY_BYTES) {
        await reader.cancel();
        return { ok: false, response: json({ error: "Request body is too large." }, 413) };
      }
      chunks.push(value);
    }
  } catch {
    return { ok: false, response: json({ error: "Request body could not be read." }, 400) };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(new TextDecoder().decode(Buffer.concat(chunks)));
  } catch {
    return { ok: false, response: json({ error: "Invalid JSON body." }, 400) };
  }
  if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) {
    return { ok: false, response: json({ error: "Request body must be a JSON object." }, 400) };
  }
  const keys = Object.keys(parsed);
  if (keys.some((key) => key !== "delta" && key !== "batchId")) {
    return { ok: false, response: json({ error: "Request body has unexpected properties." }, 400) };
  }
  const { delta, batchId } = parsed as { delta?: unknown; batchId?: unknown };
  if (typeof delta !== "number" || !Number.isInteger(delta) || delta < 1 || delta > MAX_DELTA) {
    return { ok: false, response: json({ error: `delta must be an integer between 1 and ${MAX_DELTA}.` }, 400) };
  }
  if (batchId !== undefined && (typeof batchId !== "string" || !UUID_V4.test(batchId))) {
    return { ok: false, response: json({ error: "batchId must be a UUID v4." }, 400) };
  }
  return { ok: true, delta, batchId: typeof batchId === "string" ? batchId : undefined };
}

export async function GET() {
  if (!redisConfig()) return unavailable("not_configured");
  try {
    const count = await getCoronationTotal();
    return json({ count, version: 2 }, 200);
  } catch (error) {
    return unavailable(failureReason(error));
  }
}

export async function POST(request: NextRequest) {
  if (!redisConfig()) return unavailable("not_configured");

  const parsed = await readCoronationRequest(request);
  if (!parsed.ok) return parsed.response;

  const identity = getClientIdentity(request);
  if (!identity) return unavailable("missing_identity");

  try {
    const outcome = await applyCoronationBatch({ identity, delta: parsed.delta, batchId: parsed.batchId });
    if (outcome.status === 409) {
      return json({ count: outcome.total, version: 2, duplicate: false, error: "Batch ID already used with a different delta." }, 409);
    }
    if (outcome.status === 429) {
      return json({ count: outcome.total, version: 2, limited: true }, 429, { "Retry-After": String(outcome.retryAfter) });
    }
    return json({ count: outcome.total, version: 2, duplicate: outcome.duplicate }, 200);
  } catch (error) {
    return unavailable(failureReason(error));
  }
}
