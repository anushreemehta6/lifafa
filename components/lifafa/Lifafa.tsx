"use client";

import { motion, useMotionValue, useTransform, type MotionValue } from "motion/react";
import { useEffect, type ReactNode } from "react";
import { loadEnvelopeArt, useEnvelopeReady } from "@/lib/patterns/art";
import { THEMES } from "@/lib/themes";
import { ClosureLayer } from "./Closures";
import { Confetti } from "./Confetti";
import { Crumpled } from "./Crumpled";
import { Letter } from "./Letter";
import { useMotionSettings } from "./motion-settings";
import { BackInside, BodyInside, BottomOutside, SideOutside, TopFlapShadow, TopInside, TopOutside } from "./Paper";
import { bodyFor, TOP_FLAPS } from "./shapes";
import { Torn } from "./Torn";
import type { LifafaProps, LifafaState } from "./types";
import { useChoreography } from "./use-choreography";
import "./lifafa.css";

/** Depth of each layer, in em (1em is 1% of the envelope's width). */
const DEPTH = { flapOpen: 0.15, note: 0.5, side: 0.8, bottom: 1.05, shadow: 1.2, flapShut: 1.4, closure: 1.7, noteFront: 5 } as const;

const DESCRIPTION: Record<LifafaState, string> = {
  flat: "an unfolded sheet of paper",
  folding: "being folded",
  open: "open and empty",
  filled: "open with a letter inside",
  sealed: "sealed",
  opening: "opening",
  claimed: "open with the letter out",
  torn: "torn, everything has been claimed",
  scrapped: "crumpled, no longer valid",
};

type Edge = "left" | "right" | "bottom" | "top";

const HINGE: Record<Edge, { origin: string; turn: (angle: number) => string }> = {
  left: { origin: "0 50%", turn: (a) => `rotateY(${-a}deg)` },
  right: { origin: "100% 50%", turn: (a) => `rotateY(${a}deg)` },
  bottom: { origin: "50% 100%", turn: (a) => `rotateX(${-a}deg)` },
  top: { origin: "50% 0", turn: (a) => `rotateX(${a}deg)` },
};

const Drawing = ({ children }: { children: ReactNode }) => (
  <svg className="lf-svg" viewBox="0 0 600 400" aria-hidden>
    {children}
  </svg>
);

interface FlapProps {
  edge: Edge;
  angle: MotionValue<number>;
  shut: number;
  open: number;
  outline: string;
  outside: ReactNode;
  inside: ReactNode;
}

/** A two-sided piece of paper that turns on one edge and darkens as it turns away from the light. */
function Flap({ edge, angle, shut, open, outline, outside, inside }: FlapProps) {
  const hinge = HINGE[edge];
  const transform = useTransform(() => {
    const a = angle.get();
    return `translateZ(${shut + (open - shut) * (a / 180)}em) ${hinge.turn(a)}`;
  });
  const shade = useTransform(() => Math.sin((angle.get() * Math.PI) / 180) * 0.26);
  const dark = (
    <motion.div className="lf-fill" style={{ opacity: shade }}>
      <Drawing>
        <path d={outline} fill="#1d0f14" />
      </Drawing>
    </motion.div>
  );
  return (
    <motion.div className="lf-flap" style={{ transformOrigin: hinge.origin, transform }}>
      <div className="lf-face">
        <Drawing>{outside}</Drawing>
        {dark}
      </div>
      <div className="lf-face lf-face-back">
        <Drawing>{inside}</Drawing>
        {dark}
      </div>
    </motion.div>
  );
}

