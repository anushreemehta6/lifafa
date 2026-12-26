"use client";

import { useEffect, useRef, useState } from "react";
import { seededRandom } from "@/lib/patterns/canvas";
import type { Confetti as Shape, Theme } from "@/lib/themes";
import { useMotionSettings } from "./motion-settings";

const SHAPES: Record<Shape, string> = {
  petal: "M2 4C10 0 20 6 20 14C12 18 4 14 2 4Z",
  heart: "M11 20C6 15 0 12 0 6C0 0 8 -1 11 5C14 -1 22 0 22 6C22 12 16 15 11 20Z",
  snow: "M11 0L12.500 7L18.800 3.200L15 9.500L22 11L15 12.500L18.800 18.800L12.500 15L11 22L9.500 15L3.200 18.800L7 12.500L0 11L7 9.500L3.200 3.200L9.500 7Z",
  bat: "M0 6Q4 4 7 9Q8 5 9 5L11 7L13 5Q14 5 15 9Q18 4 22 6Q19 9 18 14Q13 12 11 17Q9 12 4 14Q3 9 0 6Z",
  square: "M4 5L17 3L18 17L5 18Z",
  dot: "M11 4A7 7 0 1 1 10.990 4Z",
  star: "M11 1L13.900 7.700L21 8.400L15.600 13.100L17.200 20.200L11 16.400L4.800 20.200L6.400 13.100L1 8.400L8.100 7.700Z",
  bubble: "M11 3A8 8 0 1 1 10.990 3ZM11 5.500A5.500 5.500 0 1 0 11.010 5.500Z",
};

const COUNT = 30;

/** Theme pieces that fly out when the letter comes free. */
export function Confetti({ theme }: { theme: Theme }) {
  const box = useRef<HTMLDivElement>(null);
  const [done, setDone] = useState(false);
  const { speed } = useMotionSettings();

  useEffect(() => {
    const pieces = box.current?.children;
    if (!pieces) return;
    const random = seededRandom(Date.now());
    const flights = [...pieces].map((piece) => {
      const from = 20 + 60 * random();
      const drift = (random() - 0.5) * 105;
      const rise = 20 + random() * 36;
      const spin = random() * 900 - 450;
      const size = 0.7 + random() * 0.8;
      const at = (x: number, y: number, turn: number, tilt: number): string =>
        `translate(${x}em, ${y}em) rotate(${turn}deg) rotateY(${tilt}deg) scale(${size})`;
      return piece.animate(
        [
          { transform: at(from, 6, 0, 0), opacity: 0, easing: "cubic-bezier(.1,.7,.4,1)" },
          { opacity: 1, offset: 0.06 },
          { transform: at(from + drift * 0.6, -rise, spin / 2, 240), opacity: 1, offset: 0.36, easing: "cubic-bezier(.45,0,.8,.6)" },
          { opacity: 1, offset: 0.8 },
          { transform: at(from + drift, 62, spin, 900), opacity: 0 },
        ],
        { duration: 1700 + random() * 1100, delay: 180 + random() * 160, fill: "both" },
      );
    });
    for (const flight of flights) flight.playbackRate = speed;
    let live = true;
    Promise.all(flights.map((flight) => flight.finished)).then(
      () => live && setDone(true),
      (error: unknown) => {
        // Cancelling a flight rejects its promise. That is expected when the envelope changes state.
        if (!(error instanceof DOMException && error.name === "AbortError")) throw error;
      },
    );
    return () => {
      live = false;
      for (const flight of flights) flight.cancel();
    };
    // Pieces already in the air keep the speed they started with.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (done) return null;
  return (
    <div ref={box} className="lf-confetti" aria-hidden>
      {Array.from({ length: COUNT }, (_, i) => (
        <svg key={i} viewBox="0 0 22 22" style={{ opacity: 0 }}>
          <path d={SHAPES[theme.confetti.shape]} fill={theme.confetti.colors[i % theme.confetti.colors.length]} />
        </svg>
      ))}
    </div>
  );
}
