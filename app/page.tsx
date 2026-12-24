import { CollectSection } from "@/components/landing/collect-section";
import { ConnectSection } from "@/components/landing/connect-section";
import { CreateSection } from "@/components/landing/create-section";
import { DiscoverPreview } from "@/components/landing/discover-preview";
import { HeroSection } from "@/components/landing/hero-section";
import { LandingFooter } from "@/components/landing/landing-footer";
import { LandingNavigation } from "@/components/landing/landing-navigation";
import { YearbookSection } from "@/components/landing/yearbook-section";
import { RecentWork } from "@/components/landing/recent-work";
import { RibbonIntro } from "@/components/ribbon/ribbon-intro";
import "@/components/landing/landing.css";

export default function Home() {
  return (
    <>
      <noscript><style>{".intro{display:none}.reveal{opacity:1!important;transform:none!important}"}</style></noscript>
      <RibbonIntro>
        <div className="landing">
          <LandingNavigation />
          <main>
            <HeroSection />
            <RecentWork />
            <DiscoverPreview />
            <CreateSection />
            <CollectSection />
            <YearbookSection />
            <ConnectSection />
          </main>
          <LandingFooter />
        </div>
      </RibbonIntro>
    </>
  );
}
