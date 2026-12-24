import Link from "next/link";
import { Reveal } from "@/components/landing/reveal";

const places = [
  ["/saved", "Saved", "Anything that caught your eye. One press, and it’s here when you want it again."],
  ["/collections", "Collections", "Folders for a theme. Paris, a first apartment, the colour green."],
  ["/boards", "Boards", "Where it all comes together. Move things around until it looks like your life."],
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
