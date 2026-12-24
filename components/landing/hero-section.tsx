"use client";

import Image, { type StaticImageData } from "next/image";
import Link from "next/link";
import { useRef, useState, type CSSProperties, type PointerEvent } from "react";
import { RotateCcw } from "lucide-react";
import { LandingSearch } from "@/components/landing/landing-search";
import { Movable } from "@/components/landing/movable";
import { PixelArt } from "@/components/landing/pixel-art";
import ribbon from "@/public/brand/ribbon-wave.webp";
import camera from "@/public/hero/camera.webp";
import dish from "@/public/hero/dish.webp";
import envelope from "@/public/hero/envelope.webp";
import journal from "@/public/hero/journal.webp";
import note from "@/public/hero/note.webp";

/** The five parts of VOW as things to tap. landing.css says where each one sits; depth is how far it drifts with the mouse. */
const THINGS: { name: string; image: StaticImageData; depth: number; href: string; label: string }[] = [
  { name: "camera", image: camera, depth: 16, href: "/discover", label: "Discover" },
  { name: "dish", image: dish, depth: 10, href: "/saved", label: "Saved" },
  { name: "note", image: note, depth: 10, href: "/boards", label: "Boards" },
  { name: "envelope", image: envelope, depth: 14, href: "/rooms", label: "Rooms" },
  { name: "journal", image: journal, depth: 16, href: "/yearbook", label: "Yearbook" },
];

export function HeroSection() {
  const hero = useRef<HTMLElement>(null);
  const [touched, setTouched] = useState(false);
  // Changing this puts every word back how it was.
  const [round, setRound] = useState(0);
  const onTouched = () => setTouched(true);

  function drift(event: PointerEvent) {
    if (event.pointerType !== "mouse" || event.buttons) return;
    hero.current!.style.setProperty("--mx", String(event.clientX / innerWidth - 0.5));
    hero.current!.style.setProperty("--my", String(event.clientY / innerHeight - 0.5));
  }

  return (
    <section ref={hero} className="hero" onPointerMove={drift}>
      <Image className="hero-ribbon" src={ribbon} alt="" priority sizes="(max-width: 800px) 120vw, 70vw" />
      <div className="hero-copy">
        <h1 tabIndex={-1} key={round}>
          <Movable paper="butter" tilt={-3} onTouched={onTouched}>Your dreams<PixelArt picture="cursor" /></Movable>{" "}
          <Movable paper="white" tilt={1.2} onTouched={onTouched}>deserve a space</Movable>{" "}
          <span className="line-break" />
          <Movable paper="pink" tilt={-6} onTouched={onTouched}>of<PixelArt picture="star" /></Movable>{" "}
          <Movable paper="cherry" tilt={-1.5} onTouched={onTouched}><em>their own.</em><PixelArt picture="heart" /></Movable>
        </h1>
        <p>Collect the things that inspire you, build the worlds you imagine, and keep the memories of everything you become.</p>
        <LandingSearch />
        <div className="hero-actions">
          <Link href="/discover" className="solid-link">Start Exploring</Link>
          <a href="#how" className="text-link">How it works</a>
        </div>
        <div className="hero-hint">
          {touched
            ? <button type="button" onClick={() => { setRound(round + 1); setTouched(false); }}><RotateCcw size={15} aria-hidden /> Put it all back</button>
            : <span>Psst, drag the words. Tap one to switch its colour.</span>}
        </div>
      </div>
      <nav className="hero-things" aria-label="Parts of VOW">
        {THINGS.map(({ name, image, depth, href, label }) => (
          <Link key={name} href={href} draggable={false} className={`thing thing-${name}`} style={{ "--depth": `${depth}px` } as CSSProperties}>
            <Image src={image} alt="" priority draggable={false} sizes="(max-width: 800px) 40vw, 18vw" />
            <span className="thing-label">{label}</span>
          </Link>
        ))}
      </nav>
    </section>
  );
}
