import Image from "next/image";
import Link from "next/link";
import { landingLinks } from "@/components/landing/landing-navigation";
import { ReplayIntro } from "@/components/landing/replay-intro";
import wordmark from "@/public/brand/vow-ribbon.webp";

export function LandingFooter() {
  return (
    <footer className="landing-footer">
      <Image src={wordmark} alt="VOW" sizes="(max-width: 800px) 90vw, 640px" />
      <p className="footer-tagline">A Space to Manifest</p>
      <nav aria-label="Footer">
        {landingLinks.map(([href, label]) => <Link key={href} href={href}>{label}</Link>)}
        <Link href="/rooms">Rooms</Link>
        <ReplayIntro />
      </nav>
      <p className="quiet">© 2026 VOW. Photos on this page from Unsplash.</p>
    </footer>
  );
}
