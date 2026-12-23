import Link from "next/link";
import { Reveal } from "@/components/landing/reveal";

export function YearbookSection() {
  return (
    <section className="yearbook" aria-labelledby="yearbook-title">
      <span className="yearbook-year" aria-hidden>20<br />26</span>
      <Reveal>
        <h2 id="yearbook-title">Then keep what really happened</h2>
        <p>A board holds what you imagine. Yearbook will hold what you lived: the trips, the milestones, the small good days, month by month.</p>
        <p className="quiet">Yearbook isn’t built yet.</p>
        <Link href="/yearbook" className="text-link">See the plan for Yearbook</Link>
      </Reveal>
    </section>
  );
}
