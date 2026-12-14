import { afterEach, beforeEach, describe, expect, jest, test } from "bun:test";
import { createCoronationCounter, type CoronationStore } from "../../app/(poster)/coronationStore";

if (typeof globalThis.window === "undefined") {
  (globalThis as unknown as { window: typeof globalThis }).window = globalThis;
}

type PostBody = { delta: number; batchId?: string };
type FetchCall = { method: string; body: PostBody | null; keepalive: boolean };
type Deferred<T> = { promise: Promise<T>; resolve: (value: T) => void; reject: (reason?: unknown) => void };
type StoreEntry = { store?: CoronationStore; unsubscribe: () => void };

const realFetch = globalThis.fetch;
let calls: FetchCall[] = [];
let getHandler: () => Response | Promise<Response> = () => {
  throw new Error("no GET handler");
};
let postHandler: (body: PostBody) => Response | Promise<Response> = () => {
  throw new Error("no POST handler");
};

function deferred<T>(): Deferred<T> {
  let resolve!: (value: T) => void;
  let reject!: (reason?: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

function jsonResponse(status: number, body: unknown, headers: Record<string, string> = {}): Response {
  return new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json", ...headers } });
}

async function tick(times = 20): Promise<void> {
  for (let i = 0; i < times; i++) await Promise.resolve();
}

async function advance(ms: number): Promise<void> {
  jest.advanceTimersByTime(ms);
  await tick();
}

function installFetch(): void {
  calls = [];
  globalThis.fetch = (async (_url: string | URL | Request, init: RequestInit = {}) => {
    const method = init.method ?? "GET";
    const body = typeof init.body === "string" ? (JSON.parse(init.body) as PostBody) : null;
    calls.push({ method, body, keepalive: Boolean(init.keepalive) });
    if (method === "GET" || !init.method) return getHandler();
    if (!body) throw new Error("missing POST body");
    return postHandler(body);
  }) as typeof fetch;
}

function startStore(): StoreEntry {
  const store = createCoronationCounter();
  const unsubscribe = store.subscribe(() => {});
  return { store, unsubscribe };
}

function postCalls(): FetchCall[] {
  return calls.filter((c) => c.method === "POST");
}

let stores: StoreEntry[] = [];

beforeEach(() => {
  jest.useFakeTimers();
  installFetch();
  stores = [];
});

afterEach(() => {
  for (const entry of stores) {
    entry.unsubscribe();
    entry.store?.dispose();
  }
  jest.useRealTimers();
  globalThis.fetch = realFetch;
});

function makeStore(): CoronationStore {
  const entry = startStore();
  stores.push(entry);
  if (!entry.store) throw new Error("store missing");
  return entry.store;
}

describe("coronation counter store", () => {
  test("C01: click flushes once after 700ms debounce", async () => {
    const get = deferred<Response>();
    getHandler = () => get.promise;
    postHandler = () => jsonResponse(200, { count: 101, version: 2, duplicate: false });
    const store = makeStore();
    get.resolve(jsonResponse(200, { count: 100, version: 2 }));
    await tick();
    expect(store.getSnapshot().total).toBe(100);
    store.coronate();
    expect(store.getSnapshot().total).toBe(101);
    await advance(699);
    expect(postCalls().length).toBe(0);
    await advance(1);
    await tick();
    expect(postCalls().length).toBe(1);
    expect(postCalls()[0].body?.delta).toBe(1);
    expect(store.getSnapshot().total).toBe(101);
  });

  test("C02: clicks during GET are queued and sent after load", async () => {
    const get = deferred<Response>();
    getHandler = () => get.promise;
    postHandler = (body) => jsonResponse(200, { count: 100 + body.delta, version: 2, duplicate: false });
    const store = makeStore();
    store.coronate();
    store.coronate();
    store.coronate();
    get.resolve(jsonResponse(200, { count: 100, version: 2 }));
    await tick();
    expect(store.getSnapshot().total).toBe(103);
    await advance(700);
    await tick();
    expect(postCalls().length).toBe(1);
    expect(postCalls()[0].body?.delta).toBe(3);
  });

  test("C03: GET failure falls back to local, zero POSTs", async () => {
    getHandler = () => jsonResponse(503, { count: null, version: 2 });
    postHandler = () => {
      throw new Error("must not POST");
    };
    const store = makeStore();
    await tick();
    store.coronate();
    store.coronate();
    await advance(3000);
    expect(store.getSnapshot().mode).toBe("local");
    expect(store.getSnapshot().total).toBe(2);
    expect(postCalls().length).toBe(0);
  });

  test("C04: unsubscribe before flush does not lose the batch (provider-owned)", async () => {
    getHandler = () => jsonResponse(200, { count: 50, version: 2 });
    postHandler = (body) => jsonResponse(200, { count: 50 + body.delta, version: 2, duplicate: false });
    const store = makeStore();
    await tick();
    store.coronate();
    stores[0].unsubscribe();
    await advance(701);
    await tick();
    expect(postCalls().length).toBe(1);
    expect(postCalls()[0].body?.delta).toBe(1);
  });

  test("C13: pagehide hands batch to keepalive exactly once, count does not drop", async () => {
    getHandler = () => jsonResponse(200, { count: 100, version: 2 });
    postHandler = (body) => jsonResponse(200, { count: 100 + body.delta, version: 2, duplicate: false });
    const store = makeStore();
    await tick();
    store.coronate();
    store.coronate();
    store.coronate();
    expect(store.getSnapshot().total).toBe(103);
    globalThis.window.dispatchEvent(new Event("pagehide"));
    await tick();
    expect(postCalls().length).toBe(1);
    expect(postCalls()[0].body?.delta).toBe(3);
    expect(postCalls()[0].keepalive).toBe(true);
    expect(store.getSnapshot().total).toBe(103);
    globalThis.window.dispatchEvent(new Event("pagehide"));
    await tick();
    expect(postCalls().length).toBe(1);
    await advance(2000);
    await tick();
    expect(postCalls().length).toBe(1);
  });

  test("C06: 25 fast clicks flush immediately as one batch", async () => {
    getHandler = () => jsonResponse(200, { count: 0, version: 2 });
    postHandler = (body) => jsonResponse(200, { count: body.delta, version: 2, duplicate: false });
    const store = makeStore();
    await tick();
    for (let i = 0; i < 25; i++) store.coronate();
    await tick();
    expect(postCalls().length).toBe(1);
    expect(postCalls()[0].body?.delta).toBe(25);
  });

  test("C07: sequential batches 25/25/7 with one in flight", async () => {
    getHandler = () => jsonResponse(200, { count: 0, version: 2 });
    const gates: Array<Deferred<Response>> = [];
    postHandler = () => {
      const d = deferred<Response>();
      gates.push(d);
      return d.promise;
    };
    const store = makeStore();
    await tick();
    for (let i = 0; i < 57; i++) store.coronate();
    await tick();
    expect(postCalls().length).toBe(1);
    expect(postCalls()[0].body?.delta).toBe(25);
    gates[0].resolve(jsonResponse(200, { count: 25, version: 2 }));
    await tick();
    expect(postCalls().length).toBe(2);
    gates[1].resolve(jsonResponse(200, { count: 50, version: 2 }));
    await tick();
    expect(postCalls().length).toBe(3);
    expect(postCalls()[2].body?.delta).toBe(7);
    gates[2].resolve(jsonResponse(200, { count: 57, version: 2 }));
    await tick();
    expect(store.getSnapshot().total).toBe(57);
  });

  test("C08: 429 rolls back optimistic total and cools down", async () => {
    getHandler = () => jsonResponse(200, { count: 100, version: 2 });
    postHandler = () => jsonResponse(429, { count: 100, version: 2, limited: true }, { "Retry-After": "30" });
    const store = makeStore();
    await tick();
    store.coronate();
    expect(store.getSnapshot().total).toBe(101);
    await advance(700);
    await tick();
    const snap = store.getSnapshot();
    expect(snap.total).toBe(100);
    expect(snap.limitedUntil).not.toBeNull();
    expect(snap.syncError).toBe("limited");
    store.coronate();
    await advance(2000);
    await tick();
    expect(postCalls().length).toBe(1);
  });

  test("C09: lower server total replaces optimistic total (no Math.max)", async () => {
    getHandler = () => jsonResponse(200, { count: 100, version: 2 });
    postHandler = () => jsonResponse(200, { count: 90, version: 2, duplicate: false });
    const store = makeStore();
    await tick();
    store.coronate();
    await advance(700);
    await tick();
    expect(store.getSnapshot().total).toBe(90);
  });

  test("C10: lost response retries with the same batchId exactly once", async () => {
    getHandler = () => jsonResponse(200, { count: 100, version: 2 });
    let attempts = 0;
    postHandler = () => {
      attempts += 1;
      if (attempts === 1) throw new Error("network lost after server accepted");
      return jsonResponse(200, { count: 105, version: 2, duplicate: true });
    };
    const store = makeStore();
    await tick();
    for (let i = 0; i < 5; i++) store.coronate();
    await advance(700);
    await tick();
    expect(postCalls().length).toBe(1);
    await advance(1000);
    await tick();
    expect(postCalls().length).toBe(2);
    expect(postCalls()[0].body?.batchId).toBe(postCalls()[1].body?.batchId);
    expect(store.getSnapshot().total).toBe(105);
  });

  test("C11: two failures reconcile once via GET, no retry loop", async () => {
    let getCount = 0;
    getHandler = () => {
      getCount += 1;
      return jsonResponse(200, { count: 100, version: 2 });
    };
    postHandler = () => {
      throw new Error("down");
    };
    const store = makeStore();
    await tick();
    store.coronate();
    await advance(700);
    await tick();
    await advance(1000);
    await tick();
    await advance(5000);
    await tick();
    expect(postCalls().length).toBe(2);
    expect(getCount).toBe(2);
    expect(store.getSnapshot().total).toBe(100);
    expect(store.getSnapshot().syncError).toBe("sync_failed");
  });

  test("C12: malformed 200 count is not treated as confirmation", async () => {
    getHandler = () => jsonResponse(200, { count: 100, version: 2 });
    postHandler = () => jsonResponse(200, { count: -5, version: 2 });
    const store = makeStore();
    await tick();
    store.coronate();
    await advance(700);
    await tick();
    await advance(1000);
    await tick();
    await advance(5000);
    await tick();
    expect(store.getSnapshot().total).toBe(100);
  });

  test("C16: resetLocal zeroes local mode; next click is 1", async () => {
    getHandler = () => jsonResponse(503, { count: null, version: 2 });
    const store = makeStore();
    await tick();
    store.coronate();
    store.coronate();
    store.coronate();
    expect(store.getSnapshot().total).toBe(3);
    store.resetLocal();
    expect(store.getSnapshot().total).toBe(0);
    store.coronate();
    expect(store.getSnapshot().total).toBe(1);
  });

  test("C18: 400 response is not retried and optimistic delta drops", async () => {
    getHandler = () => jsonResponse(200, { count: 100, version: 2 });
    postHandler = () => jsonResponse(400, { error: "bad" });
    const store = makeStore();
    await tick();
    store.coronate();
    await advance(700);
    await tick();
    await advance(4000);
    await tick();
    expect(postCalls().length).toBe(1);
    expect(store.getSnapshot().total).toBe(100);
    expect(store.getSnapshot().syncError).toBe("sync_failed");
  });

  test("C05: resubscribe after unmount keeps queue, no double POST", async () => {
    getHandler = () => jsonResponse(200, { count: 10, version: 2 });
    postHandler = (body) => jsonResponse(200, { count: 10 + body.delta, version: 2, duplicate: false });
    const store = makeStore();
    await tick();
    store.coronate();
    stores[0].unsubscribe();
    const unsubscribe2 = store.subscribe(() => {});
    stores.push({ unsubscribe: unsubscribe2 });
    await advance(700);
    await tick();
    expect(postCalls().length).toBe(1);
    expect(store.getSnapshot().total).toBe(11);
  });

  test("C14: bfcache pageshow reconciles without double counting", async () => {
    getHandler = () => jsonResponse(200, { count: 30, version: 2 });
    postHandler = (body) => jsonResponse(200, { count: 30 + body.delta, version: 2, duplicate: false });
    const store = makeStore();
    await tick();
    store.coronate();
    await advance(700);
    await tick();
    expect(store.getSnapshot().total).toBe(31);
    globalThis.window.dispatchEvent(Object.assign(new Event("pageshow"), { persisted: true }));
    await tick();
    expect(store.getSnapshot().total).toBe(30);
    expect(postCalls().length).toBe(1);
  });

  test("C15: throwing storage does not break coronate", async () => {
    getHandler = () => jsonResponse(200, { count: 7, version: 2 });
    postHandler = (body) => jsonResponse(200, { count: 7 + body.delta, version: 2, duplicate: false });
    const store = makeStore();
    await tick();
    const original = Object.getOwnPropertyDescriptor(globalThis, "localStorage");
    try {
      Object.defineProperty(globalThis, "localStorage", {
        configurable: true,
        value: {
          getItem: () => null,
          setItem: () => {
            throw new Error("quota");
          },
          removeItem: () => {},
        },
      });
      expect(() => store.coronate()).not.toThrow();
      expect(store.getSnapshot().total).toBe(8);
    } finally {
      if (original) Object.defineProperty(globalThis, "localStorage", original);
      else Reflect.deleteProperty(globalThis, "localStorage");
    }
  });

  test("C17: late stale GET response cannot overwrite newer total", async () => {
    const pending: Array<Deferred<Response>> = [];
    getHandler = () => {
      const d = deferred<Response>();
      pending.push(d);
      return d.promise;
    };
    const store = makeStore();
    pending[0].resolve(jsonResponse(200, { count: 100, version: 2 }));
    await tick();
    expect(store.getSnapshot().total).toBe(100);
    globalThis.window.dispatchEvent(Object.assign(new Event("pageshow"), { persisted: true }));
    globalThis.window.dispatchEvent(Object.assign(new Event("pageshow"), { persisted: true }));
    const newest = pending[pending.length - 1];
    const stale = pending[pending.length - 2];
    newest.resolve(jsonResponse(200, { count: 300, version: 2 }));
    await advance(50);
    await tick(100);
    stale.resolve(jsonResponse(200, { count: 200, version: 2 }));
    await advance(50);
    await tick(100);
    expect(store.getSnapshot().total).toBe(300);
  });

  test("C21: 409 syncs confirmed count and does not retry", async () => {
    getHandler = () => jsonResponse(200, { count: 100, version: 2 });
    postHandler = () => jsonResponse(409, { count: 90, version: 2, duplicate: false });
    const store = makeStore();
    await tick();
    store.coronate();
    await advance(700);
    await tick();
    expect(store.getSnapshot().total).toBe(90);
    expect(store.getSnapshot().syncError).toBe("sync_failed");
    await advance(3000);
    await tick();
    expect(postCalls().length).toBe(1);
  });

  test("C22: flushOnLeave respects 429 cooldown", async () => {
    getHandler = () => jsonResponse(200, { count: 100, version: 2 });
    postHandler = () => jsonResponse(429, { count: 100, version: 2, limited: true }, { "Retry-After": "30" });
    const store = makeStore();
    await tick();
    store.coronate();
    await advance(700);
    await tick();
    expect(store.getSnapshot().syncError).toBe("limited");
    store.coronate();
    store.coronate();
    globalThis.window.dispatchEvent(new Event("pagehide"));
    await tick();
    expect(postCalls().length).toBe(1);
  });

  test("C23: flushOnLeave resends inFlight (same batchId) plus pending as keepalive", async () => {
    getHandler = () => jsonResponse(200, { count: 100, version: 2 });
    const gate = deferred<Response>();
    let first = true;
    postHandler = (body) => {
      if (first) {
        first = false;
        return gate.promise;
      }
      return jsonResponse(200, { count: 100 + body.delta, version: 2, duplicate: false });
    };
    const store = makeStore();
    await tick();
    store.coronate();
    store.coronate();
    store.coronate();
    await advance(700);
    await tick();
    expect(postCalls().length).toBe(1);
    const firstBatchId = postCalls()[0].body?.batchId;
    store.coronate();
    store.coronate();
    globalThis.window.dispatchEvent(new Event("pagehide"));
    await tick();
    const keepalives = postCalls().filter((c) => c.keepalive);
    expect(keepalives.length).toBe(2);
    expect(keepalives[0].body).toEqual({ delta: 3, batchId: firstBatchId });
    expect(keepalives[1].body?.delta).toBe(2);
    expect(keepalives[1].body?.batchId).not.toBe(firstBatchId);
    expect(store.getSnapshot().total).toBe(105);
    gate.resolve(jsonResponse(200, { count: 103, version: 2, duplicate: false }));
    await tick();
    expect(store.getSnapshot().total).toBe(105);
  });

  test("C19: legacy server (no version) sends delta only and never retries ambiguously", async () => {
    let getCount = 0;
    getHandler = () => {
      getCount += 1;
      return jsonResponse(200, { count: 100 });
    };
    postHandler = () => {
      throw new Error("lost");
    };
    const store = makeStore();
    await tick();
    store.coronate();
    await advance(700);
    await tick();
    await advance(4000);
    await tick();
    expect(postCalls().length).toBe(1);
    expect(postCalls()[0].body?.batchId).toBeUndefined();
    expect(getCount).toBe(2);
    expect(store.getSnapshot().total).toBe(100);
  });
});
