import { describe, expect, it } from "vitest";
import { planTransition, poseAt, REST, type Param, type Pose } from "@/components/lifafa/choreography";
import { LIFAFA_STATES, type LifafaState } from "@/components/lifafa/types";

/** What the viewer can see. An undone closure (loose 1) looks the same as none. */
const visible = (pose: Pose): Pose => (pose.loose >= 1 ? { ...pose, tie: 0, loose: 0 } : pose);
const params = Object.keys(REST.open) as Param[];

function mismatches(plan: ReturnType<typeof planTransition>, to: LifafaState): string[] {
  const end = visible(poseAt(plan, plan.duration));
  return params.filter((param) => Math.abs(end[param] - REST[to][param]) > 1e-6);
}

describe("envelope choreography", () => {
  it("reaches the right pose from every state to every other state", () => {
    for (const from of LIFAFA_STATES) {
      for (const to of LIFAFA_STATES) {
        expect(mismatches(planTransition(REST[from], to), to), `${from} to ${to}`).toEqual([]);
      }
    }
  });

  it("recovers when interrupted at any moment", () => {
    for (const from of LIFAFA_STATES) {
      for (const middle of LIFAFA_STATES) {
        const first = planTransition(REST[from], middle);
        for (const fraction of [0.15, 0.4, 0.65, 0.9]) {
          const interrupted = poseAt(first, first.duration * fraction);
          for (const to of LIFAFA_STATES) {
            expect(mismatches(planTransition(interrupted, to), to), `${from}, ${middle} at ${fraction}, ${to}`).toEqual([]);
          }
        }
      }
    }
  });

  it("keeps the timings in PRD 3.4", () => {
    const time = (from: LifafaState, to: LifafaState): number => planTransition(REST[from], to).duration;
    expect(time("flat", "folding")).toBeCloseTo(1.4);
    expect(time("open", "filled")).toBeCloseTo(0.6);
    expect(time("filled", "sealed")).toBeCloseTo(1.8);
    expect(time("sealed", "opening") + time("opening", "claimed")).toBeCloseTo(2.2);
    expect(time("sealed", "torn")).toBeCloseTo(0.9);
    expect(time("sealed", "scrapped")).toBeCloseTo(1.1);
  });

  it("only brings the letter in front once it has cleared the envelope", () => {
    const plan = planTransition(REST.opening, "claimed");
    for (let t = 0; t <= plan.duration; t += 0.005) {
      const pose = poseAt(plan, t);
      if (pose.noteFront > 0 && pose.noteFront < 1) expect(pose.noteY).toBeLessThan(-0.93);
    }
  });
});
