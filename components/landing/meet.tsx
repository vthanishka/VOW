import Image from "next/image";
import Link from "next/link";
import lake from "@/public/photos/lake.jpg";
import paris from "@/public/photos/paris.jpg";

/** What Rooms are for: two people's dreams, and where they overlap. */
export function Meet() {
  return (
    <section className="meet mat" aria-labelledby="meet-title">
      <div className="meet-picture" aria-hidden>
        <Image src={paris} alt="" sizes="260px" />
        <Image src={lake} alt="" sizes="260px" />
      </div>
      <div className="meet-copy">
        <h2 id="meet-title">Dreaming with your bestie?</h2>
        <p>Open a Room, each pick a few things to share, and see where your visions meet.</p>
        <Link href="/rooms" className="solid-link">Open a Room</Link>
      </div>
    </section>
  );
}
