"use client";

import { useEffect, useRef } from "react";
import { useArt } from "@/lib/patterns/art";
import { THEMES, type ThemeId } from "@/lib/themes";
import type { Point } from "./ThemeProvider";

const OPEN_MS = 950;

export interface WallLayer {
  key: number;
  theme: ThemeId;
  /** Where the circle opens from. Null means the wallpaper is simply there. */
  from: Point | null;
}

function Layer({ layer, onOpened }: { layer: WallLayer; onOpened: (key: number) => void }) {
  const element = useRef<HTMLDivElement>(null);
  const url = useArt({ kind: "wall", pattern: THEMES[layer.theme].wall });
  const { key, from } = layer;

  useEffect(() => {
    if (!from || !element.current) return;
    const at = `${from.x}px ${from.y}px`;
    const reach = Math.hypot(Math.max(from.x, innerWidth - from.x), Math.max(from.y, innerHeight - from.y));
    const opening = element.current.animate(
      [{ clipPath: `circle(0px at ${at})` }, { clipPath: `circle(${Math.ceil(reach)}px at ${at})` }],
      { duration: OPEN_MS, easing: "cubic-bezier(.5,0,.2,1)", fill: "backwards" },
    );
    opening.onfinish = () => onOpened(key);
    return () => opening.cancel();
  }, [key, from, onOpened]);

  return (
    <div
      ref={element}
      className="wall-layer"
      data-wall={layer.theme}
      style={{ backgroundColor: THEMES[layer.theme].colors.bar, backgroundImage: url && `url(${url})` }}
    />
  );
}

export function Wallpaper({ layers, onOpened }: { layers: WallLayer[]; onOpened: (key: number) => void }) {
  return (
    <div className="wall" aria-hidden>
      {layers.map((layer) => (
        <Layer key={layer.key} layer={layer} onOpened={onOpened} />
      ))}
    </div>
  );
}
