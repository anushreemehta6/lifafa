import {
  Alfa_Slab_One,
  Bagel_Fat_One,
  Berkshire_Swash,
  Figtree,
  Gloock,
  Grenze_Gotisch,
  IBM_Plex_Mono,
  Italiana,
  Limelight,
  Pacifico,
  Pinyon_Script,
  Playfair_Display,
  Shrikhand,
  Sniglet,
  Yeseva_One,
} from "next/font/google";
import type { DisplayFont } from "./themes";

const figtree = Figtree({ subsets: ["latin"], variable: "--font-figtree" });
const plexMono = IBM_Plex_Mono({ subsets: ["latin"], weight: "400", variable: "--font-plex", preload: false });

// Only the first theme's font is preloaded. The others load after the page is ready.
const pinyon = Pinyon_Script({ subsets: ["latin"], weight: "400", variable: "--font-pinyon" });
const playfair = Playfair_Display({ subsets: ["latin"], weight: "700", variable: "--font-playfair", preload: false });
const berkshire = Berkshire_Swash({ subsets: ["latin"], weight: "400", variable: "--font-berkshire", preload: false });
const grenze = Grenze_Gotisch({ subsets: ["latin"], weight: "600", variable: "--font-grenze", preload: false });
const italiana = Italiana({ subsets: ["latin"], weight: "400", variable: "--font-italiana", preload: false });
const bagel = Bagel_Fat_One({ subsets: ["latin"], weight: "400", variable: "--font-bagel", preload: false });
const shrikhand = Shrikhand({ subsets: ["latin"], weight: "400", variable: "--font-shrikhand", preload: false });
const yeseva = Yeseva_One({ subsets: ["latin"], weight: "400", variable: "--font-yeseva", preload: false });
const limelight = Limelight({ subsets: ["latin"], weight: "400", variable: "--font-limelight", preload: false });
const pacifico = Pacifico({ subsets: ["latin"], weight: "400", variable: "--font-pacifico", preload: false });
const gloock = Gloock({ subsets: ["latin"], weight: "400", variable: "--font-gloock", preload: false });
const sniglet = Sniglet({ subsets: ["latin"], weight: "800", variable: "--font-sniglet", preload: false });
const alfa = Alfa_Slab_One({ subsets: ["latin"], weight: "400", variable: "--font-alfa", preload: false });

const displayFonts: Record<DisplayFont, { variable: string }> = {
  pinyon,
  playfair,
  berkshire,
  grenze,
  italiana,
  bagel,
  shrikhand,
  yeseva,
  limelight,
  pacifico,
  gloock,
  sniglet,
  alfa,
};

/** Class names that define every font variable. Goes on <html>. */
export const fontVariables = [figtree, plexMono, ...Object.values(displayFonts)]
  .map((font) => font.variable)
  .join(" ");
