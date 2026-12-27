import {
  Bagel_Fat_One, Bebas_Neue, Instrument_Serif, Monoton, Pinyon_Script, Reenie_Beanie, Shrikhand, Special_Elite, Syne, UnifrakturCook,
} from "next/font/google";

/** The extra fonts for boards. lib/fonts.ts names them. Nothing is downloaded until a page draws words with one. */
const editorial = Instrument_Serif({ subsets: ["latin"], weight: "400", style: ["normal", "italic"], variable: "--font-editorial", preload: false });
const script = Pinyon_Script({ subsets: ["latin"], weight: "400", variable: "--font-script", preload: false });
const bubble = Bagel_Fat_One({ subsets: ["latin"], weight: "400", variable: "--font-bubble", preload: false });
const retro = Shrikhand({ subsets: ["latin"], weight: "400", variable: "--font-retro", preload: false });
const poster = Bebas_Neue({ subsets: ["latin"], weight: "400", variable: "--font-poster", preload: false });
const typewriter = Special_Elite({ subsets: ["latin"], weight: "400", variable: "--font-typewriter", preload: false });
const scribble = Reenie_Beanie({ subsets: ["latin"], weight: "400", variable: "--font-scribble", preload: false });
const wide = Syne({ subsets: ["latin"], weight: ["400", "800"], variable: "--font-wide", preload: false });
const gothic = UnifrakturCook({ subsets: ["latin"], weight: "700", variable: "--font-gothic", preload: false });
const neon = Monoton({ subsets: ["latin"], weight: "400", variable: "--font-neon", preload: false });

export const boardFonts = [editorial, script, bubble, retro, poster, typewriter, scribble, wide, gothic, neon].map((f) => f.variable).join(" ");
