"use client";

import { useEffect, useRef } from "react";
import { TOP_FLAPS } from "@/components/lifafa/shapes";
import { useArt } from "@/lib/patterns/art";
import { THEME_LIST, type Theme } from "@/lib/themes";
import { useTheme } from "./ThemeProvider";

/** Passing over an envelope should not switch to it. */
const DWELL_MS = 90;

function Choice({ theme }: { theme: Theme }) {
  const { selected, select } = useTheme();
  const wall = useArt({ kind: "thumbnail", pattern: theme.wall });
  const dwell = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(dwell.current), []);

  const choose = (button: HTMLElement): void => {
    clearTimeout(dwell.current);
    const box = button.getBoundingClientRect();
    select(theme.id, { x: box.x + box.width / 2, y: box.y + box.height / 3 });
  };
  return (
    <button
      type="button"
      className="pick"
      data-pick={theme.id}
      aria-pressed={selected === theme.id}
      onPointerEnter={(event) => {
        if (event.pointerType !== "mouse") return;
        const button = event.currentTarget;
        clearTimeout(dwell.current);
        dwell.current = setTimeout(() => choose(button), DWELL_MS);
      }}
      onPointerLeave={() => clearTimeout(dwell.current)}
      onFocus={(event) => {
        // A tap also focuses the button; only the keyboard should switch on focus alone.
        if (event.currentTarget.matches(":focus-visible")) choose(event.currentTarget);
      }}
      onClick={(event) => choose(event.currentTarget)}
    >
      <svg className="pick-art" viewBox="0 0 600 405" aria-hidden>
        <rect width="600" height="405" fill={theme.colors.bar} />
        <svg width="600" height="405">
          {wall && <image href={wall} x="-190" y="-130" width="980" height="690" preserveAspectRatio="xMidYMid slice" />}
        </svg>
        <path d={TOP_FLAPS[theme.flap]} fill={theme.paper} stroke="#0004" strokeWidth="5" />
      </svg>
      {theme.name}
    </button>
  );
}

export function ThemePicker({ className = "" }: { className?: string }) {
  return (
    <div role="group" aria-label="Choose a theme" className={className}>
      {THEME_LIST.map((theme) => (
        <Choice key={theme.id} theme={theme} />
      ))}
    </div>
  );
}
