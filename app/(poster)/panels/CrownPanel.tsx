"use client";

import Image from "next/image";
import { useState, useContext, CSSProperties, PointerEvent } from "react";
import { PosterPrefsContext } from "../posterPrefs";
import { playCrownChime } from "../posterAudio";
import { useCoronationCounter, useCoronationFloats } from "../coronation";
import layers from "../poster-layers.module.css";
import panelStyles from "./CrownPanel.module.css";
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

export function CrownPanel() {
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
      <div className={`${panelStyles.crownScene} ${layers.layerArt}`}>
        <div
          className={panelStyles.crownStage}
          data-active={tilt.active || undefined}
          onPointerMove={handlePointerMove}
          onPointerLeave={resetTilt}
          onPointerCancel={resetTilt}
        >
          <span className={panelStyles.coronationFloats} aria-hidden="true">
            {floats.map((item) => (
              <svg
                key={item.id}
                className={panelStyles.coronationFloat}
                style={{ "--x": `${item.x}%`, "--drift": `${item.drift}px`, "--tilt": `${item.tilt}deg`, "--size": item.size } as CSSProperties}
                viewBox="0 0 24 24"
              >
                <path d="m3 18 1.5-10 5.5 4.5L12 5l2 7.5L19.5 8 21 18H3Z" />
              </svg>
            ))}
          </span>
          <button
            type="button"
            className={panelStyles.crownTrigger}
            onClick={coronate}
            aria-label="Kirim penobatan untuk Joel Kojo"
          >
            <span className={panelStyles.crownRig} style={rigStyle}>
              <span className={panelStyles.crownOrbit} aria-hidden="true" />
              <span className={panelStyles.crownShadow} aria-hidden="true" />
              <span key={burstId} className={panelStyles.crownBody} data-burst={burstId > 0 ? "true" : undefined}>
                <Image className={panelStyles.crownImg} src="/crown.webp" alt="Mahkota emas Joel Kojo" width={219} height={120} unoptimized />
                <span className={panelStyles.crownFoil} aria-hidden="true" />
              </span>
              {burstId > 0 && (
                <span key={`sparks-${burstId}`} className={panelStyles.crownSparks} aria-hidden="true">
                  {SPARK_VECTORS.map((spark, index) => (
                    <svg
                      key={index}
                      className={panelStyles.crownSpark}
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
              : syncError === "unavailable"
                ? "Server penobatan tidak tercapai — hitungan memakai perangkat ini."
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

