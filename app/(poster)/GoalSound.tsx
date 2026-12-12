"use client";

import { useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { PosterPrefsContext } from "./PosterDetails";
import styles from "./poster.module.css";

export default function GoalSound({ children, className = styles.ball }: { children: ReactNode; className?: string }) {
  const { prefs } = useContext(PosterPrefsContext);
  const audio = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const clip = audio.current;
    if (!clip) return;
    clip.muted = !prefs.sound;
    if (!prefs.sound && !clip.paused) clip.pause();
  }, [prefs.sound]);

  async function toggle() {
    const clip = audio.current;
    if (!clip || !prefs.sound) return;

    if (!clip.paused) {
      clip.pause();
      return;
    }

    setFailed(false);
    try {
      if (clip.error) clip.load();
      clip.currentTime = 0;
      await clip.play();
    } catch (error) {
      if (!(error instanceof DOMException && error.name === "AbortError")) setFailed(true);
    }
  }

  return (
    <>
      <button type="button" className={`${className} ${styles.artHotspot} ${styles.infoTrigger}`} aria-label="Suara gol Joel Kojo" aria-pressed={playing} onClick={toggle}>
        {children}
        <span className={styles.goalSoundStatus} role="status">
          {failed && "Suara gol gagal diputar. Klik bola untuk coba lagi."}
        </span>
      </button>
      <audio ref={audio} src="/poster/joel-goal-call.mp3" preload="auto"
        onPlaying={() => setPlaying(true)} onPause={() => setPlaying(false)} onEnded={() => setPlaying(false)}
        onError={() => { setFailed(true); setPlaying(false); }} />
    </>
  );
}
