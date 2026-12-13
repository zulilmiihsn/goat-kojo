"use client";

import { useContext, useEffect, useRef } from "react";
import { PosterPrefsContext } from "./PosterDetails";
import styles from "./poster.module.css";

type Particle = {
  kind: "flame" | "spark";
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  baseH: number;
  seed: number;
};

type Smoke = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  seed: number;
};

type BurnSpot = {
  x: number;
  y: number;
  intensity: number;
  seed: number;
};

type Bounds = { x0: number; y0: number; x1: number; y1: number };

const IDLE_DELAY_MS = 450;
const BURN_RAMP_MS = 3500;
const MAX_PARTICLES = 240;
const MAX_SMOKE = 36;
const SPOT_DECAY_MS = 1800;

const FLAME_LAYERS = [
  { scale: 1, alpha: 0.42, bottom: "255,96,22", mid: "255,64,10" },
  { scale: 0.68, alpha: 0.6, bottom: "255,176,44", mid: "255,110,20" },
  { scale: 0.42, alpha: 0.85, bottom: "255,242,196", mid: "255,196,84" },
] as const;

function smoothstep(edge0: number, edge1: number, x: number) {
  const t = Math.min(1, Math.max(0, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

export default function FireCursor() {
  const { motionEnabled, dialogOpen } = useContext(PosterPrefsContext);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (!motionEnabled || dialogOpen) return;
    if (!window.matchMedia("(pointer: fine)").matches) return;

    const canvasEl = canvasRef.current;
    if (!canvasEl) return;
    const maybeCtx = canvasEl.getContext("2d");
    if (!maybeCtx) return;
    const g: CanvasRenderingContext2D = maybeCtx;
    const canvas: HTMLCanvasElement = canvasEl;

    let raf = 0;
    let running = false;
    let lastT = performance.now();
    let width = 0;
    let height = 0;
    let dpr = 1;
    let canvasLeft = 0;
    let canvasTop = 0;
    let spawnAcc = 0;
    let activeSpot: BurnSpot | null = null;
    let prevBounds: Bounds | null = null;
    let curBounds: Bounds | null = null;

    const pointer = { x: -999, y: -999, inside: false, lastMove: 0 };
    const particles: Particle[] = [];
    const smokes: Smoke[] = [];
    const spots: BurnSpot[] = [];
    const zoneEls = Array.from(canvas.parentElement?.querySelectorAll<HTMLElement>("[data-fire-zone]") ?? []);
    let zoneRects: Array<{ left: number; top: number; right: number; bottom: number }> = [];

    function refreshGeometry() {
      const rect = canvas.getBoundingClientRect();
      canvasLeft = rect.left;
      canvasTop = rect.top;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = rect.width;
      height = rect.height;
      const nextWidth = Math.round(width * dpr);
      const nextHeight = Math.round(height * dpr);
      if (canvas.width !== nextWidth) canvas.width = nextWidth;
      if (canvas.height !== nextHeight) canvas.height = nextHeight;
      zoneRects = zoneEls.map((el) => {
        const r = el.getBoundingClientRect();
        return { left: r.left, top: r.top, right: r.right, bottom: r.bottom };
      });
      prevBounds = null;
    }
    refreshGeometry();
    const observer = new ResizeObserver(refreshGeometry);
    observer.observe(canvas);

    function insideZone() {
      if (!pointer.inside) return false;
      const px = pointer.x + canvasLeft;
      const py = pointer.y + canvasTop;
      return zoneRects.some((r) => px >= r.left && px <= r.right && py >= r.top && py <= r.bottom);
    }

    function includeBounds(x: number, y: number, radius: number) {
      if (!curBounds) {
        curBounds = { x0: x - radius, y0: y - radius, x1: x + radius, y1: y + radius };
        return;
      }
      curBounds.x0 = Math.min(curBounds.x0, x - radius);
      curBounds.y0 = Math.min(curBounds.y0, y - radius);
      curBounds.x1 = Math.max(curBounds.x1, x + radius);
      curBounds.y1 = Math.max(curBounds.y1, y + radius);
    }

    function unit() {
      return Math.min(1.15, Math.max(0.55, width / 640));
    }

    function ensureLoop() {
      if (running) return;
      running = true;
      lastT = performance.now();
      raf = requestAnimationFrame(frame);
    }

    function onMove(event: PointerEvent) {
      if (event.pointerType !== "mouse" && event.pointerType !== "pen") return;
      pointer.x = event.clientX - canvasLeft;
      pointer.y = event.clientY - canvasTop;
      pointer.inside = pointer.x >= 0 && pointer.y >= 0 && pointer.x <= width && pointer.y <= height;
      pointer.lastMove = performance.now();
      if (insideZone() || activeSpot) ensureLoop();
    }

    function onLeave() {
      pointer.inside = false;
    }

    function onScroll() {
      refreshGeometry();
    }

    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("resize", refreshGeometry);
    window.addEventListener("scroll", onScroll, { passive: true });
    document.addEventListener("pointerleave", onLeave);

    function spawn(x: number, y: number, intensity: number) {
      if (particles.length >= MAX_PARTICLES) return;
      const spread = 2 + 9 * intensity;
      const u = unit();
      if (Math.random() < 0.12) {
        particles.push({
          kind: "spark",
          x: x + (Math.random() - 0.5) * 2 * spread,
          y: y - Math.random() * 6 * u,
          vx: (Math.random() - 0.5) * 40,
          vy: -(90 + Math.random() * 110) * u,
          life: 0,
          maxLife: 350 + Math.random() * 450,
          baseH: 1.6 * u,
          seed: Math.random() * Math.PI * 2,
        });
        return;
      }
      particles.push({
        kind: "flame",
        x: x + (Math.random() - 0.5) * 2 * spread,
        y: y + (Math.random() - 0.5) * spread * 0.4,
        vx: (Math.random() - 0.5) * 10,
        vy: -(18 + Math.random() * 22) * u,
        life: 0,
        maxLife: 650 + Math.random() * 650,
        baseH: (20 + Math.random() * 22) * (0.65 + intensity * 0.75) * u,
        seed: Math.random() * Math.PI * 2,
      });
    }

    function spawnSmoke(x: number, y: number) {
      if (smokes.length >= MAX_SMOKE) return;
      smokes.push({
        x: x + (Math.random() - 0.5) * 10,
        y: y - 18 * unit(),
        vx: (Math.random() - 0.5) * 8,
        vy: -(16 + Math.random() * 14) * unit(),
        life: 0,
        maxLife: 1600 + Math.random() * 1100,
        seed: Math.random() * Math.PI * 2,
      });
    }

    function drawFlame(p: Particle, t: number) {
      const lifeT = p.life / p.maxLife;
      const grow = Math.min(1, lifeT / 0.16);
      const shrink = 1 - 0.88 * smoothstep(0.58, 1, lifeT);
      const h = p.baseH * grow * shrink;
      if (h <= 0.5) return;
      const w = h * 0.58;
      const sway = Math.sin(t * 9 + p.seed) * w * 0.34 + Math.sin(t * 23 + p.seed * 2.7) * w * 0.1;
      const fade = Math.pow(Math.sin(Math.PI * Math.min(1, lifeT)), 0.7);
      includeBounds(p.x, p.y - h / 2, Math.max(w, h / 2) + 2);

      for (const layer of FLAME_LAYERS) {
        const lh = h * layer.scale;
        const lw = w * layer.scale;
        const tipX = sway * layer.scale;
        const gradient = g.createLinearGradient(p.x, p.y, p.x, p.y - lh);
        gradient.addColorStop(0, `rgba(${layer.bottom},${layer.alpha * fade})`);
        gradient.addColorStop(0.55, `rgba(${layer.mid},${layer.alpha * 0.55 * fade})`);
        gradient.addColorStop(1, `rgba(${layer.mid},0)`);
        g.fillStyle = gradient;
        g.beginPath();
        g.moveTo(p.x - lw / 2, p.y);
        g.quadraticCurveTo(p.x - lw * 0.62, p.y - lh * 0.52, p.x + tipX, p.y - lh);
        g.quadraticCurveTo(p.x + lw * 0.58, p.y - lh * 0.5, p.x + lw / 2, p.y);
        g.quadraticCurveTo(p.x, p.y + lh * 0.14, p.x - lw / 2, p.y);
        g.fill();
      }
    }

    function frame(now: number) {
      const dt = Math.min(50, now - lastT);
      lastT = now;
      const t = now / 1000;
      const dtS = dt / 1000;

      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      curBounds = null;
      if (prevBounds) {
        g.clearRect(prevBounds.x0 - 2, prevBounds.y0 - 2, prevBounds.x1 - prevBounds.x0 + 4, prevBounds.y1 - prevBounds.y0 + 4);
      } else {
        g.clearRect(0, 0, width, height);
      }

      const inZone = insideZone();
      const idleMs = pointer.lastMove > 0 ? now - pointer.lastMove : 0;
      const ignited = inZone && idleMs > IDLE_DELAY_MS;
      const targetIntensity = ignited ? Math.min(1, (idleMs - IDLE_DELAY_MS) / BURN_RAMP_MS) : 0;

      if (ignited) {
        if (!activeSpot) {
          activeSpot = { x: pointer.x, y: pointer.y, intensity: 0, seed: Math.random() * 10 };
          spots.push(activeSpot);
        }
        activeSpot.intensity = Math.max(targetIntensity, activeSpot.intensity * Math.exp(-dt / 6000));
      } else if (activeSpot) {
        activeSpot.intensity *= Math.exp(-dt / SPOT_DECAY_MS);
        if (activeSpot.intensity < 0.02) {
          spots.splice(spots.indexOf(activeSpot), 1);
          activeSpot = null;
        }
      }

      if (activeSpot) {
        if (pointer.inside) {
          activeSpot.x = pointer.x;
          activeSpot.y = pointer.y;
        }
        spawnAcc += dtS * (ignited ? 55 : 26) * activeSpot.intensity;
        while (spawnAcc >= 1) {
          spawnAcc -= 1;
          spawn(activeSpot.x, activeSpot.y, activeSpot.intensity);
        }
      } else {
        spawnAcc = 0;
      }

      for (let i = smokes.length - 1; i >= 0; i--) {
        const s = smokes[i];
        s.life += dt;
        if (s.life >= s.maxLife) {
          smokes.splice(i, 1);
          continue;
        }
        const lifeT = s.life / s.maxLife;
        s.x += (s.vx + Math.sin(t * 1.7 + s.seed) * 5) * dtS;
        s.y += s.vy * dtS;
        const radius = (5 + lifeT * 20) * unit();
        includeBounds(s.x, s.y, radius);
        g.fillStyle = `rgba(58,50,48,${Math.sin(Math.PI * lifeT) * 0.13})`;
        g.beginPath();
        g.arc(s.x, s.y, radius, 0, Math.PI * 2);
        g.fill();
      }

      g.globalCompositeOperation = "lighter";

      for (const spot of spots) {
        const flicker = 0.85 + 0.15 * Math.sin(t * 17 + spot.seed * 7);
        const radius = (24 + 54 * spot.intensity) * flicker;
        includeBounds(spot.x, spot.y, radius);
        const gradient = g.createRadialGradient(spot.x, spot.y, 0, spot.x, spot.y, radius);
        gradient.addColorStop(0, `rgba(255,180,70,${0.2 * spot.intensity * flicker})`);
        gradient.addColorStop(0.55, `rgba(255,96,26,${0.1 * spot.intensity * flicker})`);
        gradient.addColorStop(1, "rgba(255,60,10,0)");
        g.fillStyle = gradient;
        g.beginPath();
        g.arc(spot.x, spot.y, radius, 0, Math.PI * 2);
        g.fill();
      }

      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.life += dt;
        if (p.life >= p.maxLife) {
          if (p.kind === "flame" && Math.random() < 0.35) spawnSmoke(p.x, p.y - p.baseH * 0.5);
          particles.splice(i, 1);
          continue;
        }
        if (p.kind === "spark") {
          p.vy += 60 * dtS;
          p.x += p.vx * dtS;
          p.y += p.vy * dtS;
          const lifeT = p.life / p.maxLife;
          const twinkle = 0.55 + 0.45 * Math.sin(t * 31 + p.seed * 9);
          const radius = Math.max(0.5, p.baseH * (1 - lifeT * 0.6));
          includeBounds(p.x, p.y, radius + 1);
          g.fillStyle = `rgba(255,214,120,${(1 - lifeT) * 0.9 * twinkle})`;
          g.beginPath();
          g.arc(p.x, p.y, radius, 0, Math.PI * 2);
          g.fill();
          continue;
        }
        p.vy = Math.max(p.vy - 55 * dtS, -95 * unit());
        p.x += p.vx * dtS + Math.sin(t * 8 + p.seed) * 9 * dtS;
        p.y += p.vy * dtS;
        drawFlame(p, t);
      }

      if ((inZone || activeSpot) && pointer.inside) {
        const intensity = activeSpot ? activeSpot.intensity : 0;
        const radius = 5 + 9 * intensity + Math.sin(t * 13) * 1.2;
        includeBounds(pointer.x, pointer.y, radius);
        const gradient = g.createRadialGradient(pointer.x, pointer.y, 0, pointer.x, pointer.y, radius);
        gradient.addColorStop(0, `rgba(255,240,190,${0.38 + 0.32 * intensity})`);
        gradient.addColorStop(1, "rgba(255,120,30,0)");
        g.fillStyle = gradient;
        g.beginPath();
        g.arc(pointer.x, pointer.y, radius, 0, Math.PI * 2);
        g.fill();
      }

      g.globalCompositeOperation = "source-over";
      prevBounds = curBounds;

      const busy = particles.length > 0 || smokes.length > 0 || activeSpot !== null || inZone;
      if (busy) {
        raf = requestAnimationFrame(frame);
      } else {
        running = false;
        g.clearRect(0, 0, width, height);
        prevBounds = null;
      }
    }

    return () => {
      cancelAnimationFrame(raf);
      running = false;
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.clearRect(0, 0, canvas.width, canvas.height);
      observer.disconnect();
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("resize", refreshGeometry);
      window.removeEventListener("scroll", onScroll);
      document.removeEventListener("pointerleave", onLeave);
    };
  }, [motionEnabled, dialogOpen]);

  if (!motionEnabled) return null;
  return <canvas ref={canvasRef} className={styles.fireCursor} aria-hidden="true" />;
}
