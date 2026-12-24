import { Intro } from "@/components/intro/intro";
import { DreamBoards } from "@/components/landing/dream-boards";
import { CutLine } from "@/components/landing/cut-line";
import { HeroSection } from "@/components/landing/hero-section";
import { Journey } from "@/components/landing/journey";
import { LandingFooter } from "@/components/landing/landing-footer";
import { LandingNavigation } from "@/components/landing/landing-navigation";
import { Meet } from "@/components/landing/meet";
import { RecentWork } from "@/components/landing/recent-work";
import "@/components/landing/landing.css";

export default function Home() {
  return (
    <>
      <noscript><style>{".intro{display:none}"}</style></noscript>
      <Intro>
        <div className="landing">
          <LandingNavigation />
          <main>
            <HeroSection />
            <CutLine />
            <Journey />
            <DreamBoards />
            <RecentWork />
            <Meet />
          </main>
          <LandingFooter />
        </div>
      </Intro>
    </>
  );
}
