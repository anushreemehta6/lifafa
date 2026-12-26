import type { Closure, Pattern } from "../themes";
import { toBlob } from "./canvas";
import { drawRibbon, type RibbonPiece } from "./ribbon";
import { drawSeal } from "./seal";
import { drawGrain, drawPattern } from "./wallpaper";

/** Anything the site draws in code. Used as the cache key, so it must be plain data. */
export type Art =
  | { kind: "wall"; pattern: Pattern }
  | { kind: "thumbnail"; pattern: Pattern }
  | { kind: "lining"; pattern: Pattern }
  | { kind: "grain" }
  | { kind: "ribbon"; piece: RibbonPiece; closure: Extract<Closure, { kind: "bow" }> }
  | { kind: "seal"; closure: Exclude<Closure, { kind: "bow" }> };

export function renderArt(art: Art): Promise<Blob> {
  switch (art.kind) {
    case "wall":
      // Satin is all soft light, so it needs far fewer pixels than the patterns with hard edges.
      return toBlob(drawPattern(art.pattern, art.pattern.kind === "satin" ? 0.75 : 1.3), "image/jpeg");
    case "thumbnail":
      return toBlob(drawPattern(art.pattern, 0.35), "image/jpeg");
    case "lining":
      return toBlob(drawPattern(art.pattern, 0.9), "image/jpeg");
    case "grain":
      return toBlob(drawGrain(400), "image/png");
    case "ribbon":
      return toBlob(drawRibbon(art.piece, art.closure, 2), "image/png");
    case "seal":
      return toBlob(drawSeal(art.closure, 3), "image/png");
  }
}
