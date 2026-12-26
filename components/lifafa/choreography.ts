import type { LifafaState } from "./types";

/**
 * Every envelope movement is a list of numbers over time. This file has no browser code, so the
 * whole performance can be tested, sped up, or interrupted at any moment.
 */
export interface Pose {
  /** Flap angles in degrees. 0 is folded shut, 180 is folded right back. */
  left: number;
  right: number;
  bottom: number;
  top: number;
  /** Letter: visibility, height above its resting place (in envelope heights), in front of the envelope or not. */
  note: number;
  noteY: number;
  noteFront: number;
  /** How much of the amount has counted up. */
  count: number;
  /** Closure being applied, then being undone. */
  tie: number;
  loose: number;
  /** Whole envelope: drop in envelope heights, and size. */
  dip: number;
  zoom: number;
  tear: number;
  fall: number;
  crumple: number;
}

export type Param = keyof Pose;
export type Ease = "linear" | "in" | "out" | "inOut" | "settle";

export interface Move {
  param: Param;
  start: number;
  end: number;
  to: number;
  ease: Ease;
}

export interface Plan {
  start: Pose;
  moves: Move[];
  duration: number;
}

const EASES: Record<Ease, (t: number) => number> = {
  linear: (t) => t,
  in: (t) => t * t,
  out: (t) => 1 - (1 - t) ** 3,
  inOut: (t) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2),
  settle: (t) => 1 + 2.1 * (t - 1) ** 3 + 1.1 * (t - 1) ** 2,
};

const SHUT: Pose = {
  left: 0,
  right: 0,
  bottom: 0,
  top: 0,
  note: 0,
  noteY: 0,
  noteFront: 0,
  count: 0,
  tie: 0,
  loose: 0,
  dip: 0,
  zoom: 1,
  tear: 0,
  fall: 0,
  crumple: 0,
};

const PEEK = -0.42;
const OUT = -0.95;

/** What the envelope looks like once each state has finished arriving. */
export const REST: Record<LifafaState, Pose> = {
  flat: { ...SHUT, left: 180, right: 180, bottom: 180, top: 180, zoom: 0.6, dip: -0.3 },
  folding: { ...SHUT, top: 180 },
  open: { ...SHUT, top: 180 },
  filled: { ...SHUT, top: 180, note: 1, noteY: PEEK, count: 1 },
  sealed: { ...SHUT, note: 1, count: 1, tie: 1 },
  opening: { ...SHUT, top: 180, note: 1, noteY: PEEK },
  claimed: { ...SHUT, top: 180, note: 1, noteY: -0.2, noteFront: 1, count: 1 },
  torn: { ...SHUT, tie: 1, tear: 1, fall: 1 },
  scrapped: { ...SHUT, tie: 1, crumple: 1 },
};

const PARAMS = Object.keys(SHUT) as Param[];

