"use client";

import { createContext } from "react";

export const panels = {
  fans: { tag: "Piala Asia 2023 · Kirgizstan 1–1 Oman", title: "Gol penyelamat Indonesia" },
  forward: { tag: "Kartu pemain · No. 7", title: "Penyerang" },
  country: { tag: "Tim nasional · Asia Tengah", title: "Kirgizstan" },
  goat: { tag: "Julukan fans +62", title: "Stempel GOAT" },
  goatStory: { tag: "Piala Asia 2023", title: "Kenapa GOAT?" },
  leftPose: { tag: "Profil pemain · No. 7", title: "Joel Kojo" },
  rightPose: { tag: "Menit 80′ · Stadion Abdullah bin Khalifa", title: "Selebrasi Gol" },
  crown: { tag: "25 Januari 2024 · Doha", title: "Penobatan" },
  settings: { tag: "Preferensi poster", title: "Pengaturan" },
};
export type Panel = keyof typeof panels;
export type Preview = { src: string; width: number; height: number };
export type PosterPrefs = {
  sound: boolean;
  motion: boolean;
  showHotspots: boolean;
};
export const DEFAULT_PREFS: PosterPrefs = { sound: true, motion: true, showHotspots: false };
export const PREFS_KEY = "joel-kojo-prefs";

export const PosterPanelContext = createContext<(panel: Panel, preview?: Preview) => void>(() => {});
export const PosterPrefsContext = createContext<{
  prefs: PosterPrefs;
  updatePref: <K extends keyof PosterPrefs>(key: K, value: PosterPrefs[K]) => void;
  resetAll: () => void;
  motionEnabled: boolean;
  dialogOpen: boolean;
}>({
  prefs: DEFAULT_PREFS,
  updatePref: () => {},
  resetAll: () => {},
  motionEnabled: true,
  dialogOpen: false,
});

const REDUCED_MOTION_QUERY = "(prefers-reduced-motion: reduce)";

export function subscribeReducedMotion(onChange: () => void) {
  const query = window.matchMedia(REDUCED_MOTION_QUERY);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}

export function getReducedMotionSnapshot() {
  return window.matchMedia(REDUCED_MOTION_QUERY).matches;
}

export function getServerReducedMotionSnapshot() {
  return false;
}
