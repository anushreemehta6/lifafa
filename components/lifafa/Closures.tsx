"use client";

import { motion, useTransform } from "motion/react";
import type { CSSProperties, ReactNode } from "react";
import { useArt } from "@/lib/patterns/art";
import { RIBBON_BOXES, type RibbonPiece } from "@/lib/patterns/ribbon";
import { SEAL_SIZE } from "@/lib/patterns/seal";
import type { Closure } from "@/lib/themes";
import { overshoot, phase } from "./choreography";
import type { PoseValues } from "./use-choreography";

type Bow = Extract<Closure, { kind: "bow" }>;
type Wax = Extract<Closure, { kind: "wax" }>;
type Sticker = Extract<Closure, { kind: "sticker" }>;

const KNOT = { x: 300, y: 235 } as const;
const percent = (value: number, of: number): string => `${(value / of) * 100}%`;

function placeRibbon(piece: RibbonPiece): CSSProperties {
  const box = RIBBON_BOXES[piece];
  return {
    left: percent(box.x, 600),
    top: percent(box.y, 400),
    width: percent(box.width, 600),
    height: percent(box.height, 400),
    transformOrigin: `${percent(KNOT.x - box.x, box.width)} ${percent(KNOT.y - box.y, box.height)}`,
  };
}

function Picture({ src }: { src: string | undefined }) {
  // Drawn by our own code as an object URL, so next/image has nothing to optimise.
  // eslint-disable-next-line @next/next/no-img-element
  return src ? <img src={src} alt="" draggable={false} className="lf-fill" /> : null;
}

function Loop({ closure, side, pose }: { closure: Bow; side: 1 | -1; pose: PoseValues }) {
  const piece = side === 1 ? "loopRight" : "loopLeft";
  const src = useArt({ kind: "ribbon", piece, closure });
  const transform = useTransform(() => {
    const tied = overshoot(phase(pose.tie.get(), 0.42, 0.86));
    // Pulling the tail draws each loop back through the knot.
    const slip = phase(pose.loose.get(), 0, 0.6) ** 1.2;
    const x = (0.12 + 0.88 * tied) * (1 - 0.9 * slip);
    const y = (0.3 + 0.7 * tied) * (1 - 0.55 * slip);
    return `rotate(${side * (-(1 - tied) * 50 + slip * 16)}deg) scale(${x}, ${y})`;
  });
  const opacity = useTransform(() =>
    Math.min(phase(pose.tie.get(), 0.4, 0.46), 1 - phase(pose.loose.get(), 0.52, 0.62)),
  );
  return (
    <motion.div className="lf-piece" style={{ ...placeRibbon(piece), transform, opacity }}>
      <Picture src={src} />
    </motion.div>
  );
}

function Tail({ closure, side, pose }: { closure: Bow; side: 1 | -1; pose: PoseValues }) {
  const piece = side === 1 ? "tailRight" : "tailLeft";
  const src = useArt({ kind: "ribbon", piece, closure });
  const transform = useTransform(() => {
    const tied = overshoot(phase(pose.tie.get(), 0.56, 1));
    const pull = 1 - (1 - phase(pose.loose.get(), 0, 0.6)) ** 2;
    const drop = phase(pose.loose.get(), 0.56, 1) ** 2;
    const scale = 0.25 + 0.75 * tied + 0.16 * pull;
    const turn = side * ((1 - tied) * 34 - pull * 16 - drop * 38);
    return `translate(${side * (pull * 7 + drop * 9)}em, ${pull * 2 + drop * 30}em) rotate(${turn}deg) scale(${scale})`;
  });
  const opacity = useTransform(() =>
    Math.min(phase(pose.tie.get(), 0.54, 0.62), 1 - phase(pose.loose.get(), 0.72, 1)),
  );
  return (
    <motion.div className="lf-piece" style={{ ...placeRibbon(piece), transform, opacity }}>
      <Picture src={src} />
    </motion.div>
  );
}

