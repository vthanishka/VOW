import Image from "next/image";
import Link from "next/link";
import friends from "@/public/photos/starter/best-friends-in-sunglasses.webp";

/** Where the photo is torn, from top to bottom and between the two faces, in percent. */
const TEAR = [[50, 0], [48.6, 5], [50.2, 9], [48.8, 14], [49.4, 19], [46, 24], [46.6, 29], [43.6, 34], [44.4, 40], [42, 45], [42.8, 51], [39.6, 57], [40.4, 63], [37.8, 69], [39.4, 75], [37.6, 82], [39, 88], [37.4, 94], [38.6, 100]] as const;
const polygon = (points: (readonly [number, number])[]) => `polygon(${points.map(([x, y]) => `${x}% ${y}%`).join(", ")})`;
/** The torn paper shows as a thin white edge along each half of the picture. */
const HALVES = [
  { name: "you", caption: "wait,", side: 0, inner: 3.4, gap: -1.1 },
  { name: "your bestie", caption: "same dream?!", side: 100, inner: 96.6, gap: 1.1 },
] as const;

/** What Rooms are for: two people each bring their half, and it turns out to be one picture. */
export function Meet() {
  return (
    <section className="meet mat" aria-labelledby="meet-title">
      <div className="meet-picture" aria-hidden>
        {HALVES.map(({ name, caption, side, inner, gap }) => (
          <div key={name} className="half">
            <div className="half-paper">
              <div className="half-sheet" style={{ clipPath: polygon([[side, 0], ...TEAR, [side, 100]]) }}>
                <div className="half-photo" style={{ clipPath: polygon([[inner, 0], ...TEAR.map(([x, y]) => [x + gap + Math.sin(y) * 0.35, y] as const), [inner, 100]]) }}>
                  <Image src={friends} alt="" sizes="(max-width: 800px) 92vw, 46vw" />
                </div>
                <span className="half-caption">{caption}</span>
              </div>
            </div>
            <span className="half-name">{name}</span>
          </div>
        ))}
        <i className="meet-tape" /><i className="meet-tape" />
      </div>
      <div className="meet-copy">
        <h2 id="meet-title">Dreaming with your bestie?</h2>
        <p>Open a Room, each pick a few things to share, and see where your visions meet.</p>
        <Link href="/rooms" className="solid-link">Open a Room</Link>
      </div>
    </section>
  );
}
