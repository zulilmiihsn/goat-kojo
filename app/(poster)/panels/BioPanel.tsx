"use client";

import Image from "next/image";
import { useState, useRef, useId } from "react";
import type { Preview } from "../posterPrefs";
import layers from "../poster-layers.module.css";
import panelStyles from "./BioPanel.module.css";
const CLUB_TRAIL = [
  { year: "2017", span: "2017–21", club: "Alay", place: "Kirgizstan", note: "Langkah pertama merantau ke Liga Kirgizstan di usia 19 tahun." },
  { year: "2021", span: "2021–23", club: "Dordoi Bishkek", place: "Kirgizstan", note: "Tajam di klub tersukses Kirgizstan hingga dipanggil timnas." },
  { year: "2023", span: "2023–24", club: "Dinamo Samarqand", place: "Uzbekistan", note: "Klubnya saat mencetak gol penyeimbang bersejarah di Piala Asia 2023." },
  { year: "2025", span: "2025–26", club: "Esteghlal", place: "Iran", note: "Tampil di kasta tertinggi Iran, sempat dipinjamkan ke Neftchi Fergana." },
  { year: "2026", span: "2026–kini", club: "Navbahor", place: "Uzbekistan", note: "Kembali merumput di Liga Super Uzbekistan bersama PFC Navbahor." },
] as const;

export function BioPanel({ preview }: { preview?: Preview }) {
  const [selected, setSelected] = useState(2);
  const baseId = useId();
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);

  function selectTab(index: number, focus = false) {
    setSelected(index);
    if (focus) tabRefs.current[index]?.focus();
  }

  function onTabKeyDown(event: { key: string; preventDefault: () => void }, index: number) {
    let next: number | null = null;
    if (event.key === "ArrowRight") next = (index + 1) % CLUB_TRAIL.length;
    else if (event.key === "ArrowLeft") next = (index - 1 + CLUB_TRAIL.length) % CLUB_TRAIL.length;
    else if (event.key === "Home") next = 0;
    else if (event.key === "End") next = CLUB_TRAIL.length - 1;
    if (next === null) return;
    event.preventDefault();
    selectTab(next, true);
  }

  return (
    <div className={layers.bioSpread}>
      <div className={`${panelStyles.bioStage} ${layers.layerArt}`}>
        <Image
          className={panelStyles.bioCutout}
          src={preview?.src ?? "/poster/left-action-full.webp"}
          width={preview?.width ?? 232}
          height={preview?.height ?? 520}
          alt="Ilustrasi aksi Joel Kojo"
          unoptimized
        />
        <span className={panelStyles.bioOriginRibbon} aria-hidden="true">
          GHANA <span>→</span> KIRGIZSTAN
        </span>
      </div>

      <section className={layers.bioDossier} aria-label="Biodata Joel Kojo">
        <div className={panelStyles.bioHeroStats}>
          <div>
            <strong>174<small>cm</small></strong>
            <span>Tinggi</span>
          </div>
          <div>
            <strong>21 Agu</strong>
            <span>1998 · Accra</span>
          </div>
          <div>
            <strong>FW</strong>
            <span>No. 7 · KGZ</span>
          </div>
        </div>

        <div className={panelStyles.clubJourney}>
          <p className={panelStyles.clubHeading}>Jejak karier</p>
          <div className={panelStyles.clubTabs} role="tablist" aria-label="Jejak klub Joel Kojo">
            {CLUB_TRAIL.map((stop, index) => (
              <button
                key={stop.club}
                ref={(node) => {
                  tabRefs.current[index] = node;
                }}
                id={`${baseId}-tab-${index}`}
                type="button"
                role="tab"
                aria-selected={selected === index}
                aria-controls={`${baseId}-panel-${index}`}
                tabIndex={selected === index ? 0 : -1}
                className={panelStyles.clubTab}
                data-active={selected === index || undefined}
                onClick={() => selectTab(index)}
                onKeyDown={(event) => onTabKeyDown(event, index)}
              >
                {stop.year}
              </button>
            ))}
          </div>
          <div className={panelStyles.clubSpotlight}>
            {CLUB_TRAIL.map((stop, index) => (
              <div
                key={stop.club}
                id={`${baseId}-panel-${index}`}
                role="tabpanel"
                aria-labelledby={`${baseId}-tab-${index}`}
                hidden={selected !== index}
                tabIndex={selected === index ? 0 : -1}
                className={layers.clubPanel}
              >
                <div className={panelStyles.clubMeta}>
                  <strong>{stop.club}</strong>
                  <span>{stop.place} · {stop.span}</span>
                </div>
                <p>{stop.note}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}

