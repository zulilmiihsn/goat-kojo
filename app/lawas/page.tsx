import type { Metadata } from "next";
import FireCursor from "../(poster)/FireCursor";
import PosterDetails from "../(poster)/PosterDetails";
import LegacyPosterArtwork from "./LegacyPosterArtwork";
import styles from "./legacy.module.css";

export const metadata: Metadata = {
  title: "Joel Kojo — Poster Lawas",
};

export default function LegacyPoster() {
  return (
    <PosterDetails legacy>
      <FireCursor />
      <main className={styles.poster}>
        <LegacyPosterArtwork />
      </main>
    </PosterDetails>
  );
}
