"use client";

import { motion } from "motion/react";
import { useArt } from "@/lib/patterns/art";
import { THEMES, type ThemeId } from "@/lib/themes";
import { useMotionSettings } from "./motion-settings";
import { TOP_FLAPS } from "./shapes";

export const JOURNEY_STEPS = ["ZEC sent", "Changing to USDT", "USDT arrived"] as const;

interface SwapJourneyProps {
  theme: ThemeId;
  /** The last step that has really happened. The envelope never moves ahead of this. */
  step: 0 | 1 | 2;
  /** Must be true whenever the swap is not a real one. */
  simulated: boolean;
}

/** A small envelope travelling along a ribbon while the money is on its way. */
export function SwapJourney({ theme: themeId, step, simulated }: SwapJourneyProps) {
  const theme = THEMES[themeId];
  const { speed, reduced } = useMotionSettings();
  const lining = useArt({ kind: "thumbnail", pattern: theme.lining });
  const ribbon = theme.closure.kind === "bow" ? theme.closure.ribbon : theme.colors.button;
  const at = step / (JOURNEY_STEPS.length - 1);
  return (
    <div className="w-full bg-bar px-5 pt-4 pb-3 text-ink shadow-lg" role="status">
      <div className="relative mx-[38px] h-11">
        <div className="absolute inset-x-0 top-[26px] h-2 bg-ink/15" />
        <motion.div
          className="absolute inset-x-0 top-[26px] h-2 origin-left"
          style={{ background: ribbon, boxShadow: "inset 0 1px #fff6, inset 0 -1px #0003" }}
          initial={false}
          animate={{ scaleX: at }}
          transition={{ duration: reduced ? 0 : 0.9 / speed, ease: [0.5, 0, 0.2, 1] }}
        />
        <motion.div
          className="absolute inset-x-0 top-0"
          initial={false}
          animate={{ x: `${at * 100}%` }}
          transition={{ duration: reduced ? 0 : 0.9 / speed, ease: [0.5, 0, 0.2, 1] }}
        >
          <svg viewBox="0 0 600 400" className="absolute -left-[30px] h-10 w-[60px] overflow-visible" aria-hidden>
            <rect width="600" height="400" rx="16" fill={theme.paper} stroke="#0005" strokeWidth="8" />
            {lining && <image href={lining} y="270" width="600" height="122" preserveAspectRatio="xMidYMid slice" />}
            <path d={TOP_FLAPS[theme.flap]} fill={theme.paper} stroke="#0005" strokeWidth="8" />
          </svg>
        </motion.div>
      </div>
      <ol className="mt-1 flex justify-between text-center text-[13px] leading-tight font-medium">
        {JOURNEY_STEPS.map((label, index) => (
          <li key={label} aria-current={index === step ? "step" : undefined} className={`w-[84px] ${index === step ? "font-bold" : ""}`}>
            {label}
          </li>
        ))}
      </ol>
      {simulated && <p className="mt-1 text-center text-[13px] font-semibold">Simulated. No money is moving.</p>}
    </div>
  );
}
