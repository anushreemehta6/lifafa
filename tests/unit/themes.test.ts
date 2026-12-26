import { describe, expect, it } from "vitest";
import { LETTER_PAPER, THEME_LIST } from "@/lib/themes";

function luminance(hex: string): number {
  const channel = (at: number): number => {
    const value = Number.parseInt(hex.slice(at, at + 2), 16) / 255;
    return value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * channel(1) + 0.7152 * channel(3) + 0.0722 * channel(5);
}

function contrast(a: string, b: string): number {
  const [light = 0, dark = 0] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (light + 0.05) / (dark + 0.05);
}

describe.each(THEME_LIST.map((theme) => [theme.id, theme] as const))("%s theme", (_id, theme) => {
  it("has readable text everywhere (PRD 3.1, at least 4.5:1)", () => {
    const { bar, ink, button, buttonInk, letterInk } = theme.colors;
    expect(contrast(ink, bar)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(buttonInk, button)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(letterInk, LETTER_PAPER)).toBeGreaterThanOrEqual(4.5);
  });
});
