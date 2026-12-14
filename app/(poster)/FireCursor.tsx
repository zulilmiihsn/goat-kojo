"use client";

import { useContext, useEffect, useRef } from "react";
import { PosterPrefsContext } from "./posterPrefs";
import styles from "./poster.module.css";

export default function FireCursor() {
  const { motionEnabled, dialogOpen } = useContext(PosterPrefsContext);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (!motionEnabled || dialogOpen) return;
    if (!window.matchMedia("(pointer: fine)").matches) return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let cancelled = false;
    let cleanup: (() => void) | undefined;

    void import("./fireSimulation").then(({ createFireSimulation }) => {
      if (cancelled) return;
      const zoneEls = Array.from(canvas.parentElement?.querySelectorAll<HTMLElement>("[data-fire-zone]") ?? []);
      const sim = createFireSimulation(canvas, ctx, zoneEls);

      const observer = new ResizeObserver(sim.refreshGeometry);
      observer.observe(canvas);
      window.addEventListener("pointermove", sim.onPointerMove, { passive: true });
      window.addEventListener("resize", sim.refreshGeometry);
      window.addEventListener("scroll", sim.refreshGeometry, { passive: true });
      document.addEventListener("pointerleave", sim.onPointerLeave);

      cleanup = () => {
        sim.destroy();
        observer.disconnect();
        window.removeEventListener("pointermove", sim.onPointerMove);
        window.removeEventListener("resize", sim.refreshGeometry);
        window.removeEventListener("scroll", sim.refreshGeometry);
        document.removeEventListener("pointerleave", sim.onPointerLeave);
      };
    });

    return () => {
      cancelled = true;
      cleanup?.();
    };
  }, [motionEnabled, dialogOpen]);

  if (!motionEnabled) return null;
  return <canvas ref={canvasRef} className={styles.fireCursor} aria-hidden="true" />;
}
