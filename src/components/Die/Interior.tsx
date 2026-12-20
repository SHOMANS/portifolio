"use client";

import { memo, useEffect, useRef, useState, type RefObject } from "react";
import { PLACEMENT, type FaceNumber } from "@/lib/die";
import { Pips } from "../Pips";
import { Conjure } from "./Conjure";
import type { FaceSpec } from "./types";
import s from "./Die.module.css";

interface InteriorProps {
  faces: FaceSpec[];
  /** The face you are inside, from the moment its lid starts to open until it shuts. */
  inside: FaceNumber | null;
  /** Whose room to build: the face you are inside, or else the one toward you. */
  roomFace: FaceNumber;
  interiorRef: RefObject<HTMLDivElement | null>;
  /** The far wall, which takes focus when you step inside. */
  wallRef: RefObject<HTMLElement | null>;
  reducedMotion: boolean;
  onStepOut: () => void;
}

/**
 * The inside of the die: solid walls, the face's pips on the floor, and
 * its full story on the far wall. Always in the page, so search engines and
 * screen readers get the whole CV; shown only once you open a face.
 */
export const Interior = memo(function Interior({ faces, inside, roomFace, interiorRef, wallRef, reducedMotion, onStepOut }: InteriorProps) {
  const bodies = useRef<Partial<Record<FaceNumber, HTMLElement | null>>>({});
  const moreRef = useRef<HTMLButtonElement>(null);
  /** Whether the far wall has more to read below. */
  const [moreBelow, setMoreBelow] = useState(false);

  // Show the "more below" arrow while the far wall has more to read.
  useEffect(() => {
    if (!inside) return;
    const body = bodies.current[inside];
    if (!body) return;
    const header = body.previousElementSibling;
    const check = () => {
      const range = body.scrollHeight - body.clientHeight;
      const more = range - body.scrollTop > 12;
      const progress = range > 0 ? Math.max(0, Math.min(1, body.scrollTop / range)) : 0;
      if (header instanceof HTMLElement) header.style.setProperty("--read", String(progress));
      // Don't hide the arrow while it has focus: hand focus to the text it scrolled.
      if (!more && document.activeElement === moreRef.current) {
        body.focus({ preventScroll: true });
      }
      setMoreBelow(more);
    };
    body.addEventListener("scroll", check, { passive: true });
    // Fires once straight away, and again if the wall or its content resizes.
    const ro = new ResizeObserver(check);
    ro.observe(body);
    return () => {
      body.removeEventListener("scroll", check);
      ro.disconnect();
    };
  }, [inside]);

  const scrollDown = () => {
    const body = inside ? bodies.current[inside] : null;
    body?.scrollBy({ top: body.clientHeight * 0.7, behavior: reducedMotion ? "auto" : "smooth" });
  };

  const showMore = inside !== null && moreBelow;

  return (
    <div ref={interiorRef} className={s.interior} data-tone={PLACEMENT[roomFace].tone} hidden={!inside}>
      <div className={`${s.wall} ${s.wallLeft}`} aria-hidden="true" />
      <div className={`${s.wall} ${s.wallRight}`} aria-hidden="true" />
      <div className={`${s.wall} ${s.wallTop}`} aria-hidden="true" />
      <div className={`${s.wall} ${s.wallFloor}`} aria-hidden="true">
        <Pips n={roomFace} className={s.floorPips} />
      </div>
      <section
        ref={wallRef}
        className={`${s.wall} ${s.wallFar}`}
        role={inside ? "dialog" : undefined}
        aria-modal={inside ? "true" : undefined}
        aria-labelledby={inside ? `inside-title-${inside}` : undefined}
        tabIndex={-1}
      >
        {faces.map((f) => (
          <article key={f.n} className={s.insideArticle} hidden={f.n !== roomFace}>
            <header className={s.insideHead}>
              <Pips n={f.n} className={s.insidePips} engraved />
              <h2 id={`inside-title-${f.n}`} className={s.insideTitle}>
                <Conjure text={f.insideTitle ?? f.title ?? f.label} />
              </h2>
              <button type="button" className={s.close} onClick={onStepOut}>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M20 12H4m7-7-7 7 7 7" />
                </svg>
                Step out
              </button>
            </header>
            <div
              className={s.insideBody}
              ref={(el) => {
                bodies.current[f.n] = el;
              }}
              // Focusable so the keyboard can scroll it.
              tabIndex={0}
              role="region"
              aria-labelledby={`inside-title-${f.n}`}
            >
              {f.inside}
            </div>
          </article>
        ))}
        <button
          ref={moreRef}
          type="button"
          className={s.moreBelow}
          data-visible={showMore ? "" : undefined}
          inert={!showMore}
          aria-label="Scroll down for more"
          onClick={scrollDown}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M6 7l6 6 6-6M6 13l6 6 6-6" />
          </svg>
        </button>
      </section>
    </div>
  );
});
