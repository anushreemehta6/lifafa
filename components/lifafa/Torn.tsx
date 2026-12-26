"use client";

import { motion, useTransform } from "motion/react";
import { useId, type ReactNode } from "react";
import type { Theme } from "@/lib/themes";
import { BackInside, ClosedFront } from "./Paper";
import { tornEdge } from "./shapes";
import type { PoseValues } from "./use-choreography";

const LINE = 50;
const front = tornEdge(LINE, 5, 1.3);
const fibres = tornEdge(LINE - 4.5, 7, 1.3);
const back = tornEdge(LINE - 11, 6, 2.2);
const backFibres = tornEdge(LINE - 14, 7, 2.2);
const stripFibres = tornEdge(LINE + 4, 7, 1.3);

const below = (edge: string): string => `M-20 440L${edge}L620 440Z`;
const above = (edge: string): string => `M-20 -20L${edge}L620 -20Z`;

function Cut({ outline, children }: { outline: string; children: ReactNode }) {
  const id = useId();
  return (
    <>
      <clipPath id={id}>
        <path d={outline} />
      </clipPath>
      <g clipPath={`url(#${id})`}>{children}</g>
    </>
  );
}

/** Bare paper pulp showing along a tear: the envelope's own shape in off-white. */
function Pulp({ paper }: { paper: string }) {
  return (
    <>
      <rect width="600" height="400" rx="8" fill={paper} />
      <rect width="600" height="400" rx="8" fill="#fffdf8" fillOpacity=".8" />
    </>
  );
}

/** The top edge ripped off as a strip, which then drops and comes to rest below. */
export function Torn({ theme, pose }: { theme: Theme; pose: PoseValues }) {
  const visibility = useTransform(() => (pose.tear.get() > 0 ? "visible" : "hidden"));
  const stripTransform = useTransform(() => {
    const tear = pose.tear.get();
    const fall = pose.fall.get();
    // It rips from left to right, hinged at the right-hand corner, then lets go and lands across the front.
    const hinge = tear * 11;
    const x = fall * -3;
    const y = fall * 57;
    return `translate(${x}em, ${y}em) rotate(${hinge - fall * 15.5}deg)`;
  });
  return (
    <motion.div className="lf-fill" style={{ visibility }}>
      <svg className="lf-svg" viewBox="0 0 600 400" aria-hidden>
        <Cut outline={below(backFibres)}>
          <Pulp paper={theme.paper} />
        </Cut>
        <Cut outline={below(back)}>
          <BackInside theme={theme} />
          <rect width="600" height="70" fill="#000" fillOpacity=".12" />
        </Cut>
        <Cut outline={below(fibres)}>
          <Pulp paper={theme.paper} />
        </Cut>
        <Cut outline={below(front)}>
          <ClosedFront theme={theme} />
        </Cut>
      </svg>
      <motion.div className="lf-fill" style={{ transform: stripTransform, transformOrigin: "100% 6%" }}>
        <div className="lf-strip-shadow" />
        <svg className="lf-svg" viewBox="0 0 600 400" aria-hidden>
          <Cut outline={above(stripFibres)}>
            <Pulp paper={theme.paper} />
          </Cut>
          <Cut outline={above(front)}>
            <ClosedFront theme={theme} />
          </Cut>
        </svg>
      </motion.div>
    </motion.div>
  );
}
