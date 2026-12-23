import Image from "next/image";
import Link from "next/link";
import { Reveal } from "@/components/landing/reveal";
import bouquet from "@/public/photos/bouquet.jpg";
import lake from "@/public/photos/lake.jpg";
import paris from "@/public/photos/paris.jpg";
import rack from "@/public/photos/rack.jpg";

const ideas = [
  { q: "linen", label: "Linen, always", photo: rack, alt: "White and patterned clothes hanging on a rail" },
  { q: "mountain", label: "A cabin by the water", photo: lake, alt: "A wooden boathouse on a green mountain lake" },
  { q: "flowers", label: "Flowers for no reason", photo: bouquet, alt: "Roses and wildflowers" },
  { q: "paris", label: "Paris, eventually", photo: paris, alt: "The Eiffel Tower at dusk" },
];

export function DiscoverPreview() {
  return (
    <section className="discover-preview" aria-labelledby="discover-title">
      <Reveal className="section-intro">
        <h2 id="discover-title">Start with whatever caught your eye</h2>
        <p>Search a place, a colour, a feeling. Keep looking until something feels like yours.</p>
        <Link href="/discover" className="text-link">Browse Discover</Link>
      </Reveal>
      <ul className="ideas">
        {ideas.map((idea, i) => (
          <li key={idea.q}>
            <Reveal delay={i * 0.1}>
              <Link href={`/discover?q=${idea.q}`}>
                <span className="idea-photo"><Image src={idea.photo} alt={idea.alt} sizes="(max-width: 800px) 70vw, 24vw" /></span>
                <span className="idea-label">{idea.label}</span>
              </Link>
            </Reveal>
          </li>
        ))}
      </ul>
    </section>
  );
}
