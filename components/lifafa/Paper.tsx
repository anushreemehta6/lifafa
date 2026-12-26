"use client";

import { useId, type ReactNode } from "react";
import { useArt } from "@/lib/patterns/art";
import { RIBBON_BOXES, type RibbonPiece } from "@/lib/patterns/ribbon";
import { SEAL_SIZE } from "@/lib/patterns/seal";
import { hexToRgb } from "@/lib/patterns/canvas";
import type { Closure, Pattern, Theme } from "@/lib/themes";
import { BACK_PANEL, bodyFor, TOP_FLAPS } from "./shapes";

const GRAIN_TILE = 300;

interface SheetProps {
  outline: string;
  paper: string;
  /** Printed on the paper. */
  print?: Pattern;
  /** Bare paper left around the print, in envelope units. */
  margin?: number;
  children?: ReactNode;
}

/** A lit paper edge. The same white would look like chalk on dark paper. */
function edgeLight(paper: string): number {
  const [r, g, b] = hexToRgb(paper);
  return 0.1 + 0.28 * ((r * 0.3 + g * 0.59 + b * 0.11) / 255);
}

/** One piece of paper: colour, print, tooth, and a lit edge that gives it thickness. */
export function Sheet({ outline, paper, print, margin = 0, children }: SheetProps) {
  const id = useId();
  const grain = useArt({ kind: "grain" });
  const printed = useArt(print ? { kind: "lining", pattern: print } : undefined);
  return (
    <g>
      <clipPath id={`${id}clip`}>
        <path d={outline} />
      </clipPath>
      <path d={outline} fill={paper} />
      <g clipPath={`url(#${id}clip)`}>
        {printed && <image href={printed} width="600" height="422" preserveAspectRatio="xMidYMid slice" />}
        {margin > 0 && <path d={outline} fill="none" stroke={paper} strokeWidth={margin * 2} />}
        {grain && (
          <>
            <pattern id={`${id}grain`} width={GRAIN_TILE} height={GRAIN_TILE} patternUnits="userSpaceOnUse">
              <image href={grain} width={GRAIN_TILE} height={GRAIN_TILE} />
            </pattern>
            <rect width="600" height="400" fill={`url(#${id}grain)`} />
          </>
        )}
        {children}
        <path d={outline} fill="none" stroke="#000" strokeOpacity=".16" strokeWidth="2.4" />
        <path d={outline} fill="none" stroke="#fff" strokeOpacity={edgeLight(paper)} strokeWidth="2.4" transform="translate(0 1.6)" />
      </g>
    </g>
  );
}

/** A soft shadow made of stacked strokes, so it needs no filter. */
function SoftEdge({ outline, strength = 1 }: { outline: string; strength?: number }) {
  return (
    <g fill="none" stroke="#000" strokeLinejoin="round" transform="translate(0 2)">
      {[18, 12, 7, 3].map((width) => (
        <path key={width} d={outline} strokeWidth={width} strokeOpacity={0.045 * strength} />
      ))}
    </g>
  );
}

