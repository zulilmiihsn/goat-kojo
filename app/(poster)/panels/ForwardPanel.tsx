"use client";

import layers from "../poster-layers.module.css";
import panelStyles from "./ForwardPanel.module.css";

const matchReference = "https://en.wikipedia.org/wiki/2023_AFC_Asian_Cup_Group_F#Kyrgyzstan_vs_Oman";

export function ForwardPanel() {
  return (
      <div className={layers.tactics}>
        <div className={`${panelStyles.field} ${layers.layerArt}`}>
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
            <g className={panelStyles.strikerMarker}>
              <circle cx="93" cy="24" r="5.6" fill="none" stroke="#ffd477" strokeWidth="1" className={panelStyles.strikerPulse} />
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
          <dl className={panelStyles.playerStats}>
            <div><dt>Gol Joel</dt><dd>1</dd></div>
            <div><dt>Menit gol</dt><dd>80′</dd></div>
          </dl>
          <a href={matchReference}>Catatan pertandingan ↗</a>
        </section>
      </div>
  );
}