function BandHalf({ closure, side, pose }: { closure: Bow; side: 1 | -1; pose: PoseValues }) {
  const src = useArt({ kind: "ribbon", piece: "band", closure });
  const box = RIBBON_BOXES.band;
  // The outer window slides away when untied. The ribbon inside it slides in when tied.
  const slide = useTransform(() => {
    const away = phase(pose.loose.get(), 0.52, 1) ** 1.7;
    return `translate(${side * away * 74}em, ${away * 7}em) rotate(${side * away * 9}deg)`;
  });
  const opacity = useTransform(() => (pose.tie.get() > 0 ? 1 - phase(pose.loose.get(), 0.78, 1) : 0));
  const wrap = useTransform(() => `translateX(${side * (1 - phase(pose.tie.get(), 0, 0.4)) ** 2 * 50}%)`);
  return (
    <motion.div
      className="lf-piece"
      style={{
        left: side === 1 ? "50%" : percent(box.x, 600),
        top: percent(box.y, 400),
        width: percent(box.width / 2, 600),
        height: percent(box.height, 400),
        overflow: "hidden",
        transform: slide,
        opacity,
      }}
    >
      <motion.div
        style={{ position: "absolute", top: 0, height: "100%", width: "200%", left: side === 1 ? "-100%" : 0, transform: wrap }}
      >
        <Picture src={src} />
      </motion.div>
    </motion.div>
  );
}

function BowClosure({ closure, pose }: { closure: Bow; pose: PoseValues }) {
  const knot = useArt({ kind: "ribbon", piece: "knot", closure });
  const knotTransform = useTransform(() => {
    const tied = overshoot(phase(pose.tie.get(), 0.36, 0.58));
    const slack = phase(pose.loose.get(), 0.3, 0.64);
    return `rotate(${(1 - tied) * -30 + slack * 22}deg) scale(${tied * (1 + slack * 0.25)}, ${tied * (1 - slack * 0.6)})`;
  });
  const knotOpacity = useTransform(() =>
    Math.min(phase(pose.tie.get(), 0.36, 0.42), 1 - phase(pose.loose.get(), 0.54, 0.66)),
  );
  return (
    <>
      <BandHalf closure={closure} side={-1} pose={pose} />
      <BandHalf closure={closure} side={1} pose={pose} />
      <Tail closure={closure} side={-1} pose={pose} />
      <Tail closure={closure} side={1} pose={pose} />
      <Loop closure={closure} side={-1} pose={pose} />
      <Loop closure={closure} side={1} pose={pose} />
      <motion.div className="lf-piece" style={{ ...placeRibbon("knot"), transform: knotTransform, opacity: knotOpacity }}>
        <Picture src={knot} />
      </motion.div>
    </>
  );
}

const SEAL_PLACE: CSSProperties = {
  left: percent(KNOT.x - SEAL_SIZE / 2, 600),
  top: percent(KNOT.y - SEAL_SIZE / 2, 400),
  width: percent(SEAL_SIZE, 600),
  height: percent(SEAL_SIZE, 400),
};

/** Drops onto the paper, lands, and settles. */
function Pressed({ pose, children }: { pose: PoseValues; children: ReactNode }) {
  const transform = useTransform(() => {
    const landing = phase(pose.tie.get(), 0, 0.42);
    const settle = phase(pose.tie.get(), 0.42, 0.8);
    const scale = 1.7 - 0.7 * landing ** 2 - 0.05 * Math.sin(settle * Math.PI);
    return `translateY(${-(1 - landing ** 2) * 6}em) rotate(${(1 - landing) * -14}deg) scale(${scale})`;
  });
  const opacity = useTransform(() => phase(pose.tie.get(), 0, 0.2));
  return (
    <motion.div className="lf-piece" style={{ ...SEAL_PLACE, transform, opacity }}>
      {children}
    </motion.div>
  );
}

const CRACK = [
  [46, 0],
  [51, 17],
  [44, 30],
  [54, 43],
  [47, 57],
  [56, 70],
  [49, 84],
  [53, 100],
] as const;

function crackedHalf(side: 1 | -1): string {
  const line = CRACK.map(([x, y]) => `${x}% ${y}%`);
  const outer = side === -1 ? ["0% 100%", "0% 0%"] : ["100% 100%", "100% 0%"];
  return `polygon(${[...line, ...outer].join(", ")})`;
}

function WaxHalf({ src, side, pose }: { src: string | undefined; side: 1 | -1; pose: PoseValues }) {
  const transform = useTransform(() => {
    const loose = pose.loose.get();
    // First a hairline crack, then the halves break away and drop.
    const snap = phase(loose, 0.04, 0.12);
    const part = phase(loose, 0.22, 1);
    const x = side * (snap * 0.28 + part * 9);
    const y = part ** 2 * 34 - Math.sin(Math.min(1, part * 2) * Math.PI) * 2.2;
    return `translate(${x}em, ${y}em) rotate(${side * (snap * 2 + part * 64)}deg)`;
  });
  const opacity = useTransform(() => 1 - phase(pose.loose.get(), 0.76, 1));
  return (
    <motion.div className="lf-fill" style={{ transform, opacity }}>
      <div className="lf-fill" style={{ clipPath: crackedHalf(side) }}>
        <Picture src={src} />
      </div>
    </motion.div>
  );
}

