"use client";

import Image from "next/image";
import { useContext, type ReactNode } from "react";
import { PosterPanelContext, PosterPrefsContext } from "./posterPrefs";
import styles from "./poster.module.css";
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

