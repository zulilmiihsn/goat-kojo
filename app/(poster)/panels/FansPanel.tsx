"use client";

import type { RefObject } from "react";
import layers from "../poster-layers.module.css";
import panelStyles from "./FansPanel.module.css";

const goalHighlight = "https://www.youtube.com/watch?v=q6inMoI1SDE&t=163s";

export function FansPanel({ videoRef, soundOn }: { videoRef: RefObject<HTMLVideoElement | null>; soundOn: boolean }) {
  return (
    <>
      <div className={`${layers.layerArt} ${panelStyles.goalFilm}`}>
        <video
          ref={videoRef}
          aria-label="Gol Joel Kojo menit ke-80 melawan Oman"
          src="/poster/joel-goal-vs-oman.mp4"
          poster="/poster/joel-goal-vs-oman.webp"
          muted={!soundOn}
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
  );
}
