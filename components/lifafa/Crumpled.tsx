"use client";

import { motion, useMotionValueEvent, useTransform, type MotionValue } from "motion/react";
import { useEffect, useRef } from "react";
import { blobForUrl, loadEnvelopeArt } from "@/lib/patterns/art";
import type { Theme } from "@/lib/themes";
import { phase } from "./choreography";
import { createCrumpleRenderer, CRUMPLE_VIEW, type CrumpleRenderer } from "./crumple-renderer";
import { ClosedFront } from "./Paper";
import type { PoseValues } from "./use-choreography";

const readAsDataUrl = (blob: Blob): Promise<string> =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.addEventListener("load", () => resolve(String(reader.result)));
    reader.addEventListener("error", () => reject(reader.error ?? new Error("Could not read art")));
    reader.readAsDataURL(blob);
  });

/** Copies the envelope drawing into a picture. Its art must be embedded, because pictures cannot load links. */
async function drawingToImage(svg: SVGSVGElement): Promise<HTMLImageElement> {
  const copy = svg.cloneNode(true) as SVGSVGElement;
  copy.setAttribute("xmlns", "http://www.w3.org/2000/svg");
  copy.setAttribute("width", "900");
  copy.setAttribute("height", "600");
  await Promise.all(
    [...copy.querySelectorAll("image")].map(async (image) => {
      const blob = blobForUrl(image.getAttribute("href") ?? "");
      if (!blob) throw new Error("Envelope art is missing");
      image.setAttribute("href", await readAsDataUrl(blob));
    }),
  );
  const picture = new Image();
  picture.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(new XMLSerializer().serializeToString(copy))}`;
  await picture.decode();
  return picture;
}

interface CrumpledProps {
  theme: Theme;
  pose: PoseValues;
  /** Set to 1 once the paper ball can be drawn, so the folded envelope can hide. */
  ready: MotionValue<number>;
}

export function Crumpled({ theme, pose, ready }: CrumpledProps) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const drawing = useRef<SVGSVGElement>(null);
  const renderer = useRef<CrumpleRenderer | null>(null);

  useEffect(() => {
    let cancelled = false;
    const start = async (): Promise<void> => {
      await loadEnvelopeArt(theme);
      // Let React put the finished art into the drawing first.
      await new Promise((resolve) => requestAnimationFrame(resolve));
      if (cancelled || !drawing.current || !canvas.current) return;
      const picture = await drawingToImage(drawing.current);
      if (cancelled || !canvas.current) return;
      // As sharp as the screen, and no larger, so phones do not draw pixels nobody sees.
      const sharpness = Math.min(devicePixelRatio, 2);
      canvas.current.width = Math.round(canvas.current.offsetWidth * sharpness);
      canvas.current.height = Math.round(canvas.current.offsetHeight * sharpness);
      renderer.current = createCrumpleRenderer(canvas.current, picture, theme.paper);
      if (!renderer.current) return;
      await renderer.current.warmUp();
      if (cancelled) return;
      renderer.current.draw(pose.crumple.get());
      ready.set(1);
    };
    start().catch((error: unknown) => {
      // Without WebGL the folded envelope shrinks and fades back. See `scene` in Lifafa.tsx.
      console.warn("Paper ball unavailable:", error);
    });
    return () => {
      cancelled = true;
      ready.set(0);
      renderer.current?.dispose();
      renderer.current = null;
    };
  }, [theme, pose, ready]);

  useMotionValueEvent(pose.crumple, "change", (progress) => renderer.current?.draw(progress));

  const visibility = useTransform(() => (pose.crumple.get() > 0 && ready.get() > 0 ? "visible" : "hidden"));
  // Never quite 0: browsers prepare a shadow the first time it shows, which would stall the crumple halfway.
  const shadowOpacity = useTransform(() => Math.max(0.01, phase(pose.crumple.get(), 0.6, 1)));
  const shadowTransform = useTransform(() => `scale(${1.5 - 0.5 * phase(pose.crumple.get(), 0.6, 0.86)})`);
  return (
    <>
      <motion.div className="lf-ball-shadow" style={{ opacity: shadowOpacity, transform: shadowTransform }} />
      <motion.canvas
        ref={canvas}
        style={{
          visibility,
          position: "absolute",
          left: `${(CRUMPLE_VIEW.x / 600) * 100}%`,
          top: `${(CRUMPLE_VIEW.y / 400) * 100}%`,
          width: `${(CRUMPLE_VIEW.width / 600) * 100}%`,
          height: `${(CRUMPLE_VIEW.height / 400) * 100}%`,
          maxWidth: "none",
        }}
      />
      <svg ref={drawing} viewBox="0 0 600 400" className="lf-offstage" aria-hidden>
        <ClosedFront theme={theme} />
      </svg>
    </>
  );
}
