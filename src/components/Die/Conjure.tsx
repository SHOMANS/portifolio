import type { CSSProperties, ReactNode } from "react";
import s from "./Die.module.css";

/**
 * Text whose letters condense out of a glow one after another when their
 * face arrives or you step inside (see "Text that conjures itself" in
 * Die.module.css). Each letter is an inline span, so kerning, line breaks
 * and the text itself, as read by search engines and screen readers, are
 * unchanged.
 *
 * `from` continues the count from text before it, such as a first name.
 */
export function Conjure({ text, from = 0 }: { text: string; from?: number }) {
  const nodes: ReactNode[] = [];
  let i = from;
  for (const [k, ch] of [...text].entries()) {
    if (ch === " ") {
      nodes.push(" ");
      continue;
    }
    nodes.push(
      <span key={k} className={s.letter} style={{ "--i": i } as CSSProperties}>
        {ch}
      </span>,
    );
    i += 1;
  }
  return <>{nodes}</>;
}
