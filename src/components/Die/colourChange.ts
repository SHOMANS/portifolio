import { fromAxisAngle, multiply, type Vec3 } from "@/lib/quaternion";
import { THEMES, type ThemeId } from "@/lib/themes";
import { clamp, easeInOut } from "./motion";

/*
 * Picking a colour (pickTheme in Die.tsx): the die winds up into two full
 * turns. At top speed it flares with light and bursts into the new colours,
 * which sweep out from it across the sky in a widening ring. Then it lands
 * back on its face.
 *
 * The page changes colour the moment you pick, while the die is still at rest,
 * hidden under a still picture of the old colours (writeTheme in themes.ts).
 * The die keeps its old colours until the burst, which then has almost no
 * work to do, so the spin never stutters at full speed.
 */

export const SPIN_MS = 1500;
const SPIN_TURNS = Math.PI * 4;
const SPIN_AXIS: Vec3 = [0.22, 1, 0.12];
/** How far back the die dips while it spins, in die sizes. */
const DIP = 0.45;
/** When the die bursts into its new colours, as a fraction of the spin. */
export const BURST_AT = 0.42;
/** How long the wind-up lasts, up to the burst, in seconds (for its sound). */
export const WIND_UP_S = (BURST_AT * SPIN_MS) / 1000;
/**
 * The flare, in the new colour, peaks right at the burst and covers the die,
 * so the moment it changes colour (a full repaint, slow on some phones) is
 * hidden in the flash.
 */
const FLARE_MS = 720;
const FLARE_PEAK = 0.32;
export const FLARE_AT = BURST_AT - (FLARE_MS * FLARE_PEAK) / SPIN_MS;
/** How long the new colours take to reach the corners of the screen. */
export const SWEEP_MS = 1000;
export const SWEEP_EASE = "cubic-bezier(0.45, 0, 0.15, 1)";

/** A colour change in progress. */
export interface ColourChange {
  start: number;
  /** The colour to burst into; a pick during the wind-up replaces it. */
  theme: ThemeId;
  flared: boolean;
  burst: boolean;
  /** The page has its new colours already, under the sweep; the burst only frees the die. */
  swept: boolean;
  /** A pick after the burst, played once this one lands. */
  next: ThemeId | null;
}

export const colourChange = (theme: ThemeId, start = performance.now()): ColourChange => ({
  start,
  theme,
  flared: false,
  burst: false,
  swept: false,
  next: null,
});

/** The spin and dip at t (0 to 1): two turns, and a little rock as it lands, like the fly-in. */
export function spinPose(t: number, size: number) {
  let spin = fromAxisAngle(SPIN_AXIS, SPIN_TURNS * easeInOut(t));
  const landing = clamp((t - 0.8) / 0.2, 0, 1);
  if (landing > 0) {
    const rock = 0.09 * Math.sin(landing * Math.PI * 2) * (1 - landing) ** 1.5;
    spin = multiply(fromAxisAngle([1, 0, 0.3], rock), spin);
  }
  return { spin, dip: -size * DIP * Math.sin(Math.PI * t) ** 2 };
}

/** The die's centre on screen, and how far a sweep from there must reach. */
export function sweepFrom(rig: HTMLElement | null) {
  const box = rig?.getBoundingClientRect();
  const x = box ? box.left + box.width / 2 : window.innerWidth / 2;
  const y = box ? box.top + box.height / 2 : window.innerHeight / 2;
  // Far enough to reach the furthest corner of the screen.
  const reach = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y));
  return { x, y, reach };
}

/** The flare bursts in the new theme's accent, whatever the die still shows. */
export function tintFlare(flare: HTMLElement | null, theme: ThemeId) {
  const accent = THEMES.find((t) => t.id === theme)?.swatch.pip;
  if (accent) flare?.style.setProperty("--flare", accent);
}

/** A flash of light over the die, peaking at the burst. */
export function flare(el: HTMLElement | null) {
  el?.animate(
    [
      { opacity: 0, transform: "scale(0.45)" },
      { opacity: 1, transform: "scale(1)", offset: FLARE_PEAK },
      { opacity: 0, transform: "scale(1.8)" },
    ],
    { duration: FLARE_MS, easing: "ease-out" },
  );
}

/**
 * The glowing ring at the edge of the sweep: full size from the start, just
 * inside the edge of the new colours, and scaled up from nothing so the
 * compositor does the work.
 */
export function sendRing(ring: HTMLElement | null, { x, y, reach }: { x: number; y: number; reach: number }) {
  if (!ring) return;
  const across = `${(reach * 2 - 8).toFixed(0)}px`;
  Object.assign(ring.style, { left: `${x}px`, top: `${y}px`, width: across, height: across });
  ring.animate(
    [
      { scale: 0, opacity: 1 },
      { opacity: 1, offset: 0.7 },
      { scale: 1, opacity: 0 },
    ],
    { duration: SWEEP_MS, easing: SWEEP_EASE },
  );
}
