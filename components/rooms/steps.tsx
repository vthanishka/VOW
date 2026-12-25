import type { ReactNode } from "react";

const photo = (id: string) => (
  // eslint-disable-next-line @next/next/no-img-element
  <img src={`/photos/starter/${id}.webp`} alt="" loading="lazy" />
);

/** Explains Rooms as three paper scenes, for people who have no rooms yet. They move when pointed at. */
export function Steps({ children }: { children: ReactNode }) {
  return (
    <section className="pane room-steps" aria-labelledby="steps-title">
      <h2 id="steps-title" className="visually-hidden">How a room works</h2>
      <ol>
        <li>
          <div className="scene scene-invite" aria-hidden="true">
            <i className="envelope-back" />
            <span className="letter">dream with me?</span>
            <svg viewBox="0 0 150 92"><path d="M0 12 Q0 4 7 9 L69 50 Q75 54 81 50 L143 9 Q150 4 150 12 V80 Q150 92 138 92 H12 Q0 92 0 80Z" /><path className="fold" d="M4 89 L58 45 M146 89 L92 45" /></svg>
            <i className="seal" />
          </div>
          <div><strong>Invite one person</strong><p>Send a link. It works once, for a week.</p></div>
        </li>
        <li>
          <div className="scene scene-choose" aria-hidden="true">
            {photo("paris-rooftops")}{photo("pink-sofa")}{photo("journal-and-a-croissant")}
            <span>this one!</span>
          </div>
          <div><strong>Pick your pieces</strong><p>Each choose what to share. It stays secret for now.</p></div>
        </li>
        <li>
          <div className="scene scene-sheet" aria-hidden="true">
            {photo("journal-and-a-croissant")}{photo("lagoon-in-crete")}
            <span>our someday</span>
          </div>
          <div><strong>Bring them together</strong><p>Both sides appear at once. Then make something new together.</p></div>
        </li>
      </ol>
      <div className="steps-end">{children}</div>
    </section>
  );
}
