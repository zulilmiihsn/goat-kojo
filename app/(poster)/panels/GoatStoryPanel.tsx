"use client";

import layers from "../poster-layers.module.css";
import scoreStyles from "./GoalScores.module.css";
import { GoalScores } from "./GoalScores";

export function GoatStoryPanel() {
  return (
    <>
      <div className={`${layers.layerArt} ${scoreStyles.goatScoreboard}`}>
        <GoalScores />
      </div>
      <p>Gol Kojo menahan Oman di 2 poin. Indonesia, dengan 3 poin, lolos ke <strong>16 besar Piala Asia untuk pertama kalinya</strong>. Di poster ini, julukan <strong>GOAT</strong> jadi ucapan terima kasih dari fans Indonesia.</p>
    </>
  );
}
