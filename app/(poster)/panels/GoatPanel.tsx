"use client";

import Image from "next/image";
import { useState, useContext, CSSProperties } from "react";
import { PosterPrefsContext } from "../posterPrefs";
import type { Preview } from "../posterPrefs";
import { playStampThud } from "../posterAudio";
import layers from "../poster-layers.module.css";
import panelStyles from "./GoatPanel.module.css";
const GOAT_STAMPS = [
  {
    id: "wni",
    label: "WNI KEHORMATAN",
    lore: "Usai gol menit 80′, kolom komentar Joel langsung banjir tawaran KTP Indonesia.",
    variant: "gold",
    pos: { left: "3%", top: "4%", "--rot": "-9deg" } as CSSProperties,
  },
  {
    id: "lord",
    label: "LORD KOJO",
    lore: "Gelar tertinggi sepak bola warganet +62 — resmi disematkan malam itu juga.",
    variant: "crimson",
    pos: { right: "4%", top: "7%", "--rot": "8deg" } as CSSProperties,
  },
  {
    id: "pahlawan",
    label: "PAHLAWAN TANPA JASA",
    lore: "Bukan pemain timnas, tapi satu sentuhannya bikin satu negeri susah tidur.",
    variant: "ink",
    pos: { left: "2%", bottom: "20%", "--rot": "-6deg" } as CSSProperties,
  },
  {
    id: "makan",
    label: "MAKAN GRATIS SEUMUR HIDUP",
    lore: "Janji kolektif suporter: kalau Joel mampir ke Indonesia, dompetnya libur.",
    variant: "ticket",
    pos: { right: "2%", bottom: "21%", "--rot": "6deg" } as CSSProperties,
  },
  {
    id: "garuda",
    label: "PENYELAMAT GARUDA",
    lore: "Penahan Oman di 2 poin yang mengunci tiket 16 besar Piala Asia 2023.",
    variant: "seal",
    pos: { left: "50%", bottom: "2%", "--rot": "-3deg", "--tx": "-50%" } as CSSProperties,
  },
] as const;

export function GoatPanel({ preview }: { preview?: Preview }) {
  const { prefs } = useContext(PosterPrefsContext);
  const [count, setCount] = useState(1);
  const [impact, setImpact] = useState(0);
  const active = GOAT_STAMPS[count - 1];
  const allStamped = count >= GOAT_STAMPS.length;

  function stampNext() {
    if (allStamped) return;
    if (prefs.sound) playStampThud();
    setCount((prev) => Math.min(prev + 1, GOAT_STAMPS.length));
    setImpact((prev) => prev + 1);
  }

  return (
    <div className={layers.goatDesk}>
      <div className={`${panelStyles.goatCanvas} ${layers.layerArt}`}>
        <button
          type="button"
          className={panelStyles.goatStageBtn}
          onClick={stampNext}
          disabled={allStamped}
          aria-label={allStamped ? "Semua stempel gelar netizen sudah terpasang" : "Cap stempel gelar netizen berikutnya"}
        >
          <span key={impact} className={panelStyles.goatFigure} data-impact={impact > 0 ? "true" : undefined}>
            <Image
              className={panelStyles.goatArt}
              src={preview?.src ?? "/poster/goat-2x.webp"}
              width={preview?.width ?? 308}
              height={preview?.height ?? 308}
              alt="Ilustrasi kambing GOAT Joel Kojo"
              unoptimized
            />
          </span>
          <span className={panelStyles.stampLayer} aria-hidden="true">
            {GOAT_STAMPS.slice(0, count).map((item, index) => (
              <span
                key={`${item.id}-${index === count - 1 ? impact : 0}`}
                className={panelStyles.rubberStamp}
                data-variant={item.variant}
                data-fresh={index === count - 1 ? "true" : undefined}
                style={item.pos}
              >
                {item.label}
              </span>
            ))}
          </span>
        </button>
      </div>

      <section className={layers.goatNote} aria-label="Gelar netizen Indonesia untuk Joel Kojo">
        <p className={layers.matchContext}>{active.label}</p>
        <p aria-live="polite">{active.lore}</p>
        {!allStamped && (
          <div className={layers.actionRow}>
            <button type="button" className={layers.actionBtn} onClick={stampNext}>
              <svg aria-hidden="true" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M5 20h14M7 16h10v-2a3 3 0 0 0-3-3h-4a3 3 0 0 0-3 3v2Z" />
                <path d="M10 11V7a2 2 0 1 1 4 0v4" />
              </svg>
              Cap stempel
            </button>
          </div>
        )}
      </section>
    </div>
  );
}

