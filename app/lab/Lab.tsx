"use client";

import { useMemo, useState } from "react";
import { MotionSettingsContext, useMotionSettings } from "@/components/lifafa/motion-settings";
import { SendOff } from "@/components/lifafa/SendOff";
import { JOURNEY_STEPS, SwapJourney } from "@/components/lifafa/SwapJourney";
import { LIFAFA_STATES, type LifafaProps, type LifafaState } from "@/components/lifafa/types";
import { FlipHeadline } from "@/components/theme/FlipHeadline";
import { ThemedLifafa } from "@/components/theme/ThemedLifafa";
import { ThemePicker } from "@/components/theme/ThemePicker";
import { ThemeProvider, useTheme } from "@/components/theme/ThemeProvider";
import "./lab.css";

/** After a moving state, the state a real screen would go to next. */
const FOLLOWS: Partial<Record<LifafaState, LifafaState>> = { folding: "open", opening: "claimed" };

const PLAY: LifafaState[] = ["folding", "filled", "sealed", "opening"];

interface ControlsProps {
  speed: number;
  setSpeed: (speed: number) => void;
  setReduced: (reduced: boolean) => void;
}

function Stage({ speed, setSpeed, setReduced }: ControlsProps) {
  const { shown } = useTheme();
  const { reduced } = useMotionSettings();
  const [state, setState] = useState<LifafaState>("sealed");
  const [settled, setSettled] = useState<LifafaState | null>(null);
  const [queue, setQueue] = useState<LifafaState[]>([]);
  const [size, setSize] = useState<NonNullable<LifafaProps["size"]>>("hero");
  const [sent, setSent] = useState(false);
  const [step, setStep] = useState<0 | 1 | 2 | null>(null);
  const [panel, setPanel] = useState(true);

  const go = (next: LifafaState): void => {
    setSettled(null);
    setState(next);
  };
  const arrived = (done: LifafaState): void => {
    const [next, ...rest] = queue;
    if (next) {
      setQueue(rest);
      go(next);
      return;
    }
    const follow = FOLLOWS[done];
    if (follow) go(follow);
    else setSettled(done);
  };
  const choose = (next: LifafaState): void => {
    setQueue([]);
    if (next !== state) go(next);
  };

  return (
    <div className="lab">
      <header className="lab-header">
        <span className="display lab-tag text-[25px] leading-tight">Lifafa</span>
        <button type="button" className="lab-tag font-medium" aria-expanded={panel} onClick={() => setPanel(!panel)}>
          {panel ? "Hide controls" : "Show controls"}
        </button>
      </header>

      {panel && (
        <section className="lab-panel" aria-label="Lab controls">
          <div className="lab-states" role="group" aria-label="Envelope state">
            {LIFAFA_STATES.map((name) => (
              <button key={name} type="button" className="lab-state" aria-pressed={state === name} onClick={() => choose(name)}>
                {name}
              </button>
            ))}
          </div>
          <div className="lab-row">
            <button
              type="button"
              className="lab-state"
              onClick={() => {
                setSent(false);
                setQueue(PLAY);
                go("flat");
                // Already flat: nothing will arrive, so start the queue here.
                if (state === "flat") {
                  setQueue(PLAY.slice(1));
                  go("folding");
                }
              }}
            >
              Play all
            </button>
            <button type="button" className="lab-state" aria-pressed={sent} onClick={() => setSent(!sent)}>
              {sent ? "Bring back" : "Share"}
            </button>
            <button
              type="button"
              className="lab-state"
              aria-pressed={step !== null}
              onClick={() => setStep(step === null ? 0 : step === 0 ? 1 : step === 1 ? 2 : null)}
            >
              {step === null ? "Swap wait" : step === 2 ? "Hide swap" : `Next: ${JOURNEY_STEPS[step + 1]}`}
            </button>
          </div>
          <label className="lab-field">
            Speed <output>{speed.toFixed(2)}x</output>
            <input type="range" min="0.1" max="3" step="0.05" value={speed} onChange={(e) => setSpeed(Number(e.target.value))} />
          </label>
          <div className="lab-row">
            <label className="flex items-center gap-2">
              <input type="checkbox" checked={reduced} onChange={(e) => setReduced(e.target.checked)} />
              Reduced motion
            </label>
            <label className="ml-auto flex items-center gap-2">
              Size
              <select
                className="border border-ink/40 bg-bar px-1 py-0.5"
                value={size}
                onChange={(e) => setSize(e.target.value === "sm" ? "sm" : e.target.value === "md" ? "md" : "hero")}
              >
                <option value="sm">sm</option>
                <option value="md">md</option>
                <option value="hero">hero</option>
              </select>
            </label>
          </div>
        </section>
      )}

      <main className="lab-main" data-settled={settled ?? ""}>
        <SendOff sent={sent}>
          <ThemedLifafa
            state={state}
            size={size}
            amount="$25"
            message="Dinner is on me tonight"
            from="Anu"
            onStateComplete={arrived}
          />
        </SendOff>
      </main>

      <footer className="lab-footer">
        {step !== null && (
          <div className="lab-journey">
            <SwapJourney theme={shown} step={step} simulated />
          </div>
        )}
        <div className="lab-copy">
          <FlipHeadline className="lab-headline" />
          <p>Development page. Sample money only.</p>
        </div>
        <ThemePicker className="lab-picker" />
      </footer>
    </div>
  );
}

export function Lab() {
  const [speed, setSpeed] = useState(1);
  const [reduced, setReduced] = useState<boolean | undefined>(undefined);
  const settings = useMemo(() => ({ speed, reduced }), [speed, reduced]);
  return (
    <MotionSettingsContext value={settings}>
      <ThemeProvider>
        <Stage speed={speed} setSpeed={setSpeed} setReduced={setReduced} />
      </ThemeProvider>
    </MotionSettingsContext>
  );
}
