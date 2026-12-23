import Image from "next/image";
import Link from "next/link";
import { Reveal } from "@/components/landing/reveal";
import lake from "@/public/photos/lake.jpg";
import ocean from "@/public/photos/ocean.jpg";
import rack from "@/public/photos/rack.jpg";

export function CreateSection() {
  return (
    <section className="create" aria-labelledby="create-title">
      <Reveal className="create-board">
        <div className="paper">
          <p>the year<br />I say yes</p>
          <Image className="print paper-lake" src={lake} alt="A wooden boathouse on a mountain lake" sizes="(max-width: 800px) 50vw, 24vw" />
          <Image className="print paper-rack" src={rack} alt="White and patterned clothes on a rail" sizes="(max-width: 800px) 36vw, 16vw" />
          <Image className="print paper-ocean" src={ocean} alt="Ocean waves" sizes="(max-width: 800px) 30vw, 13vw" />
        </div>
      </Reveal>
      <Reveal className="create-copy" delay={0.15}>
        <h2 id="create-title">Put it all on one page</h2>
        <p>Choose a size, bring in the images you’ve gathered, and see the life you’re picturing side by side.</p>
        <p className="quiet">You can make boards and add images today. Dragging, resizing and layering arrive with the board editor, which comes next.</p>
        <Link href="/boards" className="solid-link light">Create a board</Link>
      </Reveal>
    </section>
  );
}
