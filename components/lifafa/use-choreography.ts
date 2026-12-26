"use client";

import { animate, motionValue, type AnimationPlaybackControls, type MotionValue } from "motion/react";
import { useEffect, useEffectEvent, useRef, useState } from "react";
import { planTransition, poseAt, REST, type Param, type Pose } from "./choreography";
import { useMotionSettings } from "./motion-settings";
import type { LifafaState } from "./types";

export type PoseValues = { readonly [K in Param]: MotionValue<number> };

function createValues(pose: Pose): PoseValues {
  const entries = (Object.keys(pose) as Param[]).map((param) => [param, motionValue(pose[param])] as const);
  return Object.fromEntries(entries) as PoseValues;
}

const readPose = (values: PoseValues): Pose => {
  const pose = { ...REST.open };
  for (const param of Object.keys(values) as Param[]) pose[param] = values[param].get();
  return pose;
};

const writePose = (values: PoseValues, pose: Pose): void => {
  for (const param of Object.keys(pose) as Param[]) values[param].set(pose[param]);
};

export interface Choreography {
  values: PoseValues;
  /** Opacity of the whole envelope, used only when motion is reduced. */
  fade: MotionValue<number>;
}

/** Longest the envelope waits for its paper ball before moving on without it. */
const BALL_PATIENCE_MS = 4000;

/** Moves the envelope to `state`. A new state can arrive at any time and continues from the current pose. */
export function useChoreography(
  state: LifafaState,
  ballReady: MotionValue<number>,
  onComplete?: (state: LifafaState) => void,
): Choreography {
  const { speed, reduced } = useMotionSettings();
  const [values] = useState(() => createValues(REST[state]));
  const [fade] = useState(() => motionValue(1));
  const controls = useRef<AnimationPlaybackControls | null>(null);
  const finished = useEffectEvent((done: LifafaState) => onComplete?.(done));
  const currentSpeed = useEffectEvent(() => speed);
  const isReduced = useEffectEvent(() => reduced);

  useEffect(() => {
    if (isReduced()) {
      const before = readPose(values);
      const moved = (Object.keys(before) as Param[]).some((param) => before[param] !== REST[state][param]);
      writePose(values, REST[state]);
      fade.set(moved ? 0 : 1);
      const running = animate(fade, 1, { duration: moved ? 0.25 : 0, onComplete: () => finished(state) });
      return () => {
        running.stop();
        fade.set(1);
      };
    }
    const plan = planTransition(readPose(values), state);
    writePose(values, plan.start);
    const running = animate(0, plan.duration, {
      duration: plan.duration,
      ease: "linear",
      onUpdate: (time) => writePose(values, poseAt(plan, time)),
      onComplete: () => {
        writePose(values, REST[state]);
        finished(state);
      },
    });
    running.speed = currentSpeed();
    controls.current = running;
    let stopWaiting = (): void => undefined;
    if (state === "scrapped" && ballReady.get() === 0) {
      // Crumpling must not start until there is something to crumple.
      running.pause();
      const unsubscribe = ballReady.on("change", (ready) => ready > 0 && resume());
      const patience = setTimeout(() => resume(), BALL_PATIENCE_MS);
      stopWaiting = () => {
        unsubscribe();
        clearTimeout(patience);
      };
      const resume = (): void => {
        stopWaiting();
        running.play();
      };
    }
    return () => {
      stopWaiting();
      running.stop();
      controls.current = null;
    };
  }, [state, values, fade, ballReady]);

  useEffect(() => {
    if (controls.current) controls.current.speed = speed;
  }, [speed]);

  return { values, fade };
}
