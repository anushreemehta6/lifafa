"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";
import { useMotionSettings } from "@/components/lifafa/motion-settings";
import { loadArt, loadEnvelopeArt, loadWall } from "@/lib/patterns/art";
import { DEFAULT_THEME, THEME_LIST, THEMES, type Theme, type ThemeId } from "@/lib/themes";
import { Wallpaper, type WallLayer } from "./Wallpaper";

const TURN_AWAY_MS = 240;
const TURN_BACK_MS = 480;

export type SwitchPhase = "idle" | "out" | "in";

export interface Point {
  x: number;
  y: number;
}

interface ThemeSwitch {
  /** The theme the visitor picked last. Changes at once. */
  selected: ThemeId;
  /** The theme the page is wearing. Changes while the envelope is edge-on. */
  shown: ThemeId;
  phase: SwitchPhase;
  /** Changes the whole site. The wallpaper opens as a circle from `from`. */
  select: (id: ThemeId, from: Point) => void;
}

const ThemeContext = createContext<ThemeSwitch | null>(null);

export function useTheme(): ThemeSwitch {
  const value = useContext(ThemeContext);
  if (!value) throw new Error("useTheme needs a ThemeProvider above it");
  return value;
}

async function loadFont(theme: Theme): Promise<void> {
  const family = getComputedStyle(document.documentElement).getPropertyValue(`--font-${theme.font.face}`);
  await document.fonts.load(`${theme.font.weight} 40px ${family}`);
}

const loadTheme = (theme: Theme): Promise<unknown> =>
  Promise.all([loadWall(theme), loadEnvelopeArt(theme), loadFont(theme)]);

const styleFor = (theme: Theme): CSSProperties =>
  ({
    "--bar": theme.colors.bar,
    "--ink": theme.colors.ink,
    "--button": theme.colors.button,
    "--button-ink": theme.colors.buttonInk,
    "--display": `var(--font-${theme.font.face})`,
    "--display-weight": theme.font.weight,
    "--display-size": theme.font.headline,
  }) as CSSProperties;

export function ThemeProvider({ initial = DEFAULT_THEME, children }: { initial?: ThemeId; children: ReactNode }) {
  const { reduced } = useMotionSettings();
  const [selected, setSelected] = useState<ThemeId>(initial);
  const [shown, setShown] = useState<ThemeId>(initial);
  const [phase, setPhase] = useState<SwitchPhase>("idle");
  const [layers, setLayers] = useState<WallLayer[]>([{ key: 0, theme: initial, from: null }]);
  const wanted = useRef<ThemeId>(initial);
  const committed = useRef<ThemeId>(initial);
  const turning = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const nextKey = useRef(1);

  const select = useCallback(
    (id: ThemeId, from: Point) => {
      if (id === wanted.current) return;
      wanted.current = id;
      setSelected(id);
      const commit = (): void => {
        // Only the last theme asked for is ever put on. Late arrivals are dropped here.
        if (wanted.current !== id || committed.current === id) return;
        committed.current = id;
        const layer: WallLayer = { key: nextKey.current++, theme: id, from: reduced ? null : from };
        setLayers((current) => (reduced ? [layer] : [...current, layer]));
        if (reduced) {
          setShown(id);
          return;
        }
        // Already turning away: the timer below will pick up the newest theme.
        if (turning.current) return;
        turning.current = true;
        clearTimeout(timer.current);
        setPhase("out");
        timer.current = setTimeout(() => {
          turning.current = false;
          setShown(committed.current);
          setPhase("in");
          timer.current = setTimeout(() => setPhase("idle"), TURN_BACK_MS + 300);
        }, TURN_AWAY_MS);
      };
      loadTheme(THEMES[id]).then(commit, (error: unknown) => {
        console.error(`Could not load the ${id} theme:`, error);
        // Its colours and paper still work without the drawings, so do not leave the page half changed.
        commit();
      });
    },
    [reduced],
  );

  useEffect(() => () => clearTimeout(timer.current), []);

  // Once this page is ready, prepare the other themes one at a time so switching is instant.
  useEffect(() => {
    let stopped = false;
    const prepare = async (): Promise<void> => {
      await loadTheme(THEMES[initial]);
      for (const theme of THEME_LIST) {
        if (stopped) return;
        await loadArt({ kind: "thumbnail", pattern: theme.wall });
      }
      for (const theme of THEME_LIST) {
        if (stopped) return;
        await loadTheme(theme);
      }
    };
    prepare().catch((error: unknown) => console.error("Could not prepare every theme:", error));
    return () => {
      stopped = true;
    };
  }, [initial]);

  // When a circle has finished opening, everything beneath it is hidden and can go.
  const settle = useCallback((key: number) => {
    setLayers((current) => {
      const index = current.findIndex((layer) => layer.key === key);
      return index > 0 ? current.slice(index) : current;
    });
  }, []);

  const value = useMemo(() => ({ selected, shown, phase, select }), [selected, shown, phase, select]);
  return (
    <ThemeContext value={value}>
      <div className="site" data-theme={shown} data-calm={reduced} style={styleFor(THEMES[shown])}>
        <Wallpaper layers={layers} onOpened={settle} />
        {children}
      </div>
    </ThemeContext>
  );
}
