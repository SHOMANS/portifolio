"use client";

import { useSyncExternalStore, type CSSProperties } from "react";
import { FACE_NUMBERS, neighbour, type Direction, type FaceNumber } from "@/lib/die";
import { SOUND_BY_DEFAULT, setSound, soundOn, subscribeSound } from "@/lib/sound";
import { SHOW_THEME_PICKER, THEMES, type ThemeId } from "@/lib/themes";
import { Pips } from "../Pips";
import type { Labels } from "./types";
import s from "./Controls.module.css";

/*
 * The controls around the die. They are plain views: the die decides what
 * happens. `interactive` is false before the die arrives and while you are
 * inside it, when they fade away.
 */

/** Your name (back to the intro), sound on or off, and the colour picker. The die animates a new colour. */
export function TopBar({
  active,
  theme,
  interactive,
  onHome,
  onPickTheme,
}: {
  active: FaceNumber;
  theme: ThemeId;
  interactive: boolean;
  onHome: () => void;
  onPickTheme: (id: ThemeId) => void;
}) {
  const atHome = active === 1;
  return (
    <header className={`${s.topbar} ${s.chrome}`}>
      <button
        type="button"
        className={s.wordmark}
        onClick={onHome}
        inert={!interactive || atHome}
        data-hidden={atHome ? "" : undefined}
      >
        Mohammed Shoman
      </button>

      <div className={s.tools} inert={!interactive}>
        <SoundToggle />
        {SHOW_THEME_PICKER && (
          <div className={s.themes} role="group" aria-label="Die colour">
            {THEMES.map((t) => (
              <button
                key={t.id}
                type="button"
                className={s.swatch}
                aria-label={t.label}
                aria-pressed={theme === t.id}
                title={t.label}
                onClick={() => onPickTheme(t.id)}
                style={{ "--swatch-face": t.swatch.face, "--swatch-pip": t.swatch.pip } as CSSProperties}
              >
                <span className={s.swatchPip} />
              </button>
            ))}
          </div>
        )}
      </div>
    </header>
  );
}

/** Sound on or off, remembered for next time (src/lib/sound.ts). */
function SoundToggle() {
  const on = useSyncExternalStore(subscribeSound, soundOn, () => SOUND_BY_DEFAULT);
  return (
    <button
      type="button"
      className={s.sound}
      aria-label="Sound"
      aria-pressed={on}
      title={on ? "Sound on" : "Sound off"}
      onClick={() => setSound(!on)}
    >
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M4 9.5h3.2L12 5.5v13l-4.8-4H4z" />
        {on ? <path d="M15.5 9a4.2 4.2 0 0 1 0 6M18.3 6.3a8 8 0 0 1 0 11.4" /> : <path d="M16 9.5l5 5M21 9.5l-5 5" />}
      </svg>
    </button>
  );
}

const ARROWS: { dir: Direction; className: string; path: string }[] = [
  { dir: "up", className: s.up, path: "M6 15l6-6 6 6" },
  { dir: "right", className: s.right, path: "M9 6l6 6-6 6" },
  { dir: "down", className: s.down, path: "M6 9l6 6 6-6" },
  { dir: "left", className: s.left, path: "M15 6l-6 6 6 6" },
];

/** An arrow on each side of the die, naming the face it turns to. */
export function TurnArrows({
  active,
  labels,
  interactive,
  onTurn,
}: {
  active: FaceNumber;
  labels: Labels;
  interactive: boolean;
  onTurn: (n: FaceNumber) => void;
}) {
  return ARROWS.map(({ dir, className, path }) => {
    const to = neighbour(active, dir);
    return (
      <button
        key={dir}
        type="button"
        className={`${s.arrow} ${className} ${s.chrome}`}
        onClick={() => onTurn(to)}
        aria-label={`Turn ${dir} to ${labels[to]}`}
        inert={!interactive}
        // Clicking an arrow should not start dragging the die.
        data-nodrag=""
      >
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path
            d={path}
            fill="none"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
        <span className={s.arrowLabel}>{labels[to]}</span>
      </button>
    );
  });
}

/** The six faces as buttons, and a hint that fades once you have moved the die. */
export function Dock({
  active,
  labels,
  interactive,
  moved,
  onGo,
}: {
  active: FaceNumber;
  labels: Labels;
  interactive: boolean;
  moved: boolean;
  onGo: (n: FaceNumber) => void;
}) {
  return (
    <footer className={`${s.dockbar} ${s.chrome}`} inert={!interactive}>
      <nav aria-label="Faces of the die">
        <ul className={s.dock}>
          {FACE_NUMBERS.map((n) => (
            <li key={n}>
              <button
                type="button"
                className={s.dockBtn}
                onClick={() => onGo(n)}
                aria-current={active === n ? "true" : undefined}
              >
                <Pips n={n} className={s.dockPips} />
                <span className={s.dockLabel}>{labels[n]}</span>
              </button>
            </li>
          ))}
        </ul>
      </nav>
      <p className={s.hint} data-hidden={moved ? "" : undefined}>
        <span className={s.hintPointer}>Drag to turn the die. Click a face to look inside.</span>
        <span className={s.hintTouch}>Swipe to turn the die. Tap a face to look inside.</span>
      </p>
    </footer>
  );
}
