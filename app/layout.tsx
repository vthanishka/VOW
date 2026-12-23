import type { Metadata } from "next";
import { Bodoni_Moda, Instrument_Sans } from "next/font/google";
import { INTRO_SEEN_SCRIPT } from "@/lib/ribbon/intro-seen";
import "./globals.css";

const serif = Bodoni_Moda({ subsets: ["latin"], style: ["normal", "italic"], variable: "--font-serif" });
const sans = Instrument_Sans({ subsets: ["latin"], variable: "--font-sans" });

export const metadata: Metadata = {
  title: { default: "VOW — A Space to Manifest", template: "%s · VOW" },
  description: "A creative space to discover inspiration, create vision boards, collect memories and connect visions.",
  applicationName: "VOW",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    // The script marks <html> before React starts, which React would otherwise report as a mismatch.
    <html lang="en" className={`${serif.variable} ${sans.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: INTRO_SEEN_SCRIPT }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
