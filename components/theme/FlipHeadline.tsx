"use client";

import type { CSSProperties } from "react";
import { THEMES } from "@/lib/themes";
import { useTheme } from "./ThemeProvider";

/** The theme's headline. Each letter flips over, which hides the change of font. */
export function FlipHeadline({ className = "" }: { className?: string }) {
  const { shown, phase } = useTheme();
  const text = THEMES[shown].headline;
  let index = 0;
  return (
    <h1 key={shown} className={`display headline ${className}`} data-phase={phase}>
      <span className="sr-only">{text}</span>
      <span aria-hidden>
        {text.split(" ").map((word, w) => (
          <span key={w}>
            {w > 0 && " "}
            <span className="inline-block whitespace-nowrap">
              {[...word].map((letter, l) => (
                <span key={l} className="headline-letter" style={{ "--i": index++ } as CSSProperties}>
                  {letter}
                </span>
              ))}
            </span>
          </span>
        ))}
      </span>
    </h1>
  );
}
