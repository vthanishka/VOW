import type { Metadata } from "next";
import { Bodoni_Moda, Caveat, Instrument_Sans } from "next/font/google";
import { boardFonts } from "./fonts";
import "./globals.css";
import "./sections.css";

const serif = Bodoni_Moda({ subsets: ["latin"], style: ["normal", "italic"], variable: "--font-serif" });
const sans = Instrument_Sans({ subsets: ["latin"], variable: "--font-sans" });
// Handwriting for the Yearbook and boards. Loaded only where it's used.
const hand = Caveat({ subsets: ["latin"], variable: "--font-hand", preload: false });

export const metadata: Metadata = {
  title: { default: "VOW — A Space to Manifest", template: "%s · VOW" },
  description: "A creative space to discover inspiration, create vision boards, collect memories and connect visions.",
  applicationName: "VOW",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${serif.variable} ${sans.variable} ${hand.variable} ${boardFonts}`}>
      <body>{children}</body>
    </html>
  );
}
