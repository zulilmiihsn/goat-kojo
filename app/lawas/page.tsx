import type { Metadata } from "next";
import PosterArtwork from "../components/PosterArtwork";
import PosterDetails from "../(poster)/PosterDetails";
import styles from "../(poster)/poster.module.css";

export const metadata: Metadata = {
  title: "Joel Kojo — Poster Lawas",
};

export default function LegacyPoster() {
  return (
    <PosterDetails legacy>
      <main className={`poster ${styles.legacy}`}>
        <PosterArtwork />
      </main>
    </PosterDetails>
  );
}
