import Link from "next/link";
import { Finale } from "@/components/landing/finale";
import { landingLinks } from "@/components/landing/landing-links";
import { ReplayIntro } from "@/components/landing/replay-intro";

export function LandingFooter() {
  return (
    <Finale>
      <div className="finale-end">
        <p className="footer-tagline">A Space to Manifest</p>
        <nav aria-label="Footer">
          {landingLinks.map(([href, label]) => <Link key={href} href={href}>{label}</Link>)}
          <ReplayIntro />
        </nav>
        <p className="quiet">© 2026 VOW. Photos on this page from Unsplash and Wikimedia Commons. <Link href="/privacy">Privacy</Link> · <Link href="/terms">Terms</Link></p>
      </div>
    </Finale>
  );
}
