"use client";

import { useState, useContext, CSSProperties, PointerEvent } from "react";
import { PosterPrefsContext } from "../posterPrefs";
import layers from "../poster-layers.module.css";
import panelStyles from "./CountryPanel.module.css";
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

export function CountryPanel() {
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
      <div className={`${panelStyles.countryScene} ${layers.layerArt}`}>
        <div
          className={panelStyles.countryStage}
          data-active={tilt.active || undefined}
          onPointerMove={handlePointerMove}
          onPointerLeave={resetTilt}
          onPointerCancel={resetTilt}
        >
          <div className={panelStyles.countryRig} style={rigStyle}>
            <svg
              className={panelStyles.countryBase}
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
                className={panelStyles.countrySlice}
                style={{ "--z": slice.z } as CSSProperties}
                viewBox="-8 12 336 172"
                aria-hidden="true"
              >
                <path d={KYRGYZSTAN_PATH} fill={slice.fill} stroke={slice.fill} strokeWidth="1.2" strokeLinejoin="round" />
              </svg>
            ))}

            <svg
              className={panelStyles.countryTop}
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

            <div className={panelStyles.bishkekAnchor} aria-hidden="true">
              <span className={panelStyles.bishkekPulse} />
              <span className={panelStyles.bishkekBaseDot} />
              <span className={panelStyles.bishkekStem} />
              <span className={panelStyles.bishkekHead}>
                <span className={panelStyles.bishkekTag}>
                  <strong>Bishkek</strong>
                </span>
              </span>
            </div>
          </div>
        </div>
      </div>

      <section className={layers.passportNote} aria-label="Kisah naturalisasi Joel Kojo di Kirgizstan">
        <span className={panelStyles.countryStamp} aria-hidden="true">KGZ</span>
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

