import Image from "next/image";
import Link from "next/link";
import { LandingSearch } from "@/components/landing/landing-search";
import ribbon from "@/public/brand/ribbon-loops.webp";
import bouquet from "@/public/photos/bouquet.jpg";
import ocean from "@/public/photos/ocean.jpg";
import paris from "@/public/photos/paris.jpg";

export function HeroSection() {
  return (
    <section className="hero">
      <div className="hero-copy">
        <h1 tabIndex={-1}>Your dreams deserve a space of <em>their own.</em></h1>
        <p>Collect the things that inspire you, build the worlds you imagine, and keep the memories of everything you become.</p>
        <LandingSearch />
        <div className="hero-actions">
          <Link href="/discover" className="solid-link">Start Exploring</Link>
          <Link href="/boards" className="text-link">Create Your Vision Board</Link>
        </div>
      </div>
      <div className="hero-collage">
        <div className="dots" aria-hidden />
        <Image className="print hero-bouquet" src={bouquet} alt="A bouquet of roses and wildflowers in peach, cream and plum" priority sizes="(max-width: 800px) 60vw, 28vw" />
        <Image className="print hero-paris" src={paris} alt="The Eiffel Tower beside the Seine at dusk" priority sizes="(max-width: 800px) 50vw, 24vw" />
        <Image className="hero-ribbon" src={ribbon} alt="" priority sizes="(max-width: 800px) 100vw, 56vw" />
        <Image className="print hero-ocean" src={ocean} alt="Quiet ocean waves under a pale sky" priority sizes="(max-width: 800px) 40vw, 18vw" />
      </div>
    </section>
  );
}
