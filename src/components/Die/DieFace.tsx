"use client";

import { memo, type CSSProperties } from "react";
import { PLACEMENT, type FaceNumber } from "@/lib/die";
import { LAYOUT } from "../Pips";
import { Conjure } from "./Conjure";
import type { Arrival, FaceSpec } from "./types";
import s from "./Die.module.css";

interface DieFaceProps {
  face: FaceSpec;
  /** Only the face toward you, while you are outside the die, can be used. */
  usable: boolean;
  /** Set when this face has just turned to you. */
  arrival?: Arrival;
  /** Hands the face's element to the die, which places and lights it. */
  register: (n: FaceNumber, el: HTMLElement | null) => void;
  onOpen: (n: FaceNumber) => void;
  onTurn: (n: FaceNumber) => void;
}

/**
 * One face of the die: its heading, summary and buttons, under its light
 * layers. Memoised: the die re-renders on every turn, but a face only needs
 * to when it becomes usable or its text arrives.
 */
export const DieFace = memo(function DieFace({ face, usable, arrival, register, onOpen, onTurn }: DieFaceProps) {
  const { n, title, turnTo } = face;
  return (
    <section
      ref={(el) => register(n, el)}
      className={s.face}
      data-tone={PLACEMENT[n].tone}
      style={{ "--place": PLACEMENT[n].css } as CSSProperties}
      aria-label={`${face.label}, face ${n} of 6`}
      data-arrived={arrival}
      inert={!usable}
      onClick={(e) => {
        // Like the first version: click a face to open it.
        if ((e.target as Element).closest("a, button")) return;
        onOpen(n);
      }}
    >
      <span className={s.gloss} aria-hidden="true" />
      <span className={s.rim} aria-hidden="true" />
      <div className={s.faceInner}>
        <div className={s.faceHead}>
          {title && (
            <h2 className={s.faceTitle}>
              <Conjure text={title} />
            </h2>
          )}
          <span className={s.facePips} aria-hidden="true" />
        </div>
        <div className={s.faceBody}>{face.summary}</div>
        <div className={s.actions}>
          <button type="button" className={s.more} data-open="" onClick={() => onOpen(n)}>
            Look inside
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M3 12h17m-7-7 7 7-7 7" />
            </svg>
          </button>
          {turnTo && (
            <button
              type="button"
              className={s.secondaryAction}
              onClick={() => onTurn(turnTo.face)}
            >
              {turnTo.label}
            </button>
          )}
        </div>
      </div>
      <span className={s.dots} aria-hidden="true">
        {LAYOUT[n].map(([x, y]) => (
          <span key={`${x}-${y}`} style={{ left: `${(x / 30) * 100}%`, top: `${(y / 30) * 100}%` }} />
        ))}
      </span>
      <span className={s.shade} aria-hidden="true" />
    </section>
  );
});
