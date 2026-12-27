import Link from "next/link";
import { BrandLogo } from "@/components/brand-logo";
import "./info.css";

/** Pages to read, open to everyone. */
export default function InfoLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <header className="app-header"><BrandLogo /></header>
      <main id="content" className="info-page">{children}</main>
      <footer className="info-foot"><Link href="/">Home</Link><Link href="/privacy">Privacy</Link><Link href="/terms">Terms</Link></footer>
    </>
  );
}
