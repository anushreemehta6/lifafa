import type { ThemeId } from "@/lib/themes";

export const LIFAFA_STATES = [
  "flat", // unfolded paper sheet
  "folding", // four flaps fold in
  "open", // flap up, empty
  "filled", // note is inside
  "sealed", // flap down, tied with a bow, wax seal or sticker
  "opening", // closure comes off, flap lifts, letter rises
  "claimed", // note fully out, amount shown
  "torn", // everything claimed
  "scrapped", // expired or cancelled, crumpled
] as const;

export type LifafaState = (typeof LIFAFA_STATES)[number];

export interface LifafaProps {
  theme: ThemeId;
  state: LifafaState;
  amount?: string;
  message?: string;
  from?: string;
  size?: "sm" | "md" | "hero";
  onStateComplete?: (state: LifafaState) => void;
}