/** The envelope. Give it a state and it moves there, from wherever it is. */
export function Lifafa({ theme: themeId, state, amount, message, from, size = "md", onStateComplete }: LifafaProps) {
  const theme = THEMES[themeId];
  const ballReady = useMotionValue(0);
  const { values: pose, fade } = useChoreography(state, ballReady, onStateComplete);
  const { reduced } = useMotionSettings();
  const body = bodyFor(theme.flap);
  const drawn = useEnvelopeReady(theme);

  useEffect(() => {
    loadEnvelopeArt(theme).catch((error: unknown) => console.error("Could not draw the envelope:", error));
  }, [theme]);

  const scene = useTransform(() => {
    // Only seen while crumpling if this browser cannot draw the paper ball.
    const shrink = 1 - 0.55 * pose.crumple.get();
    const zoom = pose.zoom.get() * shrink;
    return `translateY(${pose.dip.get() * 66.67}em) rotate(${pose.crumple.get() * -14}deg) scale3d(${zoom}, ${zoom}, ${zoom})`;
  });
  // The folded envelope gives way to the torn one, or to the paper ball once that is ready to draw.
  const sceneVisibility = useTransform(() =>
    pose.tear.get() > 0 || (pose.crumple.get() > 0 && ballReady.get() > 0) ? "hidden" : "visible",
  );
  const shadowOpacity = useTransform(() =>
    pose.crumple.get() > 0 && ballReady.get() > 0 ? Math.max(0, 1 - pose.crumple.get() * 2.5) : Math.max(0, 1 - Math.max(pose.left.get(), pose.right.get(), pose.bottom.get()) / 90),
  );
  const noteTransform = useTransform(
    () =>
      `translate3d(0, ${pose.noteY.get() * 100}%, ${DEPTH.note + (DEPTH.noteFront - DEPTH.note) * pose.noteFront.get()}em)`,
  );
  const noteVisibility = useTransform(() => (pose.note.get() > 0 ? "visible" : "hidden"));
  // The shadow under the top flap arrives just before the flap does, and tightens as it lands.
  const flapShadow = useTransform(() => Math.max(0, 1 - pose.top.get() / 95));
  const flapShadowMove = useTransform(
    () => `translate3d(0, ${Math.sin((Math.min(pose.top.get(), 90) * Math.PI) / 180) * 9}em, ${DEPTH.shadow}em)`,
  );

  return (
    <motion.div
      className="lf"
      data-size={size}
      data-state={state}
      data-drawn={drawn}
      role="img"
      aria-label={`${theme.name} envelope, ${DESCRIPTION[state]}`}
      style={{ opacity: fade }}
    >
      <motion.div className="lf-ground" style={{ opacity: shadowOpacity, transform: scene }} />
      <motion.div className="lf-scene" style={{ transform: scene, visibility: sceneVisibility }}>
        <div className="lf-fill">
          <Drawing>
            <BackInside theme={theme} />
          </Drawing>
        </div>
        <motion.div className="lf-note" style={{ transform: noteTransform, visibility: noteVisibility }}>
          <motion.div className="lf-fill" style={{ opacity: pose.note }}>
            <Letter theme={theme} amount={amount} message={message} from={from} count={pose.count} out={pose.noteFront} />
          </motion.div>
        </motion.div>
        {(["left", "right"] as const).map((side) => (
          <Flap
            key={side}
            edge={side}
            angle={pose[side]}
            shut={DEPTH.side}
            open={0}
            outline={body[side]}
            outside={<SideOutside theme={theme} side={side} />}
            inside={<BodyInside theme={theme} part={side} />}
          />
        ))}
        <Flap
          edge="bottom"
          angle={pose.bottom}
          shut={DEPTH.bottom}
          open={0}
          outline={body.bottom}
          outside={<BottomOutside theme={theme} />}
          inside={<BodyInside theme={theme} part="bottom" />}
        />
        <motion.div className="lf-fill lf-clip" style={{ transform: flapShadowMove, opacity: flapShadow }}>
          <Drawing>
            <TopFlapShadow theme={theme} />
          </Drawing>
        </motion.div>
        <Flap
          edge="top"
          angle={pose.top}
          shut={DEPTH.flapShut}
          open={DEPTH.flapOpen}
          outline={TOP_FLAPS[theme.flap]}
          outside={<TopOutside theme={theme} />}
          inside={<TopInside theme={theme} />}
        />
        <div className="lf-fill lf-closure" style={{ transform: `translateZ(${DEPTH.closure}em)` }}>
          <ClosureLayer closure={theme.closure} pose={pose} />
        </div>
      </motion.div>
      {state === "torn" && <Torn theme={theme} pose={pose} />}
      {state === "scrapped" && <Crumpled theme={theme} pose={pose} ready={ballReady} />}
      {state === "claimed" && !reduced && <Confetti theme={theme} />}
    </motion.div>
  );
}
