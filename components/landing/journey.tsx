"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { ArrowRight, Bookmark, Search } from "lucide-react";
import { FolderBack } from "@/components/folder";
import bouquet from "@/public/photos/bouquet.jpg";
import lake from "@/public/photos/lake.jpg";
import paris from "@/public/photos/paris.jpg";
import rack from "@/public/photos/rack.jpg";

const STEPS = [
  { title: "Find it", text: "Search Discover for anything you’re into: a place, an outfit, a whole mood.", href: "/discover", link: "Go to Discover" },
  { title: "Save it", text: "Tap save and it’s yours. Sort your saves into folders if you like things tidy.", href: "/saved", link: "See your Saved" },
  { title: "Make a board", text: "Put your saves together on one page, add words and stickers, then download it.", href: "/boards", link: "Make a board" },
  { title: "Live it, then log it", text: "When it really happens, put it in your Yearbook. Dream first, receipts later.", href: "/yearbook", link: "Open your Yearbook" },
] as const;
const PHOTOS = [["paris", paris], ["rack", rack], ["lake", lake], ["bouquet", bouquet]] as const;

/**
 * How VOW works: the same four photos are found, saved, put on a board and kept in the Yearbook.
 * The section is taller than the screen and its contents stay put, so scrolling plays all four
 * steps before the page moves on. Each step has two halves ("beats").
 */
export function Journey() {
  const section = useRef<HTMLElement>(null);
  const pinned = useRef<HTMLDivElement>(null);
  const [at, setAt] = useState({ step: 0, beat: 0 });

  /** How far the section scrolls while its contents stay put. Nothing on very short screens, where they don't. */
  const travel = () => (getComputedStyle(pinned.current!).position === "sticky" ? section.current!.offsetHeight - pinned.current!.offsetHeight : 0);
  const startsAt = () => section.current!.getBoundingClientRect().top - (parseFloat(getComputedStyle(pinned.current!).top) || 0);

  useEffect(() => {
    let frame = 0;
    const measure = () => {
      frame = 0;
      const distance = travel();
      if (!distance) return;
      const now = Math.max(0, Math.min(STEPS.length, (-startsAt() / distance) * STEPS.length));
      section.current!.style.setProperty("--at", now.toFixed(3));
      const step = Math.min(STEPS.length - 1, Math.floor(now));
      const beat = now - step >= 0.4 ? 1 : 0;
      setAt((old) => (old.step === step && old.beat === beat ? old : { step, beat }));
    };
    const onScroll = () => { frame ||= requestAnimationFrame(measure); };
    measure();
    addEventListener("scroll", onScroll, { passive: true });
    addEventListener("resize", onScroll);
    return () => { cancelAnimationFrame(frame); removeEventListener("scroll", onScroll); removeEventListener("resize", onScroll); };
  }, []);

  function goTo(step: number) {
    const distance = travel();
    if (distance) scrollTo({ top: scrollY + startsAt() + (distance * (step + 0.6)) / STEPS.length, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
    else {
      section.current!.style.setProperty("--at", String(step + 1));
      setAt({ step, beat: 1 });
    }
  }

  return (
    <section ref={section} id="how" className="journey" data-step={at.step} data-beat={at.beat} aria-labelledby="journey-title">
      <div ref={pinned} className="journey-pinned">
        <h2 id="journey-title">I dreamed it. <em>Then I lived it.</em></h2>
        <div className="journey-stage" aria-hidden>
          {["blue", "blush", "wine"].map((color) => <span key={color} className={`stage-mat mat mat-${color}`} />)}
          <span className="prop prop-search"><Search size={18} /> <span className="typed">dream trip</span></span>
          <span className="prop prop-folder prop-folder-back"><FolderBack /></span>
          <span className="prop prop-paper"><b>the year<br />I say yes</b></span>
          <span className="prop prop-journal"><b>June</b><em>We actually went!</em></span>
          {PHOTOS.map(([name, photo]) => (
            <span key={name} className={`journey-photo photo-${name}`}>
              <Image src={photo} alt="" sizes="(max-width: 800px) 45vw, 22vw" />
              <span className="saved-badge"><Bookmark size={16} fill="currentColor" /></span>
            </span>
          ))}
          <span className="prop prop-folder prop-folder-front">Dream trip</span>
          <span className="extra-count">4 saved</span>
        </div>
        <ol className="journey-steps">
          {STEPS.map(({ title, text, href, link }, i) => (
            <li key={title} data-open={i === at.step || undefined} data-done={i < at.step || undefined} style={{ "--i": i } as CSSProperties}>
              <h3><button type="button" aria-expanded={i === at.step} aria-controls={`journey-${i}`} onClick={() => goTo(i)}>
                <span className="journey-number" aria-hidden>0{i + 1}</span><span className="journey-name">{title}</span>
              </button></h3>
              <div id={`journey-${i}`} hidden={i !== at.step}>
                <strong className="journey-name-small" aria-hidden>{title}</strong>
                <p>{text}</p>
                <Link href={href} className="text-link">{link} <ArrowRight size={17} aria-hidden /></Link>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
