"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { FIRST_IDEAS, THEMES } from "@/lib/images/ideas";
import { CATEGORIES } from "@/lib/images/search";

/** One of the starter photos for each category. */
const COVERS: Record<string, string> = {
  fashion: "floral-maxi-dress-on-the-road", beauty: "crown-of-flowers", wellness: "yoga-by-the-sea", love: "holding-hands-in-the-field",
  study: "the-old-library", lifestyle: "journal-and-a-croissant", travel: "italian-coast-from-above", interiors: "bright-living-room",
  art: "statue-in-the-sky", photography: "vintage-camera-and-flowers", movies: "theatre-sign-blue-sky", music: "hands-up-at-the-concert",
  technology: "pink-desk", food: "a-tall-stack-of-pancakes", nature: "kayak-under-the-mountain", architecture: "pale-spiral-stairs",
};

const searchFor = (text: string) => `/discover?q=${encodeURIComponent(text)}`;

export function IdeaLinks({ ideas, label }: { ideas: string[]; label: string }) {
  return (
    <nav aria-label={label} className="idea-links">
      {ideas.map((idea) => <Link key={idea} href={searchFor(idea)}>{idea}</Link>)}
    </nav>
  );
}

/** What Discover shows before anyone has searched. */
export function DiscoverStart() {
  const [chosen, setChosen] = useState(THEMES[0].name);
  const theme = THEMES.find((t) => t.name === chosen)!;
  return (
    <>
      <IdeaLinks ideas={FIRST_IDEAS} label="Searches to start with" />

      <section className="discover-block">
        <h2>Explore categories</h2>
        <ul className="category-tiles">
          {CATEGORIES.filter((c) => c.id).map((c) => (
            <li key={c.id}>
              <Link href={`/discover?category=${c.id}`}>
                <Image src={`/photos/starter/${COVERS[c.id]}.webp`} alt="" width={320} height={240} sizes="160px" />
                {c.label}
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section className="discover-block">
        <h2>Ideas for your main character era</h2>
        <div className="theme-buttons" role="group" aria-label="Themes">
          {THEMES.map((t) => <button key={t.name} type="button" aria-pressed={t.name === chosen} onClick={() => setChosen(t.name)}>{t.name}</button>)}
        </div>
        <IdeaLinks ideas={theme.ideas.map((i) => i.label)} label={`${chosen} ideas`} />
      </section>

      <h2>Just vibing? Have a look around</h2>
    </>
  );
}
