import Image from "next/image";
import GoalSound from "../(poster)/GoalSound";
import { PosterHotspot, PosterTopBar } from "../(poster)/PosterDetails";
import ball from "../../public/ball.webp";
import crown from "../../public/crown.webp";
import goat from "../../public/goat.webp";
import main from "../../public/main.webp";
import celebration from "../../public/main-left.webp";
import action from "../../public/main-right.webp";
import name from "../../public/main-text.webp";
import star from "../../public/star.webp";

export default function PosterArtwork() {
  return (
    <div className="poster-art">
      <PosterTopBar />
      <header className="poster-heading">
        <p>Tribute fans Indonesia</p>
        <h1>
          <span className="sr-only">Joel Kojo — </span>
          <PosterHotspot panel="fans" label="The GOAT — Video gol penyelamat Indonesia" className="poster-text-hotspot">The GOAT</PosterHotspot>
        </h1>
      </header>

      <div className="poster-fire" aria-hidden="true" />

      <Image src={main} alt="" className="poster-player" sizes="(max-width: 27rem) 68vw, 295px" priority />
      <PosterHotspot panel="leftPose" label="Biodata Joel Kojo" className="poster-action">
        <Image src={action} alt="" sizes="46vw" />
      </PosterHotspot>
      <PosterHotspot panel="rightPose" label="Selebrasi gol Joel Kojo" className="poster-celebration">
        <Image src={celebration} alt="" sizes="31vw" />
      </PosterHotspot>
      <PosterHotspot panel="goat" label="Kambing — Kenapa GOAT?" className="poster-goat float">
        <Image src={goat} alt="" sizes="39vw" />
      </PosterHotspot>
      <PosterHotspot panel="goatStory" label="Kenapa GOAT?" className="poster-star float">
        <Image src={star} alt="" sizes="28vw" />
      </PosterHotspot>
      <GoalSound className="poster-ball float">
        <Image src={ball} alt="" sizes="34vw" />
      </GoalSound>
      <PosterHotspot panel="crown" label="Lihat detail mahkota" className="poster-crown">
        <Image src={crown} alt="" sizes="27vw" />
      </PosterHotspot>

      <div className="poster-signature">
        <Image src={name} alt="" sizes="(max-width: 27rem) 49vw, 212px" />
        <p>
          <PosterHotspot panel="forward" label="Penyerang" className="poster-text-hotspot">Penyerang</PosterHotspot>
          {" · "}
          <PosterHotspot panel="country" label="Tim nasional Kirgizstan" className="poster-text-hotspot">Kirgizstan</PosterHotspot>
        </p>
      </div>
    </div>
  );
}
