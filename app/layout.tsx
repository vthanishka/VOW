import type { Metadata, Viewport } from "next";
import { Bodoni_Moda, Caveat, Instrument_Sans, Nanum_Pen_Script, Outfit } from "next/font/google";
import localFont from "next/font/local";
import { SITE } from "@/lib/site";
import { boardFonts } from "./fonts";
import "./globals.css";
import "./motion.css";
import "./sections.css";

/** The site's own fonts: a romantic script for headings, a soft plain font for reading, and handwriting for the journal and notes. */
const display = localFont({
  src: "./font-files/style-script.woff2", weight: "400", variable: "--font-display",
  // Scripts draw small for their size, so this one is enlarged everywhere at once.
  declarations: [{ prop: "size-adjust", value: "116%" }, { prop: "ascent-override", value: "84%" }, { prop: "descent-override", value: "30%" }, { prop: "line-gap-override", value: "0%" }],
});
const body = Outfit({ subsets: ["latin"], variable: "--font-body" });
const note = Nanum_Pen_Script({ subsets: ["latin"], weight: "400", variable: "--font-note", preload: false });
// Three board fonts that the site used before. Boards people made keep them, so they never change by themselves. The home page uses all three, and the first also draws the logo.
const serif = Bodoni_Moda({ subsets: ["latin"], style: ["normal", "italic"], variable: "--font-serif" });
const sans = Instrument_Sans({ subsets: ["latin"], variable: "--font-sans" });
const hand = Caveat({ subsets: ["latin"], variable: "--font-hand", preload: false });

export const metadata: Metadata = {
  metadataBase: new URL(SITE),
  title: { default: "VOW, a space to manifest", template: "%s · VOW" },
  description: "Find photos you love, make vision boards, dream together with friends live, and keep a yearbook of what really happened.",
  applicationName: "VOW",
  openGraph: { type: "website", siteName: "VOW", title: "VOW, a space to manifest", description: "Your dreams deserve a space of their own. Make vision boards alone or live with friends." },
  twitter: { card: "summary_large_image" },
};

export const viewport: Viewport = { themeColor: "#b4cdf6" };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${display.variable} ${body.variable} ${note.variable} ${serif.variable} ${sans.variable} ${hand.variable} ${boardFonts}`}>
      <body>{children}</body>
    </html>
  );
}
