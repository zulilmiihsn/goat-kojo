"use client";

import Image from "next/image";
import { useContext, useState } from "react";
import { PosterPanelContext } from "./posterPrefs";
import styles from "./poster.module.css";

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
