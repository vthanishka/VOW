import Link from "next/link";
import { BrandLogo } from "@/components/brand-logo";

export default function NotFound() {
  return (
    <>
      <header className="app-header"><BrandLogo /></header>
      <main className="lost-page">
        <h1>Page not found</h1>
        <p>It ghosted us. There’s nothing at this address.</p>
        <Link href="/" className="button primary">Go home</Link>
      </main>
    </>
  );
}
