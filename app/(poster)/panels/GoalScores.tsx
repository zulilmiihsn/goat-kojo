"use client";

import panelStyles from "./GoalScores.module.css";
export function GoalScores() {
  return (
    <ol className={panelStyles.celebrationScores} aria-label="Perubahan skor Kirgizstan melawan Oman">
      <li><span className={panelStyles.scoreMinute}>79′</span><span className={panelStyles.scoreTeam}>Kirgizstan</span><strong>0–1</strong><span className={panelStyles.scoreTeam}>Oman</span></li>
      <li><span className={panelStyles.scoreMinute}>80′</span><span className={panelStyles.scoreTeam}>Kirgizstan</span><strong>1–1</strong><span className={panelStyles.scoreTeam}>Oman</span></li>
    </ol>
  );
}
