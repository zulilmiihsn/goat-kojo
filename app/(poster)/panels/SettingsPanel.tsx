"use client";

import Link from "next/link";
import { useState, useContext, type CSSProperties } from "react";
import { PosterPrefsContext, type PosterPrefs } from "../posterPrefs";
import { playStampThud } from "../posterAudio";
import layers from "../poster-layers.module.css";
import panelStyles from "./SettingsPanel.module.css";
const SETTING_SEALS = [
  {
    key: "sound" as const,
    label: "Suara",
    tilt: "-4deg",
    shape: "M16 4 22 2.5l5.5 2 5 .8 2.7 4.2 4 2.5.7 4.7 2 5.3-2.3 5-.7 4.8-4.5 2.4-2.4 4.3-5.3.5-4.7 2-5.2-1.6-4.9-.8-2.8-4-4.3-3.1-.4-5.1-2.1-5L4.8 17l.8-4.9 4.5-2.4L13 5.6Z",
  },
  {
    key: "motion" as const,
    label: "Gerak & 3D",
    tilt: "3deg",
    shape: "M11 7 17 4l5.7.1 3.8-1 5 2.8 4.4 2.7 1.5 4.4 3 4.3-.6 4.9 1.1 4.3-2.7 4.5-3.1 4.4-4.1 1.4-4.5 3.2-4.9-.5-5.5.9-4.4-3-4.7-2.4-1.4-5-2.5-4 1.3-5.1.2-4.9 3.4-3.4Z",
  },
  {
    key: "showHotspots" as const,
    label: "Area klik",
    tilt: "-3deg",
    shape: "M14 4.5 21 3l6.2 1.8 5.2 2.2 3.1 4.4 3.8 3.6.3 5.3 1.7 5-2.5 4.8-1.4 4.8-4.6 2.6-3.3 3.7-5.4.4-4.9 1.7-5.1-2-4.8-1.1-2.6-4.3-3.9-3.4-.3-5.2-1.8-4.9 2.3-4.7 1.3-4.8 4.3-2.5Z",
  },
] as const;

export function SettingsPanel({ legacy }: { legacy: boolean }) {
  const { prefs, updatePref, resetAll } = useContext(PosterPrefsContext);
  const [cleared, setCleared] = useState(false);

  function toggle(key: keyof PosterPrefs) {
    const next = !prefs[key];
    updatePref(key, next);
    setCleared(false);
    if (key === "sound" ? next : prefs.sound) playStampThud();
  }

  function handleReset() {
    resetAll();
    setCleared(true);
    playStampThud();
  }

  return (
    <div className={`${panelStyles.settingsDeck} ${layers.layerArt}`}>
      <div className={panelStyles.sealGrid}>
        {SETTING_SEALS.map((item) => {
          const on = prefs[item.key];
          return (
            <button
              key={item.key}
              type="button"
              role="switch"
              aria-checked={on}
              className={panelStyles.sealToggle}
              data-on={on || undefined}
              style={{ "--tilt": item.tilt } as CSSProperties}
              onClick={() => toggle(item.key)}
            >
              <span className={panelStyles.sealMedallion} aria-hidden="true">
                <svg className={panelStyles.sealSvg} viewBox="0 0 44 44">
                  <path className={panelStyles.sealFace} d={item.shape} />
                  <path
                    className={panelStyles.sealRing}
                    d="M8.5 18.2a14 14 0 0 1 8.5-9m4-.7 2-.1m8.5 3.6 1.4 1.3m2 14.3a14.2 14.2 0 0 1-10.2 8.5m-4 .2-1.8-.3"
                  />
                  {item.key === "sound" && (
                    <>
                      <path fill="currentColor" d="m11.7 18.6 4.2-.1 5.9-4.7.4 15.9-6.3-4.4-4.1-.2Z" />
                      <path
                        d={on ? "M25.9 18.4q3.1 3.2.3 7.1m3-10.2q6.3 6.1.4 13.2" : "m25.7 18.8 5.8 6.2m-.4-6.4-5.4 6.7"}
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.8"
                        strokeLinecap="round"
                      />
                    </>
                  )}
                  {item.key === "motion" && (
                    <g fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M22 12.2 30 16.7v9.6L22 30.8l-8-4.5v-9.6Z" />
                      <path d="M14 16.7 22 21.2l8-4.5M22 21.2v9.6" />
                    </g>
                  )}
                  {item.key === "showHotspots" && (
                    <g fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round">
                      <circle cx="22" cy="22" r="6.8" strokeDasharray="3.2 2.8" />
                      <circle cx="22" cy="22" r="2.2" fill="currentColor" stroke="none" />
                      <path d="M22 11.8v2.4M22 29.8v2.4M11.8 22h2.4M29.8 22h2.4" />
                    </g>
                  )}
                </svg>
                <span className={panelStyles.sealState}>{on ? "ON" : "OFF"}</span>
              </span>
              <span className={panelStyles.sealLabel}>{item.label}</span>
            </button>
          );
        })}
      </div>

      <div className={panelStyles.settingsResetRow}>
        <button type="button" className={panelStyles.resetLink} onClick={handleReset}>
          <svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M3 12a9 9 0 1 0 3-6.7L3 8" />
            <path d="M3 3v5h5" />
          </svg>
          Reset awal
        </button>
        {cleared && <span className={panelStyles.resetNote} role="status">Direset</span>}
      </div>

      <Link className={panelStyles.legacyLink} href={legacy ? "/" : "/lawas"}>
        {legacy ? "Kembali ke versi baru" : "Kembali ke versi lawas"}
        <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
          <path d="M4 12h15m-5-5 5 5-5 5" />
        </svg>
      </Link>
    </div>
  );
}

