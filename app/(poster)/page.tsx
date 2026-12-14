import { readFileSync } from "node:fs";
import { join } from "node:path";
import Image from "next/image";
import portrait from "../../public/poster/portrait-2x.webp";
import goat from "../../public/poster/goat-2x.webp";
import celebration from "../../public/poster/celebration-2x.webp";
import action from "../../public/poster/left-action-full.webp";
import ball from "../../public/poster/ball-2x.webp";
import Crown from "./Crown";
import FireCursor from "./FireCursor";
import GoalSound from "./GoalSound";
import PosterDetails from "./PosterDetails";
import PosterHotspot from "./PosterHotspot";
import { PosterLabels, PosterTopBar } from "./PosterChrome";
import styles from "./poster.module.css";

function readLocalCelebration() {
  if (process.env.NODE_ENV !== "development") return null;

  try {
    const photo = readFileSync(join(process.cwd(), ".local", "kojo-right-afp.webp"), "base64");
    return `data:image/webp;base64,${photo}`;
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return null;
    throw error;
  }
}

export default function Home() {
  const localCelebration = readLocalCelebration();

  return (
    <main className={styles.preview}>
      <div className={styles.frame}>
        <PosterDetails>
          <FireCursor />
          <article className={styles.poster} aria-labelledby="poster-title">
            <div className={styles.stage}>
              <PosterTopBar />
              <div className={styles.stageFire} data-fire-zone="true" aria-hidden="true" />
            <PosterHotspot panel="leftPose" label="Lihat detail pose kiri" className={styles.action}>
              <Image src={action} alt="" sizes="(max-width: 32rem) 23vw, 116px" />
            </PosterHotspot>
            <div className={styles.hero}>
              <Image
                src={portrait}
                alt="Ilustrasi Joel Kojo dalam jersi merah Kirgizstan dan mahkota emas."
                className={styles.portrait}
                sizes="(max-width: 47.99rem) 88vw, 346px"
                quality={75}
                preload
                fetchPriority="high"
              />
              <Crown />
            </div>
            <PosterHotspot panel="goat" label="Kambing — Kenapa GOAT?" className={styles.goat}>
              <Image src={goat} alt="" sizes="(max-width: 32rem) 31vw, 154px" quality={75} />
            </PosterHotspot>
            <GoalSound>
              <Image src={ball} alt="" sizes="(max-width: 32rem) 27vw, 135px" quality={75} />
            </GoalSound>
            <PosterHotspot panel="rightPose" label="Lihat detail pose selebrasi" className={localCelebration ? styles.localCelebration : styles.celebration}>
              {localCelebration ? (
                <Image src={localCelebration} alt="Joel Kojo merayakan gol melawan Oman." width={501} height={951} unoptimized />
              ) : (
                <Image src={celebration} alt="" sizes="(max-width: 32rem) 35vw, 178px" quality={75} />
              )}
            </PosterHotspot>

            <div className={styles.headline}>
              <PosterLabels>
                <h1 id="poster-title">
                  <Image
                    src="/poster/joel-kojo-lettering.svg"
                    alt="Joel Kojo"
                    width={360}
                    height={240}
                  />
                </h1>
              </PosterLabels>
            </div>
            </div>
          </article>
        </PosterDetails>
      </div>
    </main>
  );
}
