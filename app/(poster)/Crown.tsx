"use client";

import Image from "next/image";
import { useContext, useEffect, useRef, useState, type CSSProperties } from "react";
import { CORONATION_KEY, PosterPrefsContext, playCrownChime } from "./PosterDetails";
import styles from "./poster.module.css";

const FLUSH_DELAY_MS = 700;
const MAX_BATCH = 25;
const MAX_FLOATS = 14;
const FLOAT_LIFETIME_MS = 1300;

type Float = { id: number; x: number; drift: number; tilt: number; size: number };

const countFormat = new Intl.NumberFormat("id-ID", { notation: "compact", maximumFractionDigits: 1 });

function readLocalCount() {
  try {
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
    // Ignore storage access errors.
  }
}

export default function Crown() {
  const { prefs } = useContext(PosterPrefsContext);
  const [playing, setPlaying] = useState(false);
  const [serverCount, setServerCount] = useState<number | null>(null);
  const [pending, setPending] = useState(0);
  const [localCount, setLocalCount] = useState(0);
  const [mode, setMode] = useState<"loading" | "global" | "local">("loading");
  const [floats, setFloats] = useState<Float[]>([]);
  const pendingRef = useRef(0);
  const flushTimer = useRef<number>();
  const floatId = useRef(0);

  useEffect(() => {
    setLocalCount(readLocalCount());
    const controller = new AbortController();
    fetch("/api/coronations", { cache: "no-store", signal: controller.signal })
      .then(async (response) => {
        const data = (await response.json()) as { count: number | null };
        if (!response.ok || typeof data.count !== "number") throw new Error("Counter unavailable");
        setServerCount(data.count);
        setMode("global");
      })
      .catch((error: unknown) => {
        if ((error as Error).name !== "AbortError") setMode("local");
      });
    return () => controller.abort();
  }, []);

  useEffect(() => {
    function flushOnLeave() {
      const delta = Math.min(pendingRef.current, MAX_BATCH);
      if (delta < 1 || mode !== "global") return;
      pendingRef.current = 0;
      navigator.sendBeacon?.("/api/coronations", new Blob([JSON.stringify({ delta })], { type: "application/json" }));
    }
    window.addEventListener("pagehide", flushOnLeave);
    return () => window.removeEventListener("pagehide", flushOnLeave);
  }, [mode]);

  useEffect(() => () => window.clearTimeout(flushTimer.current), []);

  async function flush() {
    const delta = Math.min(pendingRef.current, MAX_BATCH);
    if (delta < 1) return;
    pendingRef.current -= delta;
    setPending(pendingRef.current);
    setServerCount((prev) => (prev ?? 0) + delta);
    try {
      const response = await fetch("/api/coronations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ delta }),
      });
      const data = (await response.json()) as { count: number | null };
      if (typeof data.count === "number") {
        const count = data.count;
        setServerCount((prev) => Math.max(prev ?? 0, count));
      }
    } catch {
      // Keep the optimistic count; the next successful request will reconcile it.
    }
    if (pendingRef.current > 0) scheduleFlush();
  }

  function scheduleFlush() {
    window.clearTimeout(flushTimer.current);
    flushTimer.current = window.setTimeout(flush, FLUSH_DELAY_MS);
  }

  function spawnFloat() {
    if (!prefs.motion) return;
    const id = ++floatId.current;
    const next: Float = {
      id,
      x: 20 + Math.random() * 60,
      drift: (Math.random() - 0.5) * 70,
      tilt: (Math.random() - 0.5) * 40,
      size: 0.8 + Math.random() * 0.6,
    };
    setFloats((prev) => [...prev.slice(-(MAX_FLOATS - 1)), next]);
    window.setTimeout(() => setFloats((prev) => prev.filter((item) => item.id !== id)), FLOAT_LIFETIME_MS);
  }

  function coronate() {
    if (prefs.sound) playCrownChime();
    setPlaying(true);
    spawnFloat();

    const nextLocal = localCount + 1;
    setLocalCount(nextLocal);
    writeLocalCount(nextLocal);

    if (mode === "global") {
      pendingRef.current += 1;
      setPending(pendingRef.current);
      if (pendingRef.current >= MAX_BATCH) flush();
      else scheduleFlush();
    }
  }

  const total = mode === "global" ? (serverCount ?? 0) + pending : mode === "local" ? localCount : null;
  const totalLabel =
    total === null
      ? "Nobatkan Joel Kojo"
      : `Nobatkan Joel Kojo. Sudah dinobatkan ${total.toLocaleString("id-ID")} kali${mode === "local" ? " dari perangkat ini" : ""}.`;

  return (
    <button
      type="button"
      className={styles.crown}
      aria-label={totalLabel}
      data-playing={playing || undefined}
      onClick={coronate}
      onPointerEnter={(event) => {
        if (event.pointerType === "mouse") setPlaying(true);
      }}
    >
      <span
        className={styles.crownFace}
        onAnimationEnd={(event) => {
          if (event.target === event.currentTarget) setPlaying(false);
        }}
      >
        <Image src="/crown.webp" alt="" width={219} height={120} unoptimized />
        <span className={styles.crownGlint} aria-hidden="true" />
      </span>

      <span className={styles.crownFloats} aria-hidden="true">
        {floats.map((item) => (
          <svg
            key={item.id}
            className={styles.crownFloat}
            style={{ "--x": `${item.x}%`, "--drift": `${item.drift}px`, "--tilt": `${item.tilt}deg`, "--size": item.size } as CSSProperties}
            viewBox="0 0 24 24"
          >
            <path d="m3 18 1.5-10 5.5 4.5L12 5l2 7.5L19.5 8 21 18H3Z" />
          </svg>
        ))}
      </span>

      {total !== null && (
        <span className={styles.crownCount} aria-hidden="true">
          <svg viewBox="0 0 24 24">
            <path d="m3 18 1.5-10 5.5 4.5L12 5l2 7.5L19.5 8 21 18H3Z" />
          </svg>
          <span key={total} className={styles.crownCountValue}>
            {countFormat.format(total)}
          </span>
        </span>
      )}
    </button>
  );
}
