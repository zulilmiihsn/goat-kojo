"use client";

import Image from "next/image";
import { useContext, useState, type CSSProperties } from "react";
import { PosterPanelContext, PosterPrefsContext } from "./posterPrefs";
import { useCoronationCounter, useCoronationFloats } from "./coronation";
import { playCrownChime } from "./posterAudio";
import styles from "./poster.module.css";

const countFormat = new Intl.NumberFormat("id-ID", { notation: "compact", maximumFractionDigits: 1 });

export default function Crown() {
  const open = useContext(PosterPanelContext);
  const [playing, setPlaying] = useState(false);

  return (
    <button
      type="button"
      className={styles.crown}
      aria-label="Penobatan Joel Kojo"
      aria-haspopup="dialog"
      data-playing={playing || undefined}
      onClick={() => {
        setPlaying(true);
        open("crown");
      }}
      onPointerEnter={(event) => {
        if (event.pointerType === "mouse") setPlaying(true);
      }}
    >
      <span
        className={styles.crownFace}
        onAnimationEnd={(event) => {
          if (event.target === event.currentTarget) setPlaying(false);
        }}
      >
        <Image src="/crown.webp" alt="" width={219} height={120} unoptimized />
        <span className={styles.crownGlint} aria-hidden="true" />
      </span>
    </button>
  );
}

export function CrownSendLove({ className = styles.crown }: { className?: string }) {
  const { prefs, motionEnabled } = useContext(PosterPrefsContext);
  const { total, mode, syncError, coronate } = useCoronationCounter();
  const { floats, spawnFloat } = useCoronationFloats(motionEnabled);
  const [playing, setPlaying] = useState(false);

  const syncSuffix =
    syncError === "limited"
      ? " Batas penobatan tercapai, coba sebentar lagi."
      : syncError === "sync_failed"
        ? " Sinkronisasi terakhir gagal."
        : "";
  const totalLabel =
    total === null
      ? "Nobatkan Joel Kojo"
      : `Nobatkan Joel Kojo. Sudah dinobatkan ${total.toLocaleString("id-ID")} kali${mode === "local" ? " dari perangkat ini" : ""}.${syncSuffix}`;

  return (
    <button
      type="button"
      className={`${className} ${styles.crownSendLove}`}
      aria-label={totalLabel}
      data-playing={playing || undefined}
      onClick={() => {
        if (prefs.sound) playCrownChime();
        setPlaying(true);
        spawnFloat();
        coronate();
      }}
      onPointerEnter={(event) => {
        if (event.pointerType === "mouse") setPlaying(true);
      }}
    >
      <span
        className={styles.crownFace}
        onAnimationEnd={(event) => {
          if (event.target === event.currentTarget) setPlaying(false);
        }}
      >
        <Image src="/crown.webp" alt="" width={219} height={120} unoptimized />
        <span className={styles.crownGlint} aria-hidden="true" />
      </span>

      <span className={styles.crownFloats} aria-hidden="true">
        {floats.map((item) => (
          <svg
            key={item.id}
            className={styles.crownFloat}
            style={{ "--x": `${item.x}%`, "--drift": `${item.drift}px`, "--tilt": `${item.tilt}deg`, "--size": item.size } as CSSProperties}
            viewBox="0 0 24 24"
          >
            <path d="m3 18 1.5-10 5.5 4.5L12 5l2 7.5L19.5 8 21 18H3Z" />
          </svg>
        ))}
      </span>

      {total !== null && (
        <span className={styles.crownCount} aria-hidden="true">
          <svg viewBox="0 0 24 24">
            <path d="m3 18 1.5-10 5.5 4.5L12 5l2 7.5L19.5 8 21 18H3Z" />
          </svg>
          <span key={total} className={styles.crownCountValue}>
            {countFormat.format(total)}
          </span>
        </span>
      )}
    </button>
  );
}
