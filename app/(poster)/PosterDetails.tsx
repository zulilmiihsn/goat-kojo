"use client";

import dynamic from "next/dynamic";
import { useCallback, useContext, useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import styles from "./poster.module.css";
import { CoronationContext } from "./coronation";
import type { DialogRequest } from "./PosterDialog";
import {
  DEFAULT_PREFS,
  PREFS_KEY,
  PosterPanelContext,
  PosterPrefsContext,
  getReducedMotionSnapshot,
  getServerReducedMotionSnapshot,
  subscribeReducedMotion,
  type Panel,
  type PosterPrefs,
  type Preview,
} from "./posterPrefs";

const PosterDialog = dynamic(() => import("./PosterDialog"), { ssr: false });

export default function PosterDetails({ children, legacy = false }: { children: ReactNode; legacy?: boolean }) {
  const [request, setRequest] = useState<DialogRequest | null>(null);
  const [prefs, setPrefs] = useState<PosterPrefs>(DEFAULT_PREFS);
  const [dialogOpen, setDialogOpen] = useState(false);
  const nextIdRef = useRef(0);
  const coronationStore = useContext(CoronationContext);
  const systemReducedMotion = useSyncExternalStore(
    subscribeReducedMotion,
    getReducedMotionSnapshot,
    getServerReducedMotionSnapshot,
  );
  const motionEnabled = prefs.motion && !systemReducedMotion;

  useEffect(() => {
    let raw: string | null = null;
    try {
      raw = window.localStorage.getItem(PREFS_KEY);
    } catch {
      // Ignore invalid or blocked storage.
    }
    if (!raw) return;
    let parsed: Partial<PosterPrefs>;
    try {
      parsed = JSON.parse(raw) as Partial<PosterPrefs>;
    } catch {
      return;
    }
    const frame = requestAnimationFrame(() => {
      setPrefs({
        sound: typeof parsed.sound === "boolean" ? parsed.sound : DEFAULT_PREFS.sound,
        motion: typeof parsed.motion === "boolean" ? parsed.motion : DEFAULT_PREFS.motion,
        showHotspots: typeof parsed.showHotspots === "boolean" ? parsed.showHotspots : DEFAULT_PREFS.showHotspots,
      });
    });
    return () => cancelAnimationFrame(frame);
  }, []);

  const updatePref = useCallback(<K extends keyof PosterPrefs>(key: K, value: PosterPrefs[K]) => {
    setPrefs((prev) => {
      const next = { ...prev, [key]: value };
      try {
        window.localStorage.setItem(PREFS_KEY, JSON.stringify(next));
      } catch {
        // Ignore storage errors.
      }
      return next;
    });
  }, []);

  const resetAll = useCallback(() => {
    setPrefs(DEFAULT_PREFS);
    coronationStore?.resetLocal();
    try {
      window.localStorage.removeItem(PREFS_KEY);
    } catch {
      // Ignore storage errors.
    }
  }, [coronationStore]);

  const open = useCallback((panel: Panel, preview?: Preview) => {
    nextIdRef.current += 1;
    setRequest({ id: nextIdRef.current, panel, preview });
  }, []);

  return (
    <PosterPrefsContext.Provider value={{ prefs, updatePref, resetAll, motionEnabled, dialogOpen }}>
      <PosterPanelContext.Provider value={open}>
        <div
          className={styles.posterShell}
          data-reduced-motion={!motionEnabled || undefined}
          data-show-hotspots={prefs.showHotspots || undefined}
        >
          {children}
        </div>
        {request && (
          <PosterDialog
            request={request}
            legacy={legacy}
            soundOn={prefs.sound}
            motionEnabled={motionEnabled}
            onOpenChange={setDialogOpen}
          />
        )}
      </PosterPanelContext.Provider>
    </PosterPrefsContext.Provider>
  );
}
