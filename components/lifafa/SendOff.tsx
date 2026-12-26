"use client";

import { motion } from "motion/react";
import type { ReactNode } from "react";
import { useMotionSettings } from "./motion-settings";

interface SendOffProps {
  /** Turn on to throw the envelope into the chat. */
  sent: boolean;
  onSent?: () => void;
  children: ReactNode;
}

/** The share moment: the envelope leans back, then slides away as if thrown. */
export function SendOff({ sent, onSent, children }: SendOffProps) {
  const { speed, reduced } = useMotionSettings();
  const thrown = reduced
    ? { opacity: 0 }
    : { x: ["0vw", "-3vw", "95vw"], y: ["0%", "5%", "-48%"], rotate: [0, -9, 21], scale: [1, 1.03, 0.72] };
  const resting = reduced ? { opacity: 1 } : { x: "0vw", y: "0%", rotate: 0, scale: 1 };
  return (
    <motion.div
      initial={false}
      animate={sent ? thrown : resting}
      transition={
        sent && !reduced
          ? { duration: 0.7 / speed, times: [0, 0.32, 1], ease: ["easeOut", [0.5, 0, 0.9, 0.5]] }
          : { duration: 0.4 / speed, ease: "easeOut" }
      }
      onAnimationComplete={() => sent && onSent?.()}
    >
      {children}
    </motion.div>
  );
}
