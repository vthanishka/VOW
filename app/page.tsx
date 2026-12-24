import { HeroSection } from "@/components/landing/hero-section";
import { Journey } from "@/components/landing/journey";
import { LandingFooter } from "@/components/landing/landing-footer";
import { LandingNavigation } from "@/components/landing/landing-navigation";
import { RecentWork } from "@/components/landing/recent-work";
import { RibbonIntro } from "@/components/ribbon/ribbon-intro";
import "@/components/landing/landing.css";

export default function Home() {
  return (
    <>
      <noscript><style>{".intro{display:none}"}</style></noscript>
      <RibbonIntro>
        <div className="landing">
          <LandingNavigation />
          <main>
            <HeroSection />
            <Journey />
            <RecentWork />
          </main>
          <LandingFooter />
        </div>
      </RibbonIntro>
    </>
  );
}