function WaxClosure({ closure, pose }: { closure: Wax; pose: PoseValues }) {
  const src = useArt({ kind: "seal", closure });
  // Two clipped halves leave a visible join, so the seal stays in one piece until it cracks.
  const whole = useTransform(() => (pose.loose.get() > 0 ? 0 : 1));
  const broken = useTransform(() => (pose.loose.get() > 0 ? 1 : 0));
  return (
    <Pressed pose={pose}>
      <motion.div className="lf-fill" style={{ opacity: whole }}>
        <Picture src={src} />
      </motion.div>
      <motion.div className="lf-fill" style={{ opacity: broken }}>
        <WaxHalf src={src} side={-1} pose={pose} />
        <WaxHalf src={src} side={1} pose={pose} />
      </motion.div>
    </Pressed>
  );
}

const STRIPS = 14;

/** One slice of the sticker, with every slice below it nested inside so the curl adds up. */
function PeelStrip({ index, src, pose }: { index: number; src: string; pose: PoseValues }) {
  const transform = useTransform(() => {
    const progress = phase(pose.loose.get(), 0, 0.72) * (STRIPS + 5);
    const lift = Math.min(1, Math.max(0, (progress - (STRIPS - index)) / 5));
    return `rotateX(${lift * 27}deg)`;
  });
  const slice: CSSProperties = {
    height: "100%",
    backgroundImage: `url(${src})`,
    backgroundSize: `100% ${STRIPS * 100}%`,
    backgroundPosition: `0 ${(index / (STRIPS - 1)) * 100}%`,
  };
  const mask: CSSProperties = {
    maskImage: `url(${src})`,
    maskSize: `100% ${STRIPS * 100}%`,
    maskPosition: `0 ${(index / (STRIPS - 1)) * 100}%`,
  };
  return (
    <motion.div
      className="lf-strip"
      style={{ transform, top: index === 0 ? 0 : "100%", height: index === 0 ? `${100 / STRIPS}%` : "100%" }}
    >
      <div className="lf-strip-face" style={slice} />
      <div className="lf-strip-face lf-strip-back" style={mask} />
      {index < STRIPS - 1 && <PeelStrip index={index + 1} src={src} pose={pose} />}
    </motion.div>
  );
}

function StickerClosure({ closure, pose }: { closure: Sticker; pose: PoseValues }) {
  const src = useArt({ kind: "seal", closure });
  const transform = useTransform(() => {
    const tie = pose.tie.get();
    const landing = phase(tie, 0, 0.4);
    const settle = phase(tie, 0.4, 0.75);
    const off = phase(pose.loose.get(), 0.66, 1);
    const scale = 1.45 - 0.45 * landing ** 2 - 0.06 * Math.sin(settle * Math.PI);
    return `translate(${off * 11}em, ${-(1 - landing ** 2) * 5 - Math.sin(off * 2) * 11 + off ** 2 * 9}em) rotate(${(1 - landing) * 24 + off * 55}deg) scale(${scale})`;
  });
  const whole = useTransform(() => (pose.loose.get() > 0 ? 0 : phase(pose.tie.get(), 0, 0.16)));
  const peeling = useTransform(() => (pose.loose.get() > 0 ? "visible" : "hidden"));
  const fade = useTransform(() => 1 - phase(pose.loose.get(), 0.84, 1));
  if (!src) return null;
  return (
    <motion.div className="lf-piece" style={{ ...SEAL_PLACE, transform }}>
      <motion.div className="lf-fill" style={{ opacity: whole }}>
        <Picture src={src} />
      </motion.div>
      <motion.div className="lf-fill lf-peel" style={{ visibility: peeling, opacity: fade }}>
        <PeelStrip index={0} src={src} pose={pose} />
      </motion.div>
    </motion.div>
  );
}

export function ClosureLayer({ closure, pose }: { closure: Closure; pose: PoseValues }) {
  switch (closure.kind) {
    case "bow":
      return <BowClosure closure={closure} pose={pose} />;
    case "wax":
      return <WaxClosure closure={closure} pose={pose} />;
    case "sticker":
      return <StickerClosure closure={closure} pose={pose} />;
  }
}
