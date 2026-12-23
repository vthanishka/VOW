import Link from "next/link";
import { Reveal } from "@/components/landing/reveal";

export function YearbookSection() {
  return (
    <section className="yearbook" aria-labelledby="yearbook-title">
      <span className="yearbook-year" aria-hidden>20<br />26</span>
      <Reveal>
        <h2 id="yearbook-title">Then keep what really happened</h2>
        <p>A board holds what you imagine. Yearbook holds what you lived: the trips, the milestones, the small good days, month by month.</p>
        <Link href="/yearbook" className="text-link">Open your Yearbook</Link>
      </Reveal>
    </section>
  );
}
