"use client";

import { useContext, type ReactNode } from "react";
import { PosterPanelContext } from "./posterPrefs";
import type { Panel } from "./posterPrefs";
import styles from "./poster.module.css";
export default function PosterHotspot({ panel, label, className, children }: {
  panel: Panel;
  label: string;
  className: string;
  children: ReactNode;
}) {
  const open = useContext(PosterPanelContext);
  return (
    <button type="button" className={`${className} ${styles.artHotspot} ${styles.infoTrigger}`} aria-label={label} aria-haspopup="dialog" onClick={(event) => {
      const image = event.currentTarget.querySelector("img");
      if (!image?.src) {
        open(panel);
        return;
      }
      const currentSrc = image.currentSrc || image.src;
      const selected = new URL(currentSrc);
      const src = selected.pathname === "/_next/image" ? selected.searchParams.get("url") ?? currentSrc : currentSrc;
      open(panel, { src, width: image.naturalWidth || image.width, height: image.naturalHeight || image.height });
    }}>
      {children}
    </button>
  );
}

