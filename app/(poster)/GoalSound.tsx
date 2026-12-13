"use client";

import { useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { PosterPrefsContext } from "./PosterDetails";
import styles from "./poster.module.css";

export default function GoalSound({ children, className = styles.ball }: { children: ReactNode; className?: string }) {
  const { prefs } = useContext(PosterPrefsContext);
  const audio = useRef<HTMLAudioElement>(null);
  const hintTimer = useRef<number | undefined>(undefined);
  const [playing, setPlaying] = useState(false);
  const [failed, setFailed] = useState(false);
  const [mutedHint, setMutedHint] = useState(false);

  useEffect(() => () => window.clearTimeout(hintTimer.current), []);

  useEffect(() => {
    const clip = audio.current;
    if (!clip) return;
    clip.muted = !prefs.sound;
    if (!prefs.sound && !clip.paused) clip.pause();
  }, [prefs.sound]);

  async function toggle() {
    const clip = audio.current;
    if (!clip) return;

    if (!prefs.sound) {
      window.clearTimeout(hintTimer.current);
      setMutedHint(true);
      hintTimer.current = window.setTimeout(() => setMutedHint(false), 2600);
      return;
    }

    if (!clip.paused) {
      clip.pause();
      setPlaying(false);
      return;
    }

    setFailed(false);
    setMutedHint(false);
    setPlaying(true);
    try {
      if (clip.error) clip.load();
      clip.currentTime = 0;
      await clip.play();
    } catch (error) {
      setPlaying(false);
      if (!(error instanceof DOMException && error.name === "AbortError")) setFailed(true);
    }
  }

  return (
    <>
      <button type="button" className={`${className} ${styles.artHotspot} ${styles.infoTrigger}`} aria-label="Suara gol Joel Kojo" aria-pressed={playing} data-playing={playing || undefined} onClick={toggle}>
        {children}
        <span className={styles.soundHalo} aria-hidden="true" />
        <span className={styles.soundBadge} aria-hidden="true">
          <svg viewBox="0 0 24 24">
            <path d="M4 9v6h4l5 4V5L8 9H4Z" fill="currentColor" />
            <path d="M16 9c1.2 1.8 1.2 4.2 0 6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            <path d="M18.5 6.5c2.4 3.4 2.4 7.6 0 11" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          </svg>
        </span>
        <span className={styles.goalSoundStatus} role="status">
          {failed
            ? "Suara gol gagal diputar. Klik bola untuk coba lagi."
            : mutedHint && "Suara sedang mati — nyalakan di Pengaturan."}
        </span>
      </button>
      <audio ref={audio} src="/poster/joel-goal-call.mp3" preload="none"
        onPlaying={() => setPlaying(true)} onPause={() => setPlaying(false)} onEnded={() => setPlaying(false)}
        onError={() => { setFailed(true); setPlaying(false); }} />
    </>
  );
}
