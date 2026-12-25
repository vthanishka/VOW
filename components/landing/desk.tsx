import Image, { type StaticImageData } from "next/image";
import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";
import { DreamJournal } from "@/components/landing/dream-journal";
import clip from "@/public/desk/clip.webp";
import coffee from "@/public/desk/coffee.webp";
import croissant from "@/public/desk/croissant.webp";
import donut from "@/public/desk/donut.webp";
import konica from "@/public/desk/konica.webp";
import laptop from "@/public/desk/laptop.webp";
import pencil from "@/public/desk/pencil.webp";
import scissors from "@/public/desk/scissors.webp";
import paris from "@/public/photos/starter/paris-at-dusk.webp";
import peonies from "@/public/photos/starter/peonies-in-a-jug.webp";

const depth = (px: number) => ({ "--depth": `${px}px` }) as CSSProperties;

function Photo({ src, sizes }: { src: StaticImageData; sizes: string }) {
  return <Image src={src} alt="" priority draggable={false} sizes={sizes} />;
}

/** Something on the desk that opens a part of VOW. landing.css says where each one lies. */
function Thing({ name, href, label, far, children }: { name: string; href: string; label: string; far: number; children: ReactNode }) {
  return (
    <Link href={href} draggable={false} className={`thing thing-${name}`} style={depth(far)}>
      <span className="thing-body">{children}</span>
      <span className="thing-label">{label}</span>
    </Link>
  );
}

/** The desk around the headline. Real things, photographed from above. */
export function Desk({ dream }: { dream: string }) {
  return (
    <>
      <nav className="desk" aria-label="Parts of VOW">
        <Thing name="laptop" href="/discover" label="Discover" far={10}><Photo src={laptop} sizes="45vw" /></Thing>
        <Thing name="coffee" href="/rooms" label="Rooms" far={18}>
          <Photo src={coffee} sizes="20vw" />
          <svg className="steam" viewBox="0 0 100 120" aria-hidden><path d="M38 100C20 80 56 62 38 40S44 10 36 0" /><path d="M62 104C46 84 78 66 60 46S66 16 60 4" /></svg>
        </Thing>
        <Thing name="scissors" href="/boards" label="Boards" far={26}><Photo src={scissors} sizes="14vw" /></Thing>
        <Thing name="prints" href="/saved" label="Saved" far={22}>
          <span className="print"><Photo src={peonies} sizes="12vw" /></span>
          <span className="print"><Photo src={paris} sizes="12vw" /></span>
          <span className="print-clip"><Photo src={clip} sizes="4vw" /></span>
        </Thing>
        <DreamJournal dream={dream} />
        <span className="thing thing-camera" style={depth(30)} aria-hidden><span className="thing-body"><Photo src={konica} sizes="20vw" /><i className="flash" /></span></span>
        <span className="thing thing-pencil" style={depth(24)} aria-hidden><span className="thing-body"><Photo src={pencil} sizes="24vw" /></span></span>
        <span className="thing thing-croissant" style={depth(14)} aria-hidden><span className="thing-body"><Photo src={croissant} sizes="9vw" /></span></span>
        <span className="thing thing-donut" style={depth(20)} aria-hidden><span className="thing-body"><Photo src={donut} sizes="10vw" /></span></span>
      </nav>
      <div className="desk-light" aria-hidden />
    </>
  );
}
