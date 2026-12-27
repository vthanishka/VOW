import type { CSSProperties, ReactNode } from "react";
import { MousePointer2 } from "lucide-react";

type Bit = { src: string; at: [left: number, top: number, width: number, turn: number]; when: number; cut?: boolean };
const photo = (id: string, at: Bit["at"], when: number): Bit => ({ src: `/photos/starter/${id}.webp`, at, when });
const sticker = (id: string, at: Bit["at"], when: number): Bit => ({ src: `/stickers/${id}.webp`, at, when, cut: true });

/** One board that three friends fill in front of you. Places are percentages of the board. */
const BITS: Bit[] = [
  photo("positano-in-blue", [5, 7, 27, -3], .5),
  photo("best-friends-in-sunglasses", [36, 5, 28, 2], 1.1),
  photo("arms-full-of-tulips", [68, 9, 26, -2], 1.7),
  photo("eiffel-tower-lit-at-dusk", [9, 52, 22, 3], 2.3),
  photo("sunset-through-the-plane-window", [66, 53, 28, 3], 2.9),
  sticker("disco", [35, 74, 13, 8], 3.4),
  sticker("cherries", [28, 36, 9, -8], 3.8),
  sticker("matcha", [53, 72, 12, 5], 4.2),
];
const FRIENDS = [["you", "#8e1230", 0], ["Mia", "#2d57a8", 1], ["Zoe", "#b0416a", 2]] as const;

/** What Rooms are for, for people who have none yet. */
export function Steps({ children }: { children: ReactNode }) {
  return (
    <section className="pane rooms-hello" aria-labelledby="rooms-hello-title">
      <div className="rooms-words">
        <h2 id="rooms-hello-title">Dream it <em>together.</em></h2>
        <p>Make a room, send your friends the link, and fill one vision board at the same time. Up to six of you.</p>
        <div className="steps-end">{children}</div>
      </div>
      <div className="demo-board" aria-hidden="true">
        {BITS.map(({ src, at: [left, top, width, turn], when, cut }) => (
          // eslint-disable-next-line @next/next/no-img-element
          <img key={src} src={src} alt="" data-cut={cut} style={{ left: `${left}%`, top: `${top}%`, width: `${width}%`, rotate: `${turn}deg`, "--when": `${when}s` } as CSSProperties} />
        ))}
        <b>our year</b>
        {FRIENDS.map(([name, color, n]) => <span key={name} className={`demo-hand hand-${n}`} style={{ color }}><MousePointer2 size={26} fill="currentColor" stroke="#fff" /><i style={{ background: color }}>{name}</i></span>)}
      </div>
    </section>
  );
}
