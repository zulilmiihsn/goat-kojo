"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import layers from "./poster-layers.module.css";
import { panels, type Panel, type Preview } from "./posterPrefs";

const FansPanel = dynamic(() => import("./panels/FansPanel").then((m) => m.FansPanel), { ssr: false });
const ForwardPanel = dynamic(() => import("./panels/ForwardPanel").then((m) => m.ForwardPanel), { ssr: false });
const CountryPanel = dynamic(() => import("./panels/CountryPanel").then((m) => m.CountryPanel), { ssr: false });
const GoatPanel = dynamic(() => import("./panels/GoatPanel").then((m) => m.GoatPanel), { ssr: false });
const CrownPanel = dynamic(() => import("./panels/CrownPanel").then((m) => m.CrownPanel), { ssr: false });
const BioPanel = dynamic(() => import("./panels/BioPanel").then((m) => m.BioPanel), { ssr: false });
const CelebrationPanel = dynamic(() => import("./panels/CelebrationPanel").then((m) => m.CelebrationPanel), { ssr: false });
const SettingsPanel = dynamic(() => import("./panels/SettingsPanel").then((m) => m.SettingsPanel), { ssr: false });
const GoatStoryPanel = dynamic(() => import("./panels/GoatStoryPanel").then((m) => m.GoatStoryPanel), { ssr: false });

export type DialogRequest = {
  id: number;
  panel: Panel;
  preview?: Preview;
};

export default function PosterDialog({
  request,
  legacy,
  soundOn,
  motionEnabled,
  onOpenChange,
}: {
  request: DialogRequest;
  legacy: boolean;
  soundOn: boolean;
  motionEnabled: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const goalVideo = useRef<HTMLVideoElement>(null);
  const [closing, setClosing] = useState(false);
  const [open, setOpen] = useState(true);
  const { panel, preview } = request;

  useEffect(() => {
    const node = dialog.current;
    if (!node) return;
    if (!node.open) node.showModal();
    const frame = requestAnimationFrame(() => {
      setClosing(false);
      setOpen(true);
      onOpenChange(true);
    });
    return () => cancelAnimationFrame(frame);
  }, [request.id, onOpenChange]);

  useEffect(() => {
    if (goalVideo.current) goalVideo.current.muted = !soundOn;
  }, [soundOn, panel]);

  useEffect(() => {
    const node = dialog.current;
    if (!closing || !node) return;

    let current = true;
    void Promise.allSettled(node.getAnimations().map((animation) => animation.finished)).then(() => {
      if (current && node.open) node.close();
    });
    return () => {
      current = false;
    };
  }, [closing]);

  function close() {
    goalVideo.current?.pause();
    if (!motionEnabled) {
      dialog.current?.close();
    } else {
      setClosing(true);
    }
  }

  return (
    <dialog
      ref={dialog}
      className={layers.infoDialog}
      data-legacy={legacy || undefined}
      data-panel={panel}
      data-closing={closing || undefined}
      data-reduced-motion={!motionEnabled || undefined}
      aria-labelledby="poster-panel-title"
      onClick={(event) => {
        if (event.target !== event.currentTarget) return;
        const { left, right, top, bottom } = event.currentTarget.getBoundingClientRect();
        if (event.clientX < left || event.clientX > right || event.clientY < top || event.clientY > bottom) close();
      }}
      onCancel={(event) => {
        event.preventDefault();
        close();
      }}
      onClose={(event) => {
        if (event.currentTarget.open) return;
        setOpen(false);
        onOpenChange(false);
        const video = goalVideo.current;
        video?.pause();
        if (video?.currentTime) video.currentTime = 0;
        setClosing(false);
      }}
    >
      <header className={layers.dialogHeading}>
        <div>
          <p>{panels[panel].tag}</p>
          <h2 id="poster-panel-title">{panels[panel].title}</h2>
        </div>
        <button type="button" className={layers.closeDialog} aria-label="Balik ke poster" onClick={close}>
          <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <path d="m9 5-5 5 5 5M4 10h10a5 5 0 0 1 0 10h-3" />
          </svg>
        </button>
      </header>
      <div className={layers.dialogBody}>
        {(open || closing) && panel === "fans" && <FansPanel videoRef={goalVideo} soundOn={soundOn} />}
        {(open || closing) && panel === "forward" && <ForwardPanel />}
        {(open || closing) && panel === "country" && <CountryPanel />}
        {(open || closing) && panel === "goat" && <GoatPanel preview={preview} />}
        {(open || closing) && panel === "leftPose" && <BioPanel preview={preview} />}
        {(open || closing) && panel === "rightPose" && <CelebrationPanel closing={closing} />}
        {(open || closing) && panel === "crown" && <CrownPanel />}
        {(open || closing) && panel === "goatStory" && <GoatStoryPanel />}
        {(open || closing) && panel === "settings" && <SettingsPanel legacy={legacy} />}
      </div>
    </dialog>
  );
}
