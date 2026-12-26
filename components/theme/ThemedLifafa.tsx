"use client";

import { animate, motion, useMotionValue, useSpring, useTransform } from "motion/react";
import { useEffect } from "react";
import { Lifafa } from "@/components/lifafa/Lifafa";
import { useMotionSettings } from "@/components/lifafa/motion-settings";
import type { LifafaProps } from "@/components/lifafa/types";
import { useTheme } from "./ThemeProvider";

/** The page's main envelope. It wears the site's theme, turns over to change it, and leans towards the mouse. */
export function ThemedLifafa(props: Omit<LifafaProps, "theme">) {
  const { shown, phase } = useTheme();
  const { reduced } = useMotionSettings();
  const turn = useMotionValue(0);
  const leanX = useSpring(0, { stiffness: 120, damping: 20 });
  const leanY = useSpring(0, { stiffness: 120, damping: 20 });

  useEffect(() => {
    if (phase === "out") {
      // Continue in whichever direction it is already turning.
      const running = animate(turn, turn.get() < 0 ? -88 : 88, { duration: 0.24, ease: "easeIn" });
      return () => running.stop();
    }
    if (phase === "in") {
      turn.set(-88);
      const running = animate(turn, 0, { duration: 0.48, ease: [0.2, 0.9, 0.3, 1.15] });
      return () => {
        running.stop();
      };
    }
    turn.set(0);
  }, [phase, turn]);

  useEffect(() => {
    if (reduced) {
      leanX.set(0);
      leanY.set(0);
      return;
    }
    const follow = (event: PointerEvent): void => {
      if (event.pointerType !== "mouse") return;
      leanY.set((event.clientX / innerWidth - 0.5) * 14);
      leanX.set((0.5 - event.clientY / innerHeight) * 8);
    };
    addEventListener("pointermove", follow);
    return () => removeEventListener("pointermove", follow);
  }, [reduced, leanX, leanY]);

  const transform = useTransform(
    () =>
      `perspective(1700px) rotateY(${leanY.get() + turn.get()}deg) rotateX(${leanX.get()}deg) scale(${1 - (Math.abs(turn.get()) / 88) * 0.06})`,
  );
  return (
    <motion.div style={{ transform }}>
      <Lifafa {...props} theme={shown} />
    </motion.div>
  );
}
