/**
 * Every theme on the site, as data. To add one: add its id to THEME_IDS and one entry to THEMES.
 * If it needs a new display font, add that to lib/fonts.ts. Nothing else has to change.
 */

export const THEME_IDS = [
  "birthday",
  "valentine",
  "christmas",
  "halloween",
  "wedding",
  "party",
  "because",
  "lunar",
  "newyear",
  "seaside",
  "thanks",
  "baby",
  "graduation",
] as const;

export type ThemeId = (typeof THEME_IDS)[number];

export type Pattern =
  | { kind: "satin" }
  | { kind: "hearts"; bg: string; fg: string; scale: number; pitch: number }
  | { kind: "waves"; a: string; b: string; period: number }
  | { kind: "swirls"; a: string; b: string }
  | { kind: "checks"; a: string; b: string }
  | { kind: "lotus" }
  | { kind: "pinstripe"; a: string; b: string; period: number }
  | { kind: "scales"; base: string; ring: string; line: string; size: number }
  | { kind: "fans"; base: string; line: string; size: number }
  | { kind: "cabana"; a: string; b: string; period: number }
  | { kind: "gingham"; bg: string; fg: string; size: number }
  | { kind: "clouds"; sky: string; cloud: string; shade: string; size: number }
  | { kind: "houndstooth"; a: string; b: string; size: number };

export type WaxMark = "heart" | "moon" | "star" | "blossom";

export type Closure =
  | { kind: "bow"; ribbon: string; cord: string; sheen: string }
  | { kind: "wax"; wax: string; mark: WaxMark }
  | { kind: "sticker"; shape: "daisy" | "shell"; main: string; centre: string };

export type FlapShape = "diagonal" | "point" | "round" | "bat" | "scallop" | "square" | "stepped";

export type Confetti = "petal" | "heart" | "snow" | "bat" | "square" | "dot" | "star" | "bubble";

export type DisplayFont =
  | "pinyon"
  | "playfair"
  | "berkshire"
  | "grenze"
  | "italiana"
  | "bagel"
  | "shrikhand"
  | "yeseva"
  | "limelight"
  | "pacifico"
  | "gloock"
  | "sniglet"
  | "alfa";

export interface Theme {
  id: ThemeId;
  name: string;
  /** Short greeting on the letter. */
  greeting: string;
  headline: string;
  wall: Pattern;
  lining: Pattern;
  /** Pattern printed on the outside of the envelope body, if it is not plain paper. */
  outside?: Pattern;
  paper: string;
  flap: FlapShape;
  closure: Closure;
  font: {
    face: DisplayFont;
    weight: number;
    /** Greeting size, as a percentage of the envelope width. */
    letter: number;
    /** Headline size factor, because display fonts differ a lot in apparent size. */
    headline: number;
  };
  colors: {
    bar: string;
    ink: string;
    button: string;
    buttonInk: string;
    /** Greeting and amount, on the white letter. */
    letterInk: string;
  };
  confetti: { shape: Confetti; colors: string[] };
}

export const LETTER_PAPER = "#fffefa";

