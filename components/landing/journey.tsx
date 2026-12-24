"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ArrowRight, Bookmark, Search } from "lucide-react";
import { useInView } from "motion/react";
import bouquet from "@/public/photos/bouquet.jpg";
import lake from "@/public/photos/lake.jpg";
import paris from "@/public/photos/paris.jpg";
import rack from "@/public/photos/rack.jpg";

const STEPS = [
  { title: "Find it", text: "Search Discover for anything you’re into: a place, an outfit, a whole mood.", href: "/discover", link: "Go to Discover" },
  { title: "Save it", text: "Tap save and it’s yours. Sort your saves into collections if you like things tidy.", href: "/saved", link: "See your Saved" },
  { title: "Make a board", text: "Put your saves together on one page, add words and stickers, then download it.", href: "/boards", link: "Make a board" },
  { title: "Live it, then log it", text: "When it really happens, put it in your Yearbook. Dream first, receipts later.", href: "/yearbook", link: "Open your Yearbook" },
] as const;
const PHOTOS = [["paris", paris], ["rack", rack], ["lake", lake], ["bouquet", bouquet]] as const;
const PACE = 2600;

/** How VOW works: the same four photos are found, saved, put on a board and kept in the Yearbook. */
export function Journey() {
  const section = useRef<HTMLElement>(null);
  const inView = useInView(section, { amount: 0.5, once: true });
  const [step, setStep] = useState(0);
  // It plays through once by itself, until someone picks a step.
  const [playing, setPlaying] = useState(true);

  useEffect(() => {
    if (!inView || !playing || step === STEPS.length - 1 || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = setTimeout(() => setStep(step + 1), PACE);
    return () => clearTimeout(timer);
  }, [inView, playing, step]);

  return (
    <section ref={section} id="how" className="journey" aria-labelledby="journey-title">
      <h2 id="journey-title">From “ooh, cute” to “I actually did that”</h2>
      <div className="journey-stage" data-step={step} aria-hidden>
        <span className="prop prop-search"><Search size={18} /> dream trip</span>
        <span className="prop prop-folder-back" />
        <span className="prop prop-paper"><b>the year<br />I say yes</b></span>
        <span className="prop prop-journal"><b>June</b><em>We actually went!</em></span>
        {PHOTOS.map(([name, photo]) => (
          <span key={name} className={`journey-photo photo-${name}`}><Image src={photo} alt="" sizes="(max-width: 800px) 45vw, 22vw" /></span>
        ))}
        <span className="prop prop-folder-front"><Bookmark size={26} fill="currentColor" /> Saved</span>
      </div>
      <ol className="journey-steps" onFocus={() => setPlaying(false)}>
        {STEPS.map(({ title, text, href, link }, i) => (
          <li key={title} data-open={i === step || undefined}>
            <h3><button type="button" aria-expanded={i === step} aria-controls={`journey-${i}`} onClick={() => { setPlaying(false); setStep(i); }}>
              <span className="journey-number" aria-hidden>{i + 1}</span>{title}
            </button></h3>
            <div id={`journey-${i}`} hidden={i !== step}>
              <p>{text}</p>
              <Link href={href} className="text-link">{link} <ArrowRight size={17} aria-hidden /></Link>
            </div>
          </li>
        ))}
      </ol>
      <p className="journey-rooms">Dreaming with your bestie? <Link href="/rooms">Open a Room</Link> and see where your visions meet.</p>
    </section>
  );
}
