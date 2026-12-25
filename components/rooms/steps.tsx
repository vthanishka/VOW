import type { CSSProperties, ReactNode } from "react";

/** One column for each person. Yours is face up; your friends' turn over, the way they do in a room. */
const WALL: [string, string[]][] = [
  ["yours", ["polka-dots-and-sunshine", "positano-in-blue", "arms-full-of-tulips"]],
  ["Mia’s", ["pink-sofa", "eiffel-tower-lit-at-dusk", "best-friends-in-sunglasses"]],
  ["Zoe’s", ["sunset-through-the-plane-window", "blue-dome-in-santorini", "walking-into-a-pastel-sunset"]],
];

/** What Rooms are for, for people who have none yet: a wall of dreams that shows itself once everyone's in. */
export function Steps({ children }: { children: ReactNode }) {
  return (
    <section className="pane rooms-wall" aria-labelledby="rooms-wall-title">
      <div className="rooms-words">
        <h2 id="rooms-wall-title">Dream it <em>together.</em></h2>
        <p>You and up to five friends. Everyone picks a few pieces from their boards, and they stay secret until you’ve said yes to each other.</p>
        <div className="steps-end">{children}</div>
      </div>
      <div className="dream-wall" aria-hidden="true">
        {WALL.map(([whose, photos], person) => (
          <div key={whose} className="wall-column">
            {photos.map((id, i) => (
              <div key={id} className="wall-card" data-secret={person > 0 || undefined} style={{ "--turn": `${0.7 + i * 0.22 + person * 0.35}s` } as CSSProperties}>
                <div>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={`/photos/starter/${id}.webp`} alt="" />
                  {person > 0 && <span className="card-back">shh…</span>}
                </div>
                {i === 1 && <b>{whose}</b>}
              </div>
            ))}
          </div>
        ))}
      </div>
    </section>
  );
}
