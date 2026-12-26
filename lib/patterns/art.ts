"use client";

import { useSyncExternalStore } from "react";
import type { Theme } from "../themes";
import type { ArtReply, ArtRequest } from "./art.worker";
import { renderArt, type Art } from "./render";
import type { RibbonPiece } from "./ribbon";

/** Draws art in background threads, once, and keeps the result for the life of the page. */

interface Entry {
  promise: Promise<Blob>;
  blob?: Blob;
  url?: string;
}

const entries = new Map<string, Entry>();
const listeners = new Set<() => void>();
interface Job {
  art: Art;
  resolve: (blob: Blob) => void;
  reject: (error: Error) => void;
}

const waiting = new Map<number, Job>();
/** Undefined until first needed. Empty when this browser has to draw on the page itself. */
let workers: Worker[] | undefined;
let nextId = 0;

function startWorker(): Worker {
  const worker = new Worker(new URL("./art.worker.ts", import.meta.url), { type: "module" });
  worker.addEventListener("message", (event: MessageEvent<ArtReply>) => {
    const reply = event.data;
    const job = waiting.get(reply.id);
    if (!job) return;
    waiting.delete(reply.id);
    if ("blob" in reply) job.resolve(reply.blob);
    else job.reject(new Error(reply.error));
  });
  worker.addEventListener("error", (event) => {
    // A thread could not start or crashed. Finish all jobs on the page instead.
    console.warn("Pattern thread stopped, drawing on the page instead:", event.message);
    for (const each of workers ?? []) each.terminate();
    workers = [];
    const jobs = [...waiting.values()];
    waiting.clear();
    for (const job of jobs) renderArt(job.art).then(job.resolve, job.reject);
  });
  return worker;
}

function getWorkers(): Worker[] {
  if (!workers) {
    const supported = typeof Worker !== "undefined" && typeof OffscreenCanvas !== "undefined";
    const count = supported ? Math.min(4, Math.max(1, navigator.hardwareConcurrency - 2)) : 0;
    workers = Array.from({ length: count }, startWorker);
  }
  return workers;
}

function draw(art: Art): Promise<Blob> {
  const threads = getWorkers();
  const id = nextId++;
  const thread = threads[id % Math.max(1, threads.length)];
  if (!thread) return renderArt(art);
  return new Promise((resolve, reject) => {
    waiting.set(id, { art, resolve, reject });
    thread.postMessage({ id, art } satisfies ArtRequest);
  });
}

const keyOf = (art: Art): string => JSON.stringify(art);

export function loadArt(art: Art): Promise<Blob> {
  const key = keyOf(art);
  const existing = entries.get(key);
  if (existing) return existing.promise;
  const entry: Entry = {
    promise: draw(art).then((blob) => {
      entry.blob = blob;
      entry.url = URL.createObjectURL(blob);
      for (const listener of listeners) listener();
      return blob;
    }),
  };
  entries.set(key, entry);
  // Allow another attempt later if drawing failed. Callers still see the rejection.
  entry.promise.catch(() => entries.delete(key));
  return entry.promise;
}

/** Finds the original data behind an object URL, for copying art into a self-contained SVG. */
export function blobForUrl(url: string): Blob | undefined {
  for (const entry of entries.values()) if (entry.url === url) return entry.blob;
  return undefined;
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** The art's URL, or undefined until it has been drawn. */
export function useArt(art: Art | undefined): string | undefined {
  const key = art ? keyOf(art) : "";
  return useSyncExternalStore(
    subscribe,
    () => entries.get(key)?.url,
    () => undefined,
  );
}

/** True once every piece of an envelope is drawn, so a bow never appears with a loop missing. */
export function useEnvelopeReady(theme: Theme): boolean {
  return useSyncExternalStore(
    subscribe,
    () => envelopeArt(theme).every((art) => entries.get(keyOf(art))?.url !== undefined),
    () => false,
  );
}

const RIBBON_PIECES: RibbonPiece[] = ["band", "tailLeft", "tailRight", "loopLeft", "loopRight", "knot"];

export function envelopeArt(theme: Theme): Art[] {
  const { closure } = theme;
  return [
    { kind: "grain" },
    { kind: "lining", pattern: theme.lining },
    ...(theme.outside ? [{ kind: "lining", pattern: theme.outside } as const] : []),
    ...(closure.kind === "bow"
      ? RIBBON_PIECES.map((piece) => ({ kind: "ribbon", piece, closure }) as const)
      : [{ kind: "seal", closure } as const]),
  ];
}

export const loadEnvelopeArt = (theme: Theme): Promise<Blob[]> => Promise.all(envelopeArt(theme).map(loadArt));

export const loadWall = (theme: Theme): Promise<Blob> => loadArt({ kind: "wall", pattern: theme.wall });
