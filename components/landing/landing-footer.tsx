import Link from "next/link";
import { Finale } from "@/components/landing/finale";
import { landingLinks } from "@/components/landing/landing-navigation";
import { ReplayIntro } from "@/components/landing/replay-intro";

export function LandingFooter() {
  return (
    <Finale>
      <div className="finale-top">
        <h2>So, what’s <em>your vow?</em></h2>
        <Link href="/boards" className="solid-link">Make my first board</Link>
      </div>
      <div className="finale-end">
        <p className="footer-tagline">A Space to Manifest</p>
        <nav aria-label="Footer">
          {landingLinks.map(([href, label]) => <Link key={href} href={href}>{label}</Link>)}
          <ReplayIntro />
        </nav>
        <p className="quiet">© 2026 VOW. Photos on this page from Unsplash and Wikimedia Commons.</p>
      </div>
    </Finale>
  );
}
