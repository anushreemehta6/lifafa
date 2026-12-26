"use client";

import { useReducedMotion } from "motion/react";
import { createContext, useContext } from "react";

export interface MotionSettings {
  /** 1 is normal speed. Only the lab changes this. */
  speed: number;
  /** Overrides the visitor's system setting. Undefined follows the system. */
  reduced?: boolean;
}

export const MotionSettingsContext = createContext<MotionSettings>({ speed: 1 });

export function useMotionSettings(): { speed: number; reduced: boolean } {
  const settings = useContext(MotionSettingsContext);
  const system = useReducedMotion();
  return { speed: settings.speed, reduced: settings.reduced ?? system ?? false };
}
