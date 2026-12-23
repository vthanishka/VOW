import Link from "next/link";
import { Reveal } from "@/components/landing/reveal";

const places = [
  ["/basket", "Basket", "For right now. Drop things in while you browse and sort them out later."],
  ["/saved", "Saved", "For good. The images you always want to find again."],
  ["/collections", "Collections", "For a theme. Paris, a first apartment, the colour green."],
] as const;

export function CollectSection() {
  return (
    <section className="collect" aria-labelledby="collect-title">
      <Reveal><h2 id="collect-title">Three places to keep things</h2></Reveal>
      <ul>
        {places.map(([href, name, text], i) => (
          <li key={href}>
            <Reveal delay={i * 0.08}>
              <Link href={href}><span className="collect-name">{name}</span><span>{text}</span></Link>
            </Reveal>
          </li>
        ))}
      </ul>
    </section>
  );
}
