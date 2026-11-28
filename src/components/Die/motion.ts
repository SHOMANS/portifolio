/** Easing curves for the die. All take t in 0..1. */

export const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

export const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);

export const easeOutCubic = (t: number) => 1 - (1 - t) ** 3;

/** Eases out with a small overshoot, so a swing goes slightly past and settles. */
export const easeOutBack = (t: number) => 1 + 2.2 * (t - 1) ** 3 + 1.2 * (t - 1) ** 2;

/**
 * A damped spring's step response: starts gently, rocks a little past the
 * target and settles, like a die tipping onto a face. Exactly 1 at t = 1.
 *
 * `damping` below 1 sets how much it rocks: 0.72 overshoots by about 4%,
 * 0.5 by about 16%.
 */
export function spring(t: number, damping = 0.72, stiffness = 6.5): number {
  if (t <= 0) return 0;
  if (t >= 1) return 1;
  const z = damping;
  const w = stiffness;
  const wd = w * Math.sqrt(1 - z * z);
  const raw = 1 - Math.exp(-z * w * t) * (Math.cos(wd * t) + (z / Math.sqrt(1 - z * z)) * Math.sin(wd * t));
  // Blend the last stretch onto 1 so the die lands exactly on its face.
  const end = 1 - Math.exp(-z * w) * (Math.cos(wd) + (z / Math.sqrt(1 - z * z)) * Math.sin(wd));
  return raw + (1 - end) * t ** 4;
}
