import Image from "next/image";
import GoalSound from "../(poster)/GoalSound";
import PosterHotspot from "../(poster)/PosterHotspot";
import { PosterTopBar } from "../(poster)/PosterChrome";
import CrownSendLove from "./CrownSendLove";
import ball from "../../public/ball.webp";
import goat from "../../public/goat.webp";
import main from "../../public/main.webp";
import celebration from "../../public/main-left.webp";
import action from "../../public/main-right.webp";
import name from "../../public/main-text.webp";
import star from "../../public/star.webp";
import styles from "./legacy.module.css";

export default function LegacyPosterArtwork() {
  return (
    <div className={styles.art}>
      <PosterTopBar />
      <header className={styles.heading}>
        <p>Tribute fans Indonesia</p>
        <h1>
          <span className="sr-only">Joel Kojo — </span>
          <PosterHotspot panel="fans" label="The GOAT — Video gol penyelamat Indonesia" className={styles.textHotspot}>
            The GOAT
          </PosterHotspot>
        </h1>
      </header>

      <div className={styles.fire} data-fire-zone="true" aria-hidden="true" />

      <Image src={main} alt="" className={styles.player} sizes="(max-width: 27rem) 76vw, 295px" preload fetchPriority="high" />
      <PosterHotspot panel="leftPose" label="Biodata Joel Kojo" className={styles.action}>
        <Image src={action} alt="" sizes="46vw" />
      </PosterHotspot>
      <PosterHotspot panel="rightPose" label="Selebrasi gol Joel Kojo" className={styles.celebration}>
        <Image src={celebration} alt="" sizes="31vw" />
      </PosterHotspot>
      <PosterHotspot panel="goat" label="Kambing — Kenapa GOAT?" className={`${styles.goat} ${styles.float}`}>
        <Image src={goat} alt="" sizes="39vw" />
      </PosterHotspot>
      <PosterHotspot panel="goatStory" label="Kenapa GOAT?" className={`${styles.star} ${styles.float}`}>
        <Image src={star} alt="" sizes="28vw" />
      </PosterHotspot>
      <GoalSound className={`${styles.ball} ${styles.float}`}>
        <Image src={ball} alt="" sizes="34vw" />
      </GoalSound>
      <CrownSendLove className={styles.crown} />

      <div className={styles.signature}>
        <Image src={name} alt="" sizes="(max-width: 27rem) 49vw, 212px" />
        <p>
          <PosterHotspot panel="forward" label="Penyerang" className={styles.textHotspot}>Penyerang</PosterHotspot>
          {" · "}
          <PosterHotspot panel="country" label="Tim nasional Kirgizstan" className={styles.textHotspot}>Kirgizstan</PosterHotspot>
        </p>
      </div>
    </div>
  );
}
