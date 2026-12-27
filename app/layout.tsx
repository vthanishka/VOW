import type { Metadata } from "next";
import { Bodoni_Moda, Caveat, Instrument_Sans, Nanum_Pen_Script, Schibsted_Grotesk } from "next/font/google";
import localFont from "next/font/local";
import { SITE } from "@/lib/site";
import { boardFonts } from "./fonts";
import "./globals.css";
import "./sections.css";

/** The site's own fonts: a tall, high-contrast serif, a plain newspaper sans, and handwriting for the journal and notes. */
const display = localFont({
  src: [{ path: "./font-files/libre-caslon-condensed-normal.woff2", style: "normal", weight: "400 700" }, { path: "./font-files/libre-caslon-condensed-italic.woff2", style: "italic", weight: "400 700" }],
  variable: "--font-display",
});
const body = Schibsted_Grotesk({ subsets: ["latin"], variable: "--font-body" });
const note = Nanum_Pen_Script({ subsets: ["latin"], weight: "400", variable: "--font-note", preload: false });
// Three board fonts that the site used before. Boards people made keep them, so they never change by themselves.
const serif = Bodoni_Moda({ subsets: ["latin"], style: ["normal", "italic"], variable: "--font-serif", preload: false });
const sans = Instrument_Sans({ subsets: ["latin"], variable: "--font-sans", preload: false });
const hand = Caveat({ subsets: ["latin"], variable: "--font-hand", preload: false });

export const metadata: Metadata = {
  metadataBase: new URL(SITE),
  title: { default: "VOW, a space to manifest", template: "%s · VOW" },
  description: "Find photos you love, make vision boards, dream together with friends live, and keep a yearbook of what really happened.",
  applicationName: "VOW",
  openGraph: { type: "website", siteName: "VOW", title: "VOW, a space to manifest", description: "Your dreams deserve a space of their own. Make vision boards alone or live with friends." },
  twitter: { card: "summary_large_image" },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${display.variable} ${body.variable} ${note.variable} ${serif.variable} ${sans.variable} ${hand.variable} ${boardFonts}`}>
      <body>{children}</body>
    </html>
  );
}