export function BackInside({ theme }: { theme: Theme }) {
  const id = useId();
  return (
    <Sheet outline={BACK_PANEL} paper={theme.paper} print={theme.lining}>
      <linearGradient id={`${id}depth`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#000" stopOpacity=".26" />
        <stop offset=".3" stopColor="#000" stopOpacity=".1" />
        <stop offset="1" stopColor="#000" stopOpacity=".16" />
      </linearGradient>
      <rect width="600" height="400" fill={`url(#${id}depth)`} />
      {/* Scored fold lines, seen when the sheet lies flat. */}
      <path d="M5 0V400M595 0V400M0 5H600M0 395H600" stroke="#000" strokeOpacity=".22" strokeWidth="2" />
      <path d="M8 0V400M598 0V400M0 8H600M0 398H600" stroke="#fff" strokeOpacity=".3" strokeWidth="2" />
    </Sheet>
  );
}

export function SideOutside({ theme, side }: { theme: Theme; side: "left" | "right" }) {
  const id = useId();
  return (
    <Sheet outline={bodyFor(theme.flap)[side]} paper={theme.paper} print={theme.outside}>
      <linearGradient id={`${id}turn`} x1={side === "left" ? 0 : 1} x2={side === "left" ? 1 : 0} y1="0" y2="0">
        <stop offset="0" stopColor="#000" stopOpacity=".02" />
        <stop offset="1" stopColor="#000" stopOpacity={side === "left" ? 0.12 : 0.17} />
      </linearGradient>
      <rect width="600" height="400" fill={`url(#${id}turn)`} />
    </Sheet>
  );
}

export function BottomOutside({ theme }: { theme: Theme }) {
  const id = useId();
  const outline = bodyFor(theme.flap).bottom;
  return (
    <>
      <SoftEdge outline={outline} />
      <Sheet outline={outline} paper={theme.paper} print={theme.outside}>
        <linearGradient id={`${id}lift`} x1="0" y1="0" x2="0" y2="1">
          <stop offset=".1" stopColor="#fff" stopOpacity=".16" />
          <stop offset=".75" stopColor="#fff" stopOpacity="0" />
          <stop offset="1" stopColor="#000" stopOpacity=".1" />
        </linearGradient>
        <rect width="600" height="400" fill={`url(#${id}lift)`} />
      </Sheet>
    </>
  );
}

export function TopOutside({ theme }: { theme: Theme }) {
  const id = useId();
  return (
    <Sheet outline={TOP_FLAPS[theme.flap]} paper={theme.paper}>
      <linearGradient id={`${id}roll`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#fff" stopOpacity=".3" />
        <stop offset=".06" stopColor="#fff" stopOpacity=".06" />
        <stop offset="1" stopColor="#000" stopOpacity=".05" />
      </linearGradient>
      <rect width="600" height="270" fill={`url(#${id}roll)`} />
    </Sheet>
  );
}

export const TopInside = ({ theme }: { theme: Theme }) => (
  <Sheet outline={TOP_FLAPS[theme.flap]} paper={theme.paper} print={theme.lining} margin={11} />
);

/** The plain unprinted side of a body flap. */
export const BodyInside = ({ theme, part }: { theme: Theme; part: "left" | "right" | "bottom" }) => (
  <Sheet outline={bodyFor(theme.flap)[part]} paper={theme.paper}>
    <rect width="600" height="400" fill="#fff" fillOpacity=".14" />
  </Sheet>
);

function RibbonImage({ piece, closure }: { piece: RibbonPiece; closure: Extract<Closure, { kind: "bow" }> }) {
  const href = useArt({ kind: "ribbon", piece, closure });
  return href ? <image href={href} {...RIBBON_BOXES[piece]} /> : null;
}

function SealImage({ closure }: { closure: Exclude<Closure, { kind: "bow" }> }) {
  const href = useArt({ kind: "seal", closure });
  return href ? (
    <image href={href} x={300 - SEAL_SIZE / 2} y={235 - SEAL_SIZE / 2} width={SEAL_SIZE} height={SEAL_SIZE} />
  ) : null;
}

/** The finished, sealed envelope as one flat picture. Tearing and crumpling both start from this. */
export function ClosedFront({ theme }: { theme: Theme }) {
  const { closure } = theme;
  return (
    <>
      <path d={BACK_PANEL} fill={theme.paper} />
      <SideOutside theme={theme} side="left" />
      <SideOutside theme={theme} side="right" />
      <BottomOutside theme={theme} />
      <SoftEdge outline={TOP_FLAPS[theme.flap]} strength={1.3} />
      <TopOutside theme={theme} />
      {closure.kind === "bow" ? (
        (["band", "tailLeft", "tailRight", "loopLeft", "loopRight", "knot"] as const).map((piece) => (
          <RibbonImage key={piece} piece={piece} closure={closure} />
        ))
      ) : (
        <SealImage closure={closure} />
      )}
    </>
  );
}

export function TopFlapShadow({ theme }: { theme: Theme }) {
  return <SoftEdge outline={TOP_FLAPS[theme.flap]} strength={1.3} />;
}
