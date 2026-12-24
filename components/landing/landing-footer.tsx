import Link from "next/link";
import { VowMark } from "@/components/brand-logo";
import { landingLinks } from "@/components/landing/landing-navigation";
import { ReplayIntro } from "@/components/landing/replay-intro";

export function LandingFooter() {
  return (
    <footer className="landing-footer">
      <VowMark />
      <p className="footer-tagline">A Space to Manifest</p>
      <nav aria-label="Footer">
        {landingLinks.map(([href, label]) => <Link key={href} href={href}>{label}</Link>)}
        <ReplayIntro />
      </nav>
      <p className="quiet">© 2026 VOW. Photos on this page from Unsplash and Wikimedia Commons.</p>
    </footer>
  );
}
