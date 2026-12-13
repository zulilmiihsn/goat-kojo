"use client";

import { useContext, useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { flushSync } from "react-dom";
import styles from "./poster.module.css";
import layers from "./poster-layers.module.css";
import { CoronationContext } from "./coronation";
import {
  DEFAULT_PREFS,
  PREFS_KEY,
  PosterPanelContext,
  PosterPrefsContext,
  getReducedMotionSnapshot,
  getServerReducedMotionSnapshot,
  panels,
  subscribeReducedMotion,
  type Panel,
  type PosterPrefs,
  type Preview,
} from "./posterPrefs";
import { FansPanel } from "./panels/FansPanel";
import { ForwardPanel } from "./panels/ForwardPanel";
import { CountryPanel } from "./panels/CountryPanel";
import { GoatPanel } from "./panels/GoatPanel";
import { CrownPanel } from "./panels/CrownPanel";
import { BioPanel } from "./panels/BioPanel";
import { CelebrationPanel } from "./panels/CelebrationPanel";
import { SettingsPanel } from "./panels/SettingsPanel";
import { GoatStoryPanel } from "./panels/GoatStoryPanel";

export default function PosterDetails({ children, legacy = false }: { children: ReactNode; legacy?: boolean }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const goalVideo = useRef<HTMLVideoElement>(null);
  const [selection, setSelection] = useState<{ panel: Panel; preview?: Preview }>({ panel: "fans" });
  const [closing, setClosing] = useState(false);
  const [prefs, setPrefs] = useState<PosterPrefs>(DEFAULT_PREFS);
  const coronationStore = useContext(CoronationContext);
  const systemReducedMotion = useSyncExternalStore(
    subscribeReducedMotion,
    getReducedMotionSnapshot,
    getServerReducedMotionSnapshot,
  );
  const [dialogOpen, setDialogOpen] = useState(false);
  const motionEnabled = prefs.motion && !systemReducedMotion;
  const { panel, preview } = selection;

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

  useEffect(() => {
    if (goalVideo.current) goalVideo.current.muted = !prefs.sound;
  }, [prefs.sound, panel]);

  function updatePref<K extends keyof PosterPrefs>(key: K, value: PosterPrefs[K]) {
    setPrefs((prev) => {
      const next = { ...prev, [key]: value };
      try {
        window.localStorage.setItem(PREFS_KEY, JSON.stringify(next));
      } catch {
        // Ignore storage errors.
      }
      return next;
    });
  }

  function resetAll() {
    setPrefs(DEFAULT_PREFS);
    coronationStore?.resetLocal();
    try {
      window.localStorage.removeItem(PREFS_KEY);
    } catch {
      // Ignore storage errors.
    }
  }

  useEffect(() => {
    const node = dialog.current;
    if (!closing || !node) return;

    let current = true;
    // Wait for the CSS exit, including when the browser cancels motion mid-transition.
    void Promise.allSettled(node.getAnimations().map((animation) => animation.finished)).then(() => {
      if (current && node.open) node.close();
    });
    return () => { current = false; };
  }, [closing]);

  function close() {
    goalVideo.current?.pause();
    if (!motionEnabled) {
      dialog.current?.close();
    } else {
      setClosing(true);
    }
  }

  function open(next: Panel, image?: Preview) {
    // Update the accessible title before the browser announces the dialog.
    flushSync(() => {
      setSelection({ panel: next, preview: image });
      setClosing(false);
    });
    dialog.current?.showModal();
    setDialogOpen(dialog.current?.open ?? false);
  }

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
        <dialog
          ref={dialog}
          className={layers.infoDialog}
          data-legacy={legacy || undefined}
          data-panel={panel}
          data-closing={closing || undefined}
          data-reduced-motion={!motionEnabled || undefined}
          aria-labelledby="poster-panel-title"
        onClick={(event) => {
          if (event.target !== event.currentTarget) return;
          const { left, right, top, bottom } = event.currentTarget.getBoundingClientRect();
          if (event.clientX < left || event.clientX > right || event.clientY < top || event.clientY > bottom) close();
        }}
        onCancel={(event) => {
          event.preventDefault();
          close();
        }}
        onClose={(event) => {
          if (event.currentTarget.open) return;
          setDialogOpen(false);
          const video = goalVideo.current;
          video?.pause();
          if (video?.currentTime) video.currentTime = 0;
          setClosing(false);
          setSelection({ panel: "fans" });
        }}
      >
        <header className={layers.dialogHeading}>
          <div>
            <p>{panels[panel].tag}</p>
            <h2 id="poster-panel-title">{panels[panel].title}</h2>
          </div>
          <button type="button" className={layers.closeDialog} aria-label="Balik ke poster" onClick={close}>
            <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <path d="m9 5-5 5 5 5M4 10h10a5 5 0 0 1 0 10h-3" />
            </svg>
          </button>
        </header>
        <div className={layers.dialogBody}>
          {panel === "fans" && <FansPanel videoRef={goalVideo} soundOn={prefs.sound} />}
          {panel === "forward" && <ForwardPanel />}
          {panel === "country" && <CountryPanel />}
          {panel === "goat" && <GoatPanel preview={preview} />}
          {panel === "leftPose" && <BioPanel preview={preview} />}
          {panel === "rightPose" && <CelebrationPanel closing={closing} />}
          {panel === "crown" && <CrownPanel />}
          {panel === "goatStory" && <GoatStoryPanel />}
          {panel === "settings" && <SettingsPanel legacy={legacy} />}
        </div>
      </dialog>
      </PosterPanelContext.Provider>
    </PosterPrefsContext.Provider>
  );
}
