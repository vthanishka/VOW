import Link from "next/link";
import { Bracelet } from "@/components/landing/bracelet";

/**
 * What Rooms are for: friends each bring their own things and find what they share.
 * The sheet rises over the page and holds still while the bracelet comes together, then the end of the page covers it.
 */
export function Meet() {
  return (
    <div className="meet-track">
      <section className="meet mat" aria-labelledby="meet-title">
        <h2 id="meet-title">Some dreams are better shared.</h2>
        <div className="meet-bracelet"><span className="bead-name">you</span><Bracelet /><span className="bead-name">your friends</span></div>
        <p>Open a Room, send your friends the link, and make one vision board together, live.</p>
        <Link href="/rooms" className="solid-link">Open a Room</Link>
      </section>
    </div>
  );
}
