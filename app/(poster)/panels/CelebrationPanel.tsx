"use client";

import Image from "next/image";
import { useState, useContext } from "react";
import { PosterPrefsContext } from "../posterPrefs";
import { GoalScores } from "./GoalScores";
import layers from "../poster-layers.module.css";
import panelStyles from "./CelebrationPanel.module.css";
export function CelebrationPanel({ closing }: { closing: boolean }) {
  const { motionEnabled } = useContext(PosterPrefsContext);
  const [playing, setPlaying] = useState(false);
  const [failed, setFailed] = useState(false);

  const showClip = motionEnabled && !closing && !failed;

  return (
    <div className={panelStyles.celebrationSpread}>
      <div className={panelStyles.celebrationMedia}>
        <div className={`${layers.layerArt} ${panelStyles.celebrationStage}`} data-playing={(showClip && playing) || undefined}>
          <Image
            className={panelStyles.celebrationCutout}
            src="/poster/kojo-celebration-cutout.png"
            alt="Joel Kojo merayakan gol dengan kedua tangan terangkat."
            width={479}
            height={921}
            unoptimized
          />
          {showClip && (
            <video
              className={panelStyles.celebrationFilm}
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
      <div className={`${layers.goalNote} ${panelStyles.celebrationNote}`}>
        <GoalScores />
        <p>Gol Kojo menahan Oman di 2 poin. Indonesia, dengan 3 poin, lolos ke <strong>16 besar</strong>.</p>
      </div>
    </div>
  );
}

