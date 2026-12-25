import Link from "next/link";
import { Bracelet } from "@/components/landing/bracelet";

/**
 * What Rooms are for: two people each bring their own things and find what they share.
 * The sheet rises over the page and holds still while the bracelet comes together, then the end of the page covers it.
 */
export function Meet() {
  return (
    <div className="meet-track">
      <section className="meet mat" aria-labelledby="meet-title">
        <h2 id="meet-title">Dreaming with your bestie?</h2>
        <div className="meet-bracelet"><span className="bead-name">you</span><Bracelet /><span className="bead-name">your bestie</span></div>
        <p>Open a Room, each pick a few things to share, and see where your visions meet.</p>
        <Link href="/rooms" className="solid-link">Open a Room</Link>
      </section>
    </div>
  );
}
