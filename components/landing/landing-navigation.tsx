"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import { LoginLink } from "@/components/account/login-link";
import { BrandLogo } from "@/components/brand-logo";
import { landingLinks } from "@/components/landing/landing-links";

/** Floats over the page. It steps aside while someone scrolls down and comes back as soon as they scroll up. */
export function LandingNavigation() {
  const bar = useRef<HTMLElement>(null);

  useEffect(() => {
    let last = scrollY;
    const onScroll = () => {
      const moved = scrollY - last;
      if (Math.abs(moved) < 6) return;
      last = scrollY;
      bar.current!.toggleAttribute("data-away", moved > 0 && scrollY > innerHeight * 0.8);
    };
    addEventListener("scroll", onScroll, { passive: true });
    return () => removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header ref={bar} className="landing-nav">
      <BrandLogo />
      <nav aria-label="Main">
        {landingLinks.map(([href, label]) => <Link key={href} href={href}>{label}</Link>)}
        <LoginLink className="login-button" />
      </nav>
    </header>
  );
}