export const THEMES: Record<ThemeId, Theme> = {
  birthday: {
    id: "birthday",
    name: "Birthday",
    greeting: "Make a wish",
    headline: "A little birthday money",
    wall: { kind: "satin" },
    lining: { kind: "hearts", bg: "#f8e4e6", fg: "#d78a9b", scale: 1.1, pitch: 60 },
    paper: "#f8f5f0",
    flap: "diagonal",
    closure: { kind: "bow", ribbon: "#e9a3b3", cord: "#b4566d", sheen: "#fff1f4" },
    font: { face: "pinyon", weight: 400, letter: 13, headline: 1.5 },
    colors: { bar: "#fffdfb", ink: "#43202b", button: "#96364f", buttonInk: "#ffffff", letterInk: "#96364f" },
    confetti: { shape: "petal", colors: ["#dd8fa1", "#f3c3cd", "#c9708a"] },
  },
  valentine: {
    id: "valentine",
    name: "Valentine",
    greeting: "Be mine",
    headline: "For someone you like",
    wall: { kind: "hearts", bg: "#ece6db", fg: "#9b0a12", scale: 1.75, pitch: 96 },
    lining: { kind: "hearts", bg: "#a10d18", fg: "#f4b6c0", scale: 1.1, pitch: 60 },
    paper: "#f3b3bf",
    flap: "point",
    closure: { kind: "wax", wax: "#a50f1b", mark: "heart" },
    font: { face: "playfair", weight: 700, letter: 12, headline: 1 },
    colors: { bar: "#fbf4ea", ink: "#5b0a12", button: "#a10d18", buttonInk: "#ffffff", letterInk: "#a10d18" },
    confetti: { shape: "heart", colors: ["#c81a2b", "#f3a3b1", "#8d0b16"] },
  },
  christmas: {
    id: "christmas",
    name: "Christmas",
    greeting: "Merry & bright",
    headline: "Tuck some under the tree",
    wall: { kind: "waves", a: "#f4e8d0", b: "#4b8344", period: 104 },
    lining: { kind: "waves", a: "#fff6e6", b: "#c4192d", period: 60 },
    paper: "#b81428",
    flap: "round",
    closure: { kind: "bow", ribbon: "#f3e2bd", cord: "#b98a35", sheen: "#fffdf4" },
    font: { face: "berkshire", weight: 400, letter: 10.5, headline: 1 },
    colors: { bar: "#fdf5e6", ink: "#1f3f1e", button: "#b81428", buttonInk: "#ffffff", letterInk: "#b81428" },
    confetti: { shape: "snow", colors: ["#ffffff", "#fff6e2"] },
  },
  halloween: {
    id: "halloween",
    name: "Halloween",
    greeting: "Trick or treat",
    headline: "Treats for the whole coven",
    wall: { kind: "swirls", a: "#e8691b", b: "#2a1133" },
    lining: { kind: "checks", a: "#f28a2e", b: "#2a1133" },
    paper: "#5b2a78",
    flap: "bat",
    closure: { kind: "wax", wax: "#ee7a1c", mark: "moon" },
    font: { face: "grenze", weight: 600, letter: 13, headline: 1.35 },
    colors: { bar: "#23102b", ink: "#fbe3c2", button: "#ef7a1c", buttonInk: "#23102b", letterInk: "#5b2a78" },
    confetti: { shape: "bat", colors: ["#1b0a22", "#3a1a4c"] },
  },
  wedding: {
    id: "wedding",
    name: "Wedding",
    greeting: "To you both",
    headline: "With love, to the couple",
    wall: { kind: "lotus" },
    lining: { kind: "pinstripe", a: "#dba89a", b: "#c9706c", period: 40 },
    outside: { kind: "pinstripe", a: "#dba89a", b: "#c9706c", period: 40 },
    paper: "#dfe0c0",
    flap: "scallop",
    closure: { kind: "wax", wax: "#c99a3c", mark: "heart" },
    font: { face: "italiana", weight: 400, letter: 12.5, headline: 1.15 },
    colors: { bar: "#f3f1de", ink: "#20402a", button: "#24492f", buttonInk: "#ffffff", letterInk: "#24492f" },
    confetti: { shape: "petal", colors: ["#f3b1ac", "#fbdcd2", "#e98d92"] },
  },
  party: {
    id: "party",
    name: "Party",
    greeting: "Drinks on me",
    headline: "Get this party paid",
    wall: { kind: "checks", a: "#f5a3b4", b: "#a80c1e" },
    lining: { kind: "swirls", a: "#ffd45e", b: "#fdeb9b" },
    paper: "#ffd04a",
    flap: "square",
    closure: { kind: "sticker", shape: "daisy", main: "#ffffff", centre: "#a80c1e" },
    font: { face: "bagel", weight: 400, letter: 10.5, headline: 0.95 },
    colors: { bar: "#fff0f1", ink: "#8a0918", button: "#a80c1e", buttonInk: "#ffffff", letterInk: "#a80c1e" },
    confetti: { shape: "square", colors: ["#ffd04a", "#ffffff", "#a80c1e", "#f5a3b4"] },
  },
  because: {
    id: "because",
    name: "Just because",
    greeting: "You rule",
    headline: "No reason. Just money.",
    wall: { kind: "swirls", a: "#ffd35c", b: "#fdec9c" },
    lining: { kind: "waves", a: "#f6ead0", b: "#548a48", period: 60 },
    paper: "#fff8e8",
    flap: "point",
    closure: { kind: "sticker", shape: "daisy", main: "#f58a3c", centre: "#7a3208" },
    font: { face: "shrikhand", weight: 400, letter: 12.5, headline: 1 },
    colors: { bar: "#fffaea", ink: "#5c2a06", button: "#b9470b", buttonInk: "#ffffff", letterInk: "#b9470b" },
    confetti: { shape: "dot", colors: ["#f58a3c", "#548a48", "#ffffff"] },
  },
  lunar: {
    id: "lunar",
    name: "Lunar New Year",
    greeting: "Fortune finds you",
    headline: "Start the year lucky",
    wall: { kind: "scales", base: "#c5281c", ring: "#e2583a", line: "#f7c98b", size: 74 },
    lining: { kind: "scales", base: "#f3cf8e", ring: "#f9e3b8", line: "#c5281c", size: 42 },
    paper: "#f4c9b4",
    flap: "round",
    closure: { kind: "wax", wax: "#b51f1a", mark: "blossom" },
    font: { face: "yeseva", weight: 400, letter: 9.4, headline: 1 },
    colors: { bar: "#fff3e2", ink: "#6b120d", button: "#b51f1a", buttonInk: "#ffffff", letterInk: "#b51f1a" },
    confetti: { shape: "petal", colors: ["#f9c1b4", "#ffffff", "#ef8f7f"] },
  },
  newyear: {
    id: "newyear",
    name: "New Year's Eve",
    greeting: "Here's to midnight",
    headline: "First round of the new year",
    wall: { kind: "fans", base: "#10233a", line: "#d9b25f", size: 88 },
    lining: { kind: "fans", base: "#f3e6c4", line: "#a67a26", size: 50 },
    paper: "#1d4a4d",
    flap: "stepped",
    closure: { kind: "wax", wax: "#d2a544", mark: "star" },
    font: { face: "limelight", weight: 400, letter: 8.4, headline: 0.95 },
    colors: { bar: "#0d1c2e", ink: "#f4e4bb", button: "#dcb45c", buttonInk: "#0d1c2e", letterInk: "#1d4a4d" },
    confetti: { shape: "star", colors: ["#f0cf7d", "#fff3cf", "#d2a544"] },
  },
  seaside: {
    id: "seaside",
    name: "Seaside",
    greeting: "Wish you were here",
    headline: "Ice cream is on me",
    wall: { kind: "cabana", a: "#fbf4e2", b: "#2f86a6", period: 150 },
    lining: { kind: "scales", base: "#bfe3df", ring: "#dff2ec", line: "#2f86a6", size: 40 },
    paper: "#f58f73",
    flap: "scallop",
    closure: { kind: "sticker", shape: "shell", main: "#fde6d2", centre: "#e2725b" },
    font: { face: "pacifico", weight: 400, letter: 8.4, headline: 0.98 },
    colors: { bar: "#fffaf0", ink: "#123f52", button: "#1f6a86", buttonInk: "#ffffff", letterInk: "#1f6a86" },
    confetti: { shape: "bubble", colors: ["#ffffff", "#bfe3df", "#fde6d2"] },
  },
  thanks: {
    id: "thanks",
    name: "Thank you",
    greeting: "You're a gem",
    headline: "A proper thank you",
    wall: { kind: "gingham", bg: "#fbf3e0", fg: "#c8553d", size: 64 },
    lining: { kind: "gingham", bg: "#fdf8ea", fg: "#5f7f52", size: 34 },
    paper: "#cda274",
    flap: "point",
    closure: { kind: "bow", ribbon: "#8fae82", cord: "#48663c", sheen: "#f1f7ea" },
    font: { face: "gloock", weight: 400, letter: 11, headline: 1.02 },
    colors: { bar: "#fdf6e6", ink: "#4a2314", button: "#a33d28", buttonInk: "#ffffff", letterInk: "#a33d28" },
    confetti: { shape: "petal", colors: ["#5f7f52", "#a9c19b", "#c8553d"] },
  },
  baby: {
    id: "baby",
    name: "New baby",
    greeting: "Hello, little one",
    headline: "For the tiny new arrival",
    wall: { kind: "clouds", sky: "#a9d2e6", cloud: "#fffdf6", shade: "#dcebf1", size: 250 },
    lining: { kind: "cabana", a: "#fff6dc", b: "#f7d98d", period: 46 },
    paper: "#fbf0dc",
    flap: "round",
    closure: { kind: "bow", ribbon: "#f5cf74", cord: "#b98722", sheen: "#fffbe8" },
    font: { face: "sniglet", weight: 800, letter: 9, headline: 0.95 },
    colors: { bar: "#fffcf3", ink: "#23455a", button: "#2f6886", buttonInk: "#ffffff", letterInk: "#2f6886" },
    confetti: { shape: "star", colors: ["#f5cf74", "#ffffff", "#a9d2e6"] },
  },
  graduation: {
    id: "graduation",
    name: "Graduation",
    greeting: "You did it",
    headline: "Top marks. Here's a tip.",
    wall: { kind: "houndstooth", a: "#f2e9d6", b: "#23395b", size: 92 },
    lining: { kind: "pinstripe", a: "#f3e4bd", b: "#d9a93f", period: 36 },
    paper: "#7c1f35",
    flap: "square",
    closure: { kind: "wax", wax: "#d3a33a", mark: "star" },
    font: { face: "alfa", weight: 400, letter: 11, headline: 0.88 },
    colors: { bar: "#fbf6ea", ink: "#1c2f4d", button: "#7c1f35", buttonInk: "#ffffff", letterInk: "#7c1f35" },
    confetti: { shape: "square", colors: ["#d3a33a", "#23395b", "#ffffff"] },
  },
};

export const THEME_LIST: readonly Theme[] = THEME_IDS.map((id) => THEMES[id]);

export const DEFAULT_THEME: ThemeId = "birthday";
