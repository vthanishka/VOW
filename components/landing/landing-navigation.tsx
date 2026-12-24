import Link from "next/link";
import { LoginLink } from "@/components/account/login-link";
import { BrandLogo } from "@/components/brand-logo";

export const landingLinks = [
  ["/discover", "Discover"],
  ["/boards", "Create"],
  ["/collections", "Collections"],
  ["/yearbook", "Yearbook"],
  ["/rooms", "Rooms"],
] as const;

export function LandingNavigation() {
  return (
    <header className="landing-nav">
      <BrandLogo />
      <nav aria-label="Main">
        {landingLinks.map(([href, label]) => <Link key={href} href={href}>{label}</Link>)}
        <LoginLink className="login-button" />
      </nav>
    </header>
  );
}