/** Works out how to get from wherever the envelope is now to a new state. */
export function planTransition(current: Pose, to: LifafaState): Plan {
  const start: Pose = { ...current };
  // A closure that has been undone is simply gone.
  if (start.loose >= 1) {
    start.tie = 0;
    start.loose = 0;
  }
  const moves: Move[] = [];
  let clock = 0;
  const move = (param: Param, from: number, length: number, target: number, ease: Ease = "inOut"): void => {
    moves.push({ param, start: clock + from, end: clock + from + length, to: target, ease });
  };
  const undoClosure = (length: number): void => {
    if (start.tie > 0) move("loose", 0, length, 1, "linear");
  };
  /** Puts the envelope back into a shut, sealed shape before it is torn or crumpled. */
  const shutFirst = (): void => {
    const isShut = start.top < 1 && start.tie >= 1 && start.loose === 0 && start.left < 1 && start.bottom < 1;
    if (isShut) return;
    if (start.note > 0) move("note", 0, 0.2, 0, "out");
    for (const side of ["left", "right", "bottom"] as const) if (start[side] > 0) move(side, 0, 0.35, 0);
    if (start.zoom !== 1) move("zoom", 0, 0.35, 1);
    if (start.top > 0) move("top", 0.15, 0.4, 0);
    if (start.loose > 0) start.loose = 0;
    if (start.tie < 1) move("tie", 0.5, 0.45, 1, "linear");
    clock += 0.95;
  };

  switch (to) {
    case "flat":
      undoClosure(0.4);
      if (start.note > 0) move("note", 0, 0.2, 0, "out");
      if (start.tie > 0) clock += 0.3;
      move("top", 0, 0.45, 180);
      move("bottom", 0.15, 0.45, 180);
      move("left", 0.3, 0.45, 180);
      move("right", 0.4, 0.45, 180);
      move("zoom", 0.1, 0.7, REST.flat.zoom);
      move("dip", 0.1, 0.7, REST.flat.dip);
      break;
    case "folding":
      // Folding always starts from the flat sheet.
      if (start.left < 90 || start.bottom < 90) Object.assign(start, REST.flat);
      move("left", 0, 0.5, 0);
      move("right", 0.27, 0.5, 0);
      move("bottom", 0.62, 0.56, 0);
      move("zoom", 0.3, 1.0, 1);
      move("dip", 0.3, 0.8, 0);
      move("dip", 1.1, 0.12, 0.012, "out");
      move("dip", 1.22, 0.18, 0);
      break;
    case "open":
      undoClosure(0.6);
      if (start.top < 180) move("top", start.tie > 0 ? 0.45 : 0, 0.5, 180);
      break;
    case "filled":
      if (start.note < 1 || start.noteFront > 0) {
        start.note = 0;
        start.noteY = -1.15;
        start.noteFront = 0;
      }
      start.count = 1;
      undoClosure(0.4);
      if (start.top < 180) {
        move("top", 0, 0.4, 180);
        clock += 0.4;
      }
      move("note", 0, 0.12, 1, "out");
      move("noteY", 0, 0.44, PEEK, "inOut");
      move("dip", 0.34, 0.1, 0.035, "out");
      move("dip", 0.44, 0.16, 0);
      break;
    case "sealed":
      if (start.noteFront > 0) {
        // A claim that failed after the letter came out: put the letter back first.
        move("noteY", 0, 0.28, OUT);
        move("noteFront", 0.28, 0.02, 0, "linear");
        clock += 0.3;
      }
      if (start.note < 1) move("note", 0, 0.1, 1, "out");
      move("noteY", 0, 0.45, 0);
      move("top", 0.3, 0.62, 0);
      if (start.tie < 1) move("tie", 0.88, 0.92, 1, "linear");
      else if (start.loose > 0) move("loose", 0.88, 0.5, 0);
      move("count", 0.9, 0.1, 1, "linear");
      move("dip", 1.22, 0.09, 0.012, "out");
      move("dip", 1.31, 0.16, 0);
      break;
    case "opening":
      if (start.noteFront > 0) {
        move("noteY", 0, 0.28, OUT);
        move("noteFront", 0.28, 0.02, 0, "linear");
        clock += 0.3;
      }
      start.count = 0;
      start.note = 1;
      undoClosure(0.72);
      if (start.tie > 0) clock += 0.5;
      move("top", 0, 0.48, 180);
      move("noteY", 0.34, 0.46, PEEK, "out");
      break;
    case "claimed":
      start.note = 1;
      undoClosure(0.5);
      if (start.top < 180) {
        if (start.tie > 0) clock += 0.4;
        move("top", 0, 0.4, 180);
        clock += 0.35;
      }
      if (start.noteFront < 1) {
        move("noteY", 0, 0.32, OUT, "inOut");
        move("noteFront", 0.32, 0.02, 1, "linear");
        move("dip", 0.05, 0.35, 0.06);
        move("dip", 0.4, 0.4, 0);
        start.count = 0;
      }
      move("noteY", 0.36, 0.5, REST.claimed.noteY, "settle");
      move("count", 0.3, 0.6, 1, "out");
      break;
    case "torn":
      shutFirst();
      start.tear = 0;
      start.fall = 0;
      move("tear", 0, 0.5, 1);
      move("fall", 0.42, 0.48, 1, "in");
      break;
    case "scrapped":
      shutFirst();
      start.crumple = 0;
      move("crumple", 0, 1.1, 1, "linear");
      break;
  }

  // Anything not directed above glides to where it belongs.
  const rest = REST[to];
  for (const param of PARAMS) {
    const last = moves.filter((m) => m.param === param).at(-1);
    if ((last ? last.to : start[param]) !== rest[param] && !(param === "tie" || param === "loose")) {
      const begin = last ? last.end : 0;
      moves.push({ param, start: begin, end: begin + 0.3, to: rest[param], ease: "inOut" });
    }
  }
  const duration = moves.reduce((latest, m) => Math.max(latest, m.end), 0);
  return { start, moves, duration };
}

/** The pose at one moment of a plan. */
export function poseAt(plan: Plan, time: number): Pose {
  const pose: Pose = { ...plan.start };
  const ordered = [...plan.moves].sort((a, b) => a.start - b.start);
  for (const m of ordered) {
    if (time >= m.end) pose[m.param] = m.to;
    else if (time > m.start) {
      const t = EASES[m.ease]((time - m.start) / (m.end - m.start));
      pose[m.param] += (m.to - pose[m.param]) * t;
    }
  }
  return pose;
}

/** Progress of one part of a longer movement, from 0 to 1. */
export const phase = (value: number, from: number, to: number): number =>
  Math.min(1, Math.max(0, (value - from) / (to - from)));

export const overshoot = (t: number): number => (t <= 0 ? 0 : t >= 1 ? 1 : 1 + 2.6 * (t - 1) ** 3 + 1.6 * (t - 1) ** 2);
