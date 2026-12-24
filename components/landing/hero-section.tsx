"use client";

import Image, { type StaticImageData } from "next/image";
import Link from "next/link";
import { useRef, useState, type CSSProperties, type PointerEvent } from "react";
import { RotateCcw } from "lucide-react";
import { LandingSearch } from "@/components/landing/landing-search";
import { Movable } from "@/components/landing/movable";
import { PixelArt } from "@/components/landing/pixel-art";
import ribbon from "@/public/brand/ribbon-wave.webp";
import beads from "@/public/hero/beads.webp";
import camera from "@/public/hero/camera.webp";
import cherries from "@/public/hero/cherries.webp";
import dish from "@/public/hero/dish.webp";
import envelope from "@/public/hero/envelope.webp";
import pinkFlower from "@/public/hero/flower-pink.webp";
import whiteFlower from "@/public/hero/flower-white.webp";
import journal from "@/public/hero/journal.webp";
import note from "@/public/hero/note.webp";
import ticket from "@/public/hero/ticket.webp";

type Thing = { name: string; image: StaticImageData; tilt?: number; /** How far it drifts with the mouse. */ depth: number; link?: readonly [href: string, label: string] };

/** Things on the table. Five open a part of VOW and the rest are there to play with. landing.css says where each one sits. */
const THINGS: Thing[] = [
  { name: "beads", image: beads, depth: 10 },
  { name: "white-flower", image: whiteFlower, depth: 6 },
  { name: "ticket", image: ticket, depth: 12 },
  { name: "camera", image: camera, depth: 20, link: ["/discover", "Discover"] },
  { name: "dish", image: dish, depth: 14, link: ["/saved", "Saved"] },
  { name: "pink-flower", image: pinkFlower, depth: 7 },
  { name: "envelope", image: envelope, depth: 16, link: ["/rooms", "Rooms"] },
  { name: "cherries", image: cherries, depth: 24 },
  { name: "note", image: note, depth: 13, link: ["/boards", "Boards"] },
  { name: "journal", image: journal, depth: 19, link: ["/yearbook", "Yearbook"] },
];

export function HeroSection() {
  const hero = useRef<HTMLElement>(null);
  const [moved, setMoved] = useState(false);
  // Changing this puts every piece back where it started.
  const [round, setRound] = useState(0);
  const onMove = () => setMoved(true);

  function drift(event: PointerEvent) {
    if (event.pointerType !== "mouse" || event.buttons) return;
    hero.current!.style.setProperty("--mx", String(event.clientX / innerWidth - 0.5));
    hero.current!.style.setProperty("--my", String(event.clientY / innerHeight - 0.5));
  }

  return (
    <section ref={hero} className="hero" onPointerMove={drift}>
      <div className="hero-things" key={`things-${round}`}>
        <Image className="hero-ribbon" src={ribbon} alt="" priority sizes="(max-width: 800px) 120vw, 70vw" />
        {THINGS.map(({ name, image, tilt, depth, link }) => {
          const picture = <Image src={image} alt="" priority draggable={false} sizes="(max-width: 800px) 45vw, 24vw" />;
          return (
            <div key={name} className={`thing thing-${name}`} style={{ "--depth": `${depth}px` } as CSSProperties}>
              <Movable tilt={tilt} onMove={onMove}>
                {link ? <Link href={link[0]} draggable={false}>{picture}<span className="thing-label">{link[1]}</span></Link> : picture}
              </Movable>
            </div>
          );
        })}
      </div>
      <div className="hero-copy">
        <h1 tabIndex={-1} key={`words-${round}`}>
          <Movable className="strip strip-butter" tilt={-3} onMove={onMove}>Your dreams<PixelArt picture="cursor" /></Movable>{" "}
          <Movable className="strip strip-white" tilt={1.2} onMove={onMove}>deserve a space</Movable>{" "}
          <span className="line-break" />
          <Movable className="strip strip-pink" tilt={-6} onMove={onMove}>of<PixelArt picture="star" /></Movable>{" "}
          <Movable className="strip strip-cherry" tilt={-1.5} onMove={onMove}><em>their own.</em><PixelArt picture="heart" /></Movable>
        </h1>
        <p>Collect the things that inspire you, build the worlds you imagine, and keep the memories of everything you become.</p>
        <LandingSearch />
        <div className="hero-actions">
          <Link href="/discover" className="solid-link">Start Exploring</Link>
          <Link href="/boards" className="text-link">Create Your Vision Board</Link>
        </div>
        <div className="hero-hint">
          {moved
            ? <button type="button" onClick={() => { setRound(round + 1); setMoved(false); }}><RotateCcw size={15} aria-hidden /> Put it all back</button>
            : <span>Psst, everything here moves. Go on, drag it.</span>}
        </div>
      </div>
    </section>
  );
}
