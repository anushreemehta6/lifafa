"use client";

import { motion, useTransform, type MotionValue } from "motion/react";
import { useArt } from "@/lib/patterns/art";
import { LETTER_PAPER, type Theme } from "@/lib/themes";

/** Shows part of an amount such as "$1.50", keeping its symbol and number of decimals. For display only. */
export function countUp(amount: string, progress: number): string {
  const match = /^(\D*)(\d+)(?:\.(\d+))?(.*)$/.exec(amount);
  if (!match || progress >= 1) return amount;
  const [, before = "", whole = "0", fraction = "", after = ""] = match;
  const units = Math.round(Number(whole + fraction) * progress).toString().padStart(fraction.length + 1, "0");
  const point = units.length - fraction.length;
  return `${before}${units.slice(0, point)}${fraction ? `.${units.slice(point)}` : ""}${after}`;
}

interface LetterProps {
  theme: Theme;
  amount?: string;
  message?: string;
  from?: string;
  count: MotionValue<number>;
  /** 1 once the letter is out of the envelope. The words would look cut off before that. */
  out: MotionValue<number>;
}

export function Letter({ theme, amount, message, from, count, out }: LetterProps) {
  const border = useArt({ kind: "lining", pattern: theme.lining });
  const grain = useArt({ kind: "grain" });
  const counted = useTransform(() => (amount ? countUp(amount, count.get()) : ""));
  const amountOpacity = useTransform(() => Math.min(1, count.get() * 6));
  return (
    <div className="lf-letter" style={{ backgroundColor: theme.paper, backgroundImage: border && `url(${border})` }}>
      <div
        className="lf-letter-page"
        style={{ backgroundColor: LETTER_PAPER, backgroundImage: grain && `url(${grain})`, color: theme.colors.letterInk }}
      >
        <p
          className="lf-greeting"
          style={{
            fontFamily: `var(--font-${theme.font.face})`,
            fontWeight: theme.font.weight,
            fontSize: `${theme.font.letter * 0.86}em`,
          }}
        >
          {theme.greeting}
        </p>
        {amount && (
          <>
            <span className="sr-only">{amount}</span>
            <motion.p
              aria-hidden
              className="lf-amount"
              style={{ fontFamily: `var(--font-${theme.font.face})`, fontWeight: theme.font.weight, opacity: amountOpacity }}
            >
              {counted}
            </motion.p>
          </>
        )}
        <motion.div className="lf-words" style={{ opacity: out }}>
          {message && <p>{message}</p>}
          {from && <p className="lf-from">from {from}</p>}
        </motion.div>
      </div>
    </div>
  );
}
