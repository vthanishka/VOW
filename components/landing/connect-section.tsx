import Image from "next/image";
import Link from "next/link";
import { Reveal } from "@/components/landing/reveal";
import ribbon from "@/public/brand/ribbon-loops.webp";
import lake from "@/public/photos/lake.jpg";
import rack from "@/public/photos/rack.jpg";

export function ConnectSection() {
  return (
    <section className="connect" aria-labelledby="connect-title">
      <Reveal className="connect-pair">
        <Image className="print connect-one" src={rack} alt="Clothes on a rail in a pale room" sizes="(max-width: 800px) 42vw, 20vw" />
        <Image className="print connect-two" src={lake} alt="A boathouse on a mountain lake" sizes="(max-width: 800px) 42vw, 20vw" />
        <Image className="connect-ribbon" src={ribbon} alt="" sizes="(max-width: 800px) 100vw, 50vw" />
      </Reveal>
      <Reveal delay={0.15}>
        <h2 id="connect-title">Find where your visions meet</h2>
        <p>In a VOW Room, you and a friend will each choose what to show. Nothing is revealed until you’ve both said yes.</p>
        <p className="quiet">Rooms aren’t built yet.</p>
        <Link href="/rooms" className="text-link">See the plan for Rooms</Link>
      </Reveal>
    </section>
  );
}
