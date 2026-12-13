"use client";

import Image from "next/image";
import Link from "next/link";
import { createContext, useContext, useEffect, useId, useRef, useState, useSyncExternalStore, type CSSProperties, type PointerEvent, type ReactNode } from "react";
import { flushSync } from "react-dom";
import styles from "./poster.module.css";
import layers from "./poster-layers.module.css";
import { CoronationContext, useCoronationCounter, useCoronationFloats } from "./coronation";
import { playCrownChime, playStampThud } from "./posterAudio";

const matchReference = "https://en.wikipedia.org/wiki/2023_AFC_Asian_Cup_Group_F#Kyrgyzstan_vs_Oman";
const goalHighlight = "https://www.youtube.com/watch?v=q6inMoI1SDE&t=163s";

function GoalScores() {
  return (
    <ol className={layers.celebrationScores} aria-label="Perubahan skor Kirgizstan melawan Oman">
      <li><span className={layers.scoreMinute}>79′</span><span className={layers.scoreTeam}>Kirgizstan</span><strong>0–1</strong><span className={layers.scoreTeam}>Oman</span></li>
      <li><span className={layers.scoreMinute}>80′</span><span className={layers.scoreTeam}>Kirgizstan</span><strong>1–1</strong><span className={layers.scoreTeam}>Oman</span></li>
    </ol>
  );
}
const panels = {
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
type Panel = keyof typeof panels;
type Preview = { src: string; width: number; height: number };
export type PosterPrefs = {
  sound: boolean;
  motion: boolean;
  showHotspots: boolean;
};
const DEFAULT_PREFS: PosterPrefs = { sound: true, motion: true, showHotspots: false };
const PREFS_KEY = "joel-kojo-prefs";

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

function subscribeReducedMotion(onChange: () => void) {
  const query = window.matchMedia(REDUCED_MOTION_QUERY);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}

function getReducedMotionSnapshot() {
  return window.matchMedia(REDUCED_MOTION_QUERY).matches;
}

function getServerReducedMotionSnapshot() {
  return false;
}

export function PosterHotspot({ panel, label, className, children }: {
  panel: Panel;
  label: string;
  className: string;
  children: ReactNode;
}) {
  const open = useContext(PosterPanelContext);
  return (
    <button type="button" className={`${className} ${styles.artHotspot} ${styles.infoTrigger}`} aria-label={label} aria-haspopup="dialog" onClick={(event) => {
      const image = event.currentTarget.querySelector("img");
      if (!image?.src) {
        open(panel);
        return;
      }
      const currentSrc = image.currentSrc || image.src;
      const selected = new URL(currentSrc);
      const src = selected.pathname === "/_next/image" ? selected.searchParams.get("url") ?? currentSrc : currentSrc;
      open(panel, { src, width: image.naturalWidth || image.width, height: image.naturalHeight || image.height });
    }}>
      {children}
    </button>
  );
}

function Forward() {
  return (
    <>
      <div className={layers.tactics}>
        <div className={`${layers.field} ${layers.layerArt}`}>
          <svg viewBox="-4 -3 113 74" role="img" aria-label="Penanda nomor 7 menandai posisi penyerang di dalam kotak penalti lawan dengan arah lari menuju gawang.">
            <defs>
              <radialGradient id="strikerZoneGlow" cx="93" cy="24" r="17" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#ffcb56" stopOpacity=".46" />
                <stop offset="55%" stopColor="#d64a22" stopOpacity=".2" />
                <stop offset="100%" stopColor="#d64a22" stopOpacity="0" />
              </radialGradient>
              <clipPath id="pitchBounds">
                <rect width="105" height="68" />
              </clipPath>
            </defs>
            {/* Field coordinates are in metres. The viewBox adds room for both goals. */}
            <rect width="105" height="68" fill="#291b18" />
            <g fill="#f5e3b4" fillOpacity=".035">
              <rect x="10.5" width="10.5" height="68" />
              <rect x="31.5" width="10.5" height="68" />
              <rect x="52.5" width="10.5" height="68" />
              <rect x="73.5" width="10.5" height="68" />
              <rect x="94.5" width="10.5" height="68" />
            </g>
            <rect x="88.5" y="13.84" width="16.5" height="40.32" fill="#a86b32" fillOpacity=".36" />
            <circle cx="93" cy="24" r="17" fill="url(#strikerZoneGlow)" clipPath="url(#pitchBounds)" />
            <g fill="none" stroke="#f5e3b4" strokeWidth=".38">
              <rect width="105" height="68" />
              <path d="M52.5 0v68" />
              <circle cx="52.5" cy="34" r="9.15" />
              <path d="M0 13.84h16.5v40.32H0m105 0H88.5V13.84H105M0 24.84h5.5v18.32H0m105 0h-5.5V24.84h5.5" />
              <path d="M16.5 26.69a9.15 9.15 0 0 1 0 14.62m72 0a9.15 9.15 0 0 1 0-14.62" />
              <path d="M0 30.34h-2v7.32H0m105 0h2v-7.32h-2" opacity=".75" />
            </g>
            <g fill="#f5e3b4">
              <circle cx="11" cy="34" r=".45" />
              <circle cx="52.5" cy="34" r=".45" />
              <circle cx="94" cy="34" r=".45" />
            </g>
            <g fill="none" stroke="#ffd477" strokeLinecap="round" strokeLinejoin="round">
              <path d="M63 17Q76 14 86.2 21.8" strokeWidth=".85" strokeDasharray="2.2 1.7" opacity=".88" />
              <circle cx="63" cy="17" r="1.1" fill="#291b18" strokeWidth=".7" />
              <path d="M98.44 28.08 103.8 32.1" strokeWidth=".95" opacity=".95" />
              <path d="M101.53 31.96 103.8 32.1 103.03 29.96" strokeWidth=".95" opacity=".95" />
            </g>
            <g className={layers.strikerMarker}>
              <circle cx="93" cy="24" r="5.6" fill="none" stroke="#ffd477" strokeWidth="1" className={layers.strikerPulse} />
              <circle cx="93" cy="24" r="7.1" fill="none" stroke="#ffd477" strokeWidth=".5" strokeDasharray="3 2" opacity=".78" />
              <circle cx="93.7" cy="24.8" r="5.3" fill="#160909" opacity=".68" />
              <circle cx="93" cy="24" r="5.6" fill="#240c0b" />
              <circle cx="93" cy="24" r="4.85" fill="#9e2416" stroke="#ffd477" strokeWidth="1.05" />
              <text
                x="93"
                y="24.35"
                textAnchor="middle"
                dominantBaseline="central"
                fill="#fff5dc"
                fontSize="6.1"
                fontWeight="900"
                fontFamily="Impact, Haettenschweiler, 'Arial Narrow Bold', system-ui, sans-serif"
              >
                7
              </text>
            </g>
          </svg>
        </div>
        <section className={layers.statTicket} aria-label="Statistik laga lawan Oman">
          <p className={layers.matchContext}>Lawan Oman · 25 Januari 2024</p>
          <dl className={layers.playerStats}>
            <div><dt>Gol Joel</dt><dd>1</dd></div>
            <div><dt>Menit gol</dt><dd>80′</dd></div>
          </dl>
          <a href={matchReference}>Catatan pertandingan ↗</a>
        </section>
      </div>
    </>
  );
}

const KYRGYZSTAN_PATH =
  "M66.8,69.9L72.2,55.9L87.9,51.3L127.1,62.4L130.8,43.5L144.4,36.9L178.3,50.3L187.0,46.8L226.5,47.7L261.9,51.0L273.9,62.5L288.6,67.2L285.3,74.4L247.7,91.8L239.2,104.5L208.6,108.3L199.5,128.7L174.3,124.4L157.8,130.7L135.0,145.8L138.3,153.3L131.5,160.6L86.4,165.5L57.0,155.1L31.1,157.5L33.3,139.1L59.3,144.5L68.0,134.6L86.2,137.7L116.7,114.7L88.5,97.8L71.5,105.8L53.9,93.8L73.9,73.0L66.8,69.9Z";

const RELIEF_LAYERS = [
  { z: 2, fill: "#38120e" },
  { z: 4, fill: "#481611" },
  { z: 6, fill: "#5a1b14" },
  { z: 8, fill: "#6b2016" },
  { z: 10, fill: "#7d2618" },
  { z: 12, fill: "#8f2c1a" },
  { z: 14, fill: "#b56a2c" },
  { z: 16, fill: "#e0a54b" },
];

function CountryRelief() {
  const { motionEnabled } = useContext(PosterPrefsContext);
  const [tilt, setTilt] = useState({ rx: 35, ry: -10, gx: 42, gy: 32, active: false });

  function handlePointerMove(event: PointerEvent<HTMLDivElement>) {
    if (!motionEnabled) return;
    const rect = event.currentTarget.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const nx = (event.clientX - rect.left) / rect.width;
    const ny = (event.clientY - rect.top) / rect.height;
    const ry = (nx - 0.5) * 34;
    const rx = 35 + (0.5 - ny) * 26;
    setTilt({ rx, ry, gx: nx * 100, gy: ny * 100, active: true });
  }

  function resetTilt() {
    setTilt({ rx: 35, ry: -10, gx: 42, gy: 32, active: false });
  }

  const rigStyle = {
    "--rx": `${tilt.rx.toFixed(1)}deg`,
    "--ry": `${tilt.ry.toFixed(1)}deg`,
    "--rz": "-3deg",
  } as CSSProperties;

  return (
    <div className={layers.passport}>
      <div className={`${layers.countryScene} ${layers.layerArt}`}>
        <div
          className={layers.countryStage}
          data-active={tilt.active || undefined}
          onPointerMove={handlePointerMove}
          onPointerLeave={resetTilt}
          onPointerCancel={resetTilt}
        >
          <div className={layers.countryRig} style={rigStyle}>
            <svg
              className={layers.countryBase}
              viewBox="-8 12 336 172"
              aria-hidden="true"
            >
              <g fill="none" stroke="#f5e3b4" strokeOpacity=".22" strokeWidth=".65">
                <ellipse cx="160" cy="98" rx="148" ry="72" strokeDasharray="3 4" />
                <ellipse cx="160" cy="98" rx="108" ry="52" strokeOpacity=".15" />
                <path d="M12 98h296M160 22v152" strokeOpacity=".14" />
              </g>
              <path d={KYRGYZSTAN_PATH} fill="#140708" fillOpacity=".72" transform="translate(5 10)" />
            </svg>

            {RELIEF_LAYERS.map((slice) => (
              <svg
                key={slice.z}
                className={layers.countrySlice}
                style={{ "--z": slice.z } as CSSProperties}
                viewBox="-8 12 336 172"
                aria-hidden="true"
              >
                <path d={KYRGYZSTAN_PATH} fill={slice.fill} stroke={slice.fill} strokeWidth="1.2" strokeLinejoin="round" />
              </svg>
            ))}

            <svg
              className={layers.countryTop}
              viewBox="-8 12 336 172"
              role="img"
              aria-label="Peta relief 3D Kirgizstan dengan penanda ibu kota Bishkek dan danau Issyk-Kul."
            >
              <defs>
                <linearGradient id="kgzSurface" x1="15%" y1="10%" x2="85%" y2="95%">
                  <stop offset="0%" stopColor="#c53b22" />
                  <stop offset="52%" stopColor="#9c2618" />
                  <stop offset="100%" stopColor="#6c1914" />
                </linearGradient>
                <radialGradient id="kgzSheen" cx={`${tilt.gx.toFixed(1)}%`} cy={`${tilt.gy.toFixed(1)}%`} r="58%">
                  <stop offset="0%" stopColor="#ffe7a8" stopOpacity=".32" />
                  <stop offset="55%" stopColor="#ffcb56" stopOpacity=".08" />
                  <stop offset="100%" stopColor="#ffcb56" stopOpacity="0" />
                </radialGradient>
                <clipPath id="kgzClip">
                  <path d={KYRGYZSTAN_PATH} />
                </clipPath>
              </defs>
              <path d={KYRGYZSTAN_PATH} fill="url(#kgzSurface)" />
              <path d={KYRGYZSTAN_PATH} fill="url(#kgzSheen)" />
              <g clipPath="url(#kgzClip)" fill="none" stroke="#ffd477" strokeLinecap="round">
                <path d="M44 126c34-16 66-22 104-12 36 10 74-6 118-30" strokeWidth=".8" strokeOpacity=".26" />
                <path d="M56 106c38-18 76-26 118-16 34 8 68-8 106-28" strokeWidth=".7" strokeOpacity=".22" />
                <path d="M74 84c36-14 70-20 108-12 32 7 64-4 96-18" strokeWidth=".65" strokeOpacity=".2" />
                <path d="M98 144c30-10 56-16 86-10" strokeWidth=".65" strokeOpacity=".18" />
                <ellipse
                  cx="216"
                  cy="64.5"
                  rx="16.5"
                  ry="5.2"
                  transform="rotate(-7 216 64.5)"
                  fill="#2a1617"
                  fillOpacity=".78"
                  stroke="#ffd477"
                  strokeWidth=".75"
                  strokeOpacity=".58"
                />
              </g>
              <path d={KYRGYZSTAN_PATH} fill="none" stroke="#ffd477" strokeWidth="1.65" strokeLinejoin="round" />
            </svg>

            <div className={layers.bishkekAnchor} aria-hidden="true">
              <span className={layers.bishkekPulse} />
              <span className={layers.bishkekBaseDot} />
              <span className={layers.bishkekStem} />
              <span className={layers.bishkekHead}>
                <span className={layers.bishkekTag}>
                  <strong>Bishkek</strong>
                </span>
              </span>
            </div>
          </div>
        </div>
      </div>

      <section className={layers.passportNote} aria-label="Kisah naturalisasi Joel Kojo di Kirgizstan">
        <span className={layers.countryStamp} aria-hidden="true">KGZ</span>
        <p>
          Lahir di <strong>Ghana</strong>, Joel merantau ke Liga Kirgizstan sejak <strong>2017</strong> (Alay &amp; Dordoi Bishkek), jadi top skor liga, dan menetap lebih dari 5 tahun hingga berkeluarga di sana.
        </p>
        <p>
          Memenuhi syarat residensi, ia resmi <strong>dinaturalisasi</strong> dan debut bersama timnas Kirgizstan lawan Iran pada <strong>16 Juni 2023</strong>.
        </p>
      </section>
    </div>
  );
}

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

function GoatStamps({ preview }: { preview?: Preview }) {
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
      <div className={`${layers.goatCanvas} ${layers.layerArt}`}>
        <button
          type="button"
          className={layers.goatStageBtn}
          onClick={stampNext}
          disabled={allStamped}
          aria-label={allStamped ? "Semua stempel gelar netizen sudah terpasang" : "Cap stempel gelar netizen berikutnya"}
        >
          <span key={impact} className={layers.goatFigure} data-impact={impact > 0 ? "true" : undefined}>
            <Image
              className={layers.goatArt}
              src={preview?.src ?? "/poster/goat-2x.webp"}
              width={preview?.width ?? 308}
              height={preview?.height ?? 308}
              alt="Ilustrasi kambing GOAT Joel Kojo"
              unoptimized
            />
          </span>
          <span className={layers.stampLayer} aria-hidden="true">
            {GOAT_STAMPS.slice(0, count).map((item, index) => (
              <span
                key={`${item.id}-${index === count - 1 ? impact : 0}`}
                className={layers.rubberStamp}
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

const SPARK_VECTORS = [
  { dx: "-64px", dy: "-42px", scale: 1.05 },
  { dx: "-24px", dy: "-68px", scale: 0.85 },
  { dx: "26px", dy: "-66px", scale: 1.1 },
  { dx: "66px", dy: "-38px", scale: 0.9 },
  { dx: "72px", dy: "14px", scale: 0.85 },
  { dx: "40px", dy: "52px", scale: 0.95 },
  { dx: "-44px", dy: "50px", scale: 0.9 },
  { dx: "-72px", dy: "12px", scale: 0.8 },
];

function coronationRank(count: number) {
  if (count === 0) return "Klik mahkota untuk memberi hormat pada penyelamat 16 besar.";
  if (count <= 2) return "Resmi dinobatkan jadi penyelamat Garuda di Doha.";
  if (count <= 6) return "Raja tak terduga Piala Asia 2023 pilihan warganet.";
  return "Legenda abadi nomor punggung 7 di hati suporter Indonesia.";
}

function CrownTribute() {
  const { prefs, motionEnabled } = useContext(PosterPrefsContext);
  const { total, mode, syncError, coronate: sendCoronation } = useCoronationCounter();
  const { floats, spawnFloat } = useCoronationFloats(motionEnabled);
  const [burstId, setBurstId] = useState(0);
  const [tilt, setTilt] = useState({ rx: 14, ry: -12, gx: 38, gy: 32, active: false });

  function coronate() {
    if (prefs.sound) playCrownChime();
    setBurstId((prev) => prev + 1);
    spawnFloat();
    sendCoronation();
  }

  function handlePointerMove(event: PointerEvent<HTMLDivElement>) {
    if (!motionEnabled) return;
    const rect = event.currentTarget.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const nx = (event.clientX - rect.left) / rect.width;
    const ny = (event.clientY - rect.top) / rect.height;
    setTilt({
      rx: 14 + (0.5 - ny) * 28,
      ry: (nx - 0.5) * 36,
      gx: nx * 100,
      gy: ny * 100,
      active: true,
    });
  }

  function resetTilt() {
    setTilt({ rx: 14, ry: -12, gx: 38, gy: 32, active: false });
  }

  const rigStyle = {
    "--rx": `${tilt.rx.toFixed(1)}deg`,
    "--ry": `${tilt.ry.toFixed(1)}deg`,
    "--gx": `${tilt.gx.toFixed(1)}%`,
    "--gy": `${tilt.gy.toFixed(1)}%`,
  } as CSSProperties;

  return (
    <div className={layers.crownHall}>
      <div className={`${layers.crownScene} ${layers.layerArt}`}>
        <div
          className={layers.crownStage}
          data-active={tilt.active || undefined}
          onPointerMove={handlePointerMove}
          onPointerLeave={resetTilt}
          onPointerCancel={resetTilt}
        >
          <span className={layers.coronationFloats} aria-hidden="true">
            {floats.map((item) => (
              <svg
                key={item.id}
                className={layers.coronationFloat}
                style={{ "--x": `${item.x}%`, "--drift": `${item.drift}px`, "--tilt": `${item.tilt}deg`, "--size": item.size } as CSSProperties}
                viewBox="0 0 24 24"
              >
                <path d="m3 18 1.5-10 5.5 4.5L12 5l2 7.5L19.5 8 21 18H3Z" />
              </svg>
            ))}
          </span>
          <button
            type="button"
            className={layers.crownTrigger}
            onClick={coronate}
            aria-label="Kirim penobatan untuk Joel Kojo"
          >
            <span className={layers.crownRig} style={rigStyle}>
              <span className={layers.crownOrbit} aria-hidden="true" />
              <span className={layers.crownShadow} aria-hidden="true" />
              <span key={burstId} className={layers.crownBody} data-burst={burstId > 0 ? "true" : undefined}>
                <Image className={layers.crownImg} src="/crown.webp" alt="Mahkota emas Joel Kojo" width={219} height={120} unoptimized />
                <span className={layers.crownFoil} aria-hidden="true" />
              </span>
              {burstId > 0 && (
                <span key={`sparks-${burstId}`} className={layers.crownSparks} aria-hidden="true">
                  {SPARK_VECTORS.map((spark, index) => (
                    <svg
                      key={index}
                      className={layers.crownSpark}
                      style={{ "--dx": spark.dx, "--dy": spark.dy, "--sc": spark.scale } as CSSProperties}
                      width="14"
                      height="14"
                      viewBox="0 0 16 16"
                      fill="#ffd477"
                    >
                      <path d="M8 0 9.8 6.2 16 8 9.8 9.8 8 16 6.2 9.8 0 8 6.2 6.2Z" />
                    </svg>
                  ))}
                </span>
              )}
            </span>
          </button>
        </div>
      </div>

      <section className={layers.crownNote} aria-label="Penobatan Joel Kojo">
        <p className={layers.coronationCount}>
          <strong key={total ?? "loading"}>{total === null ? "…" : total.toLocaleString("id-ID")}</strong>
          <span>kali dinobatkan{mode === "local" ? " dari perangkat ini" : ""}</span>
        </p>
        {syncError && (
          <p className={layers.coronationStatus} role="status">
            {syncError === "limited"
              ? "Batas penobatan tercapai — coba lagi sebentar lagi."
              : "Penobatan terakhir belum terkirim. Cek koneksi lalu coba lagi."}
          </p>
        )}
        <p aria-live="polite">{coronationRank(total ?? 0)}</p>
        <div className={layers.actionRow}>
          <button type="button" className={layers.actionBtn} aria-label="Kirim penobatan untuk Joel Kojo" onClick={coronate}>
            <svg aria-hidden="true" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="m3 18 1.5-10 5.5 4.5L12 5l2 7.5L19.5 8 21 18H3Z" />
            </svg>
            Nobatkan
          </button>
        </div>
      </section>
    </div>
  );
}

const CLUB_TRAIL = [
  { year: "2017", span: "2017–21", club: "Alay", place: "Kirgizstan", note: "Langkah pertama merantau ke Liga Kirgizstan di usia 19 tahun." },
  { year: "2021", span: "2021–23", club: "Dordoi Bishkek", place: "Kirgizstan", note: "Tajam di klub tersukses Kirgizstan hingga dipanggil timnas." },
  { year: "2023", span: "2023–24", club: "Dinamo Samarqand", place: "Uzbekistan", note: "Klubnya saat mencetak gol penyeimbang bersejarah di Piala Asia 2023." },
  { year: "2025", span: "2025–26", club: "Esteghlal", place: "Iran", note: "Tampil di kasta tertinggi Iran, sempat dipinjamkan ke Neftchi Fergana." },
  { year: "2026", span: "2026–kini", club: "Navbahor", place: "Uzbekistan", note: "Kembali merumput di Liga Super Uzbekistan bersama PFC Navbahor." },
] as const;

function PlayerBio({ preview }: { preview?: Preview }) {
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
      <div className={`${layers.bioStage} ${layers.layerArt}`}>
        <Image
          className={layers.bioCutout}
          src={preview?.src ?? "/poster/left-action-full.webp"}
          width={preview?.width ?? 232}
          height={preview?.height ?? 520}
          alt="Ilustrasi aksi Joel Kojo"
          unoptimized
        />
        <span className={layers.bioOriginRibbon} aria-hidden="true">
          GHANA <span>→</span> KIRGIZSTAN
        </span>
      </div>

      <section className={layers.bioDossier} aria-label="Biodata Joel Kojo">
        <div className={layers.bioHeroStats}>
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

        <div className={layers.clubJourney}>
          <p className={layers.clubHeading}>Jejak karier</p>
          <div className={layers.clubTabs} role="tablist" aria-label="Jejak klub Joel Kojo">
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
                className={layers.clubTab}
                data-active={selected === index || undefined}
                onClick={() => selectTab(index)}
                onKeyDown={(event) => onTabKeyDown(event, index)}
              >
                {stop.year}
              </button>
            ))}
          </div>
          <div className={layers.clubSpotlight}>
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
                <div className={layers.clubMeta}>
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

function Celebration({ closing }: { closing: boolean }) {
  const { motionEnabled } = useContext(PosterPrefsContext);
  const [playing, setPlaying] = useState(false);
  const [failed, setFailed] = useState(false);

  const showClip = motionEnabled && !closing && !failed;

  return (
    <div className={layers.celebrationSpread}>
      <div className={layers.celebrationMedia}>
        <div className={`${layers.layerArt} ${layers.celebrationStage}`} data-playing={(showClip && playing) || undefined}>
          <Image
            className={layers.celebrationCutout}
            src="/poster/kojo-celebration-cutout.png"
            alt="Joel Kojo merayakan gol dengan kedua tangan terangkat."
            width={479}
            height={921}
            unoptimized
          />
          {showClip && (
            <video
              className={layers.celebrationFilm}
              aria-label="Rekaman selebrasi Joel Kojo melawan Oman"
              src="/poster/kojo-celebration-loop.mp4"
              autoPlay
              loop
              muted
              playsInline
              onPlaying={() => setPlaying(true)}
              onError={() => { setFailed(true); setPlaying(false); }}
            />
          )}
        </div>
      </div>
      <div className={`${layers.goalNote} ${layers.celebrationNote}`}>
        <GoalScores />
        <p>Gol Kojo menahan Oman di 2 poin. Indonesia, dengan 3 poin, lolos ke <strong>16 besar</strong>.</p>
      </div>
    </div>
  );
}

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

function SettingsPanel({ legacy }: { legacy: boolean }) {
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
    <div className={`${layers.settingsDeck} ${layers.layerArt}`}>
      <div className={layers.sealGrid}>
        {SETTING_SEALS.map((item) => {
          const on = prefs[item.key];
          return (
            <button
              key={item.key}
              type="button"
              role="switch"
              aria-checked={on}
              className={layers.sealToggle}
              data-on={on || undefined}
              style={{ "--tilt": item.tilt } as CSSProperties}
              onClick={() => toggle(item.key)}
            >
              <span className={layers.sealMedallion} aria-hidden="true">
                <svg className={layers.sealSvg} viewBox="0 0 44 44">
                  <path className={layers.sealFace} d={item.shape} />
                  <path
                    className={layers.sealRing}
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
                <span className={layers.sealState}>{on ? "ON" : "OFF"}</span>
              </span>
              <span className={layers.sealLabel}>{item.label}</span>
            </button>
          );
        })}
      </div>

      <div className={layers.settingsResetRow}>
        <button type="button" className={layers.resetLink} onClick={handleReset}>
          <svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M3 12a9 9 0 1 0 3-6.7L3 8" />
            <path d="M3 3v5h5" />
          </svg>
          Reset awal
        </button>
        {cleared && <span className={layers.resetNote} role="status">Direset</span>}
      </div>

      <Link className={layers.legacyLink} href={legacy ? "/" : "/lawas"}>
        {legacy ? "Kembali ke versi baru" : "Kembali ke versi lawas"}
        <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
          <path d="M4 12h15m-5-5 5 5-5 5" />
        </svg>
      </Link>
    </div>
  );
}

export function PosterTopBar() {
  const open = useContext(PosterPanelContext);
  const { prefs, updatePref } = useContext(PosterPrefsContext);

  return (
    <div className={styles.topBar}>
      <button
        type="button"
        className={styles.topBtn}
        aria-label="Pengaturan"
        aria-haspopup="dialog"
        onClick={() => open("settings")}
      >
        <svg aria-hidden="true" className={styles.topStamp} viewBox="0 0 44 44">
          <path className={styles.stampFace} d="M16 4 22 2.5l5.5 2 5 .8 2.7 4.2 4 2.5.7 4.7 2 5.3-2.3 5-.7 4.8-4.5 2.4-2.4 4.3-5.3.5-4.7 2-5.2-1.6-4.9-.8-2.8-4-4.3-3.1-.4-5.1-2.1-5L4.8 17l.8-4.9 4.5-2.4L13 5.6Z" />
          <path className={styles.stampImpression} d="M8.2 18.7c1-5 4.5-8.9 9-10.2m3.7-.9 1.5-.1m8.7 2.9 1.7 1.3m2.8 12.6c-.7 5.5-4.9 10-10.1 11.4m-4.1.5-1.7-.2m-7.5-3.5-1.4-1.4" />
          <path fill="currentColor" fillRule="evenodd" d="m19.4 12.4 4.4-.2.9 3.1 1.4.7 2.8-1.3 2.3 3.7-2 2.1.1 1.8 2.2 2-2.1 3.8-2.9-1.1-1.5.9-.5 3.1-4.5.2-1-3-1.5-.8-2.7 1.3-2.4-3.7 2.1-2.2-.1-1.7-2.3-2 2.1-3.9 2.9 1.1 1.5-.9.8-3Zm2.3 5.8a3.8 3.8 0 1 0 .3 7.6 3.8 3.8 0 0 0-.3-7.6Z" />
        </svg>
      </button>
      <button
        type="button"
        className={styles.topBtn}
        data-muted={!prefs.sound || undefined}
        aria-label={prefs.sound ? "Matikan suara" : "Nyalakan suara"}
        aria-pressed={prefs.sound}
        onClick={() => updatePref("sound", !prefs.sound)}
      >
        <svg aria-hidden="true" className={styles.topStamp} viewBox="0 0 44 44">
          <path className={styles.stampFace} d="M11 7 17 4l5.7.1 3.8-1 5 2.8 4.4 2.7 1.5 4.4 3 4.3-.6 4.9 1.1 4.3-2.7 4.5-3.1 4.4-4.1 1.4-4.5 3.2-4.9-.5-5.5.9-4.4-3-4.7-2.4-1.4-5-2.5-4 1.3-5.1.2-4.9 3.4-3.4Z" />
          <path className={styles.stampImpression} d="M8.7 17.1a14.5 14.5 0 0 1 8.1-8.4m4-.9 2-.1m8.9 3.9 1.2 1.2m1.7 14.7a14.7 14.7 0 0 1-10.5 8.6m-3.8.1-1.8-.4m-6-3.6-1.1-1.2" />
          <path fill="currentColor" d="m11.7 18.6 4.2-.1 5.9-4.7.4 15.9-6.3-4.4-4.1-.2Z" />
          <path
            d={prefs.sound ? "M25.9 18.4q3.1 3.2.3 7.1m3-10.2q6.3 6.1.4 13.2" : "m25.7 18.8 5.8 6.2m-.4-6.4-5.4 6.7"}
            fill="none"
            stroke="currentColor"
            strokeWidth="1.7"
            strokeLinecap="round"
          />
        </svg>
      </button>
    </div>
  );
}

export function PosterLabels({ children }: { children: ReactNode }) {
  const open = useContext(PosterPanelContext);
  return (
    <>
      <button type="button" className={`${styles.goatLabel} ${styles.infoTrigger}`} aria-label="The GOAT — Video gol penyelamat Indonesia" aria-haspopup="dialog" onClick={() => open("fans")}>
        <Image src="/poster/the-goat-lettering.svg" alt="" width={170} height={56} />
      </button>
      {children}
      <div className={styles.playerLabel}>
        <Image src="/poster/player-label.svg" alt="" width={380} height={44} />
        <button type="button" className={`${styles.infoTrigger} ${styles.forwardTrigger}`} aria-label="FW — Penyerang" aria-haspopup="dialog" onClick={() => open("forward")} />
        <button type="button" className={`${styles.infoTrigger} ${styles.countryTrigger}`} aria-label="Tim nasional Kirgizstan" aria-haspopup="dialog" onClick={() => open("country")} />
      </div>
    </>
  );
}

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
          {panel === "fans" && (
            <>
              <div className={`${layers.layerArt} ${layers.goalFilm}`}>
                <video
                  ref={goalVideo}
                  aria-label="Gol Joel Kojo menit ke-80 melawan Oman"
                  src="/poster/joel-goal-vs-oman.mp4"
                  poster="/poster/joel-goal-vs-oman.webp"
                  muted={!prefs.sound}
                  controls
                  playsInline
                  preload="none"
                >
                  <track kind="captions" src="/poster/joel-goal-vs-oman.id.vtt" srcLang="id" label="Bahasa Indonesia" />
                </video>
              </div>
              <div className={layers.goalNote}>
                <p>Gol Joel pada menit ke-80 menahan Oman di <strong>2 poin</strong>. Indonesia, dengan <strong>3 poin</strong>, lolos ke babak 16 besar lewat jalur peringkat tiga terbaik.</p>
                <a href={goalHighlight}>Highlight resmi AFC</a>
              </div>
            </>
          )}
          {panel === "forward" && <Forward />}
          {panel === "country" && <CountryRelief />}
          {panel === "goat" && <GoatStamps preview={preview} />}
          {panel === "leftPose" && <PlayerBio preview={preview} />}
          {panel === "rightPose" && <Celebration closing={closing} />}
          {panel === "crown" && <CrownTribute />}
          {panel === "goatStory" && (
            <>
              <div className={`${layers.layerArt} ${layers.goatScoreboard}`}>
                <GoalScores />
              </div>
              <p>Gol Kojo menahan Oman di 2 poin. Indonesia, dengan 3 poin, lolos ke <strong>16 besar Piala Asia untuk pertama kalinya</strong>. Di poster ini, julukan <strong>GOAT</strong> jadi ucapan terima kasih dari fans Indonesia.</p>
            </>
          )}
          {panel === "settings" && <SettingsPanel legacy={legacy} />}
        </div>
      </dialog>
      </PosterPanelContext.Provider>
    </PosterPrefsContext.Provider>
  );
}
