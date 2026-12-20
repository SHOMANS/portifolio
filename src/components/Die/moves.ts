import { fromAxisAngle, multiply, rotX, rotY, slerp, type Quat } from "@/lib/quaternion";
import { BEVEL } from "./geometry";
import { clamp, easeInOut, easeOutCubic, spring } from "./motion";

/**
 * The die's moves, as pure functions of how far through they are (t, 0 to 1).
 * The frame loop in Die.tsx runs them and paints the result.
 */

/* ---------- turning to a face ---------- */

export interface Turn {
  from: Quat;
  to: Quat;
  /** Where it was along the line of sight when the turn began, in pixels. */
  z0: number;
  start: number;
  duration: number;
  /** How far it pulls back mid-turn, in pixels. */
  pull: number;
  /** Settling back after a drag: a softer knock when it lands. */
  soft: boolean;
  /** Whether it has reached its face yet (when the knock sounds). */
  landed: boolean;
}

/** When a turn first reaches its face (see spring in motion.ts). */
export const LANDS_AT = 0.53;

/** A die tips onto its face and rocks a little before it settles. */
export function turnPose(m: Turn, t: number) {
  if (t >= 1) return { q: m.to, z: 0 };
  return {
    q: slerp(m.from, m.to, spring(t)),
    z: m.z0 * (1 - easeOutCubic(t)) - m.pull * Math.sin(Math.PI * Math.min(1, t / 0.8)),
  };
}

/** A turn from one orientation to another: longer for a bigger turn. */
export function turnBetween(from: Quat, to: Quat, z0: number, size: number, angle: number, settle: boolean): Turn {
  return {
    from,
    to,
    z0,
    start: performance.now(),
    duration: settle ? 290 + angle * 190 : 390 + angle * 215,
    pull: settle ? 0 : size * 0.42 * Math.min(1, angle / (Math.PI / 2)),
    soft: settle,
    landed: false,
  };
}

/* ---------- between the welcome pose and a readable face ---------- */

export interface FlyIn {
  start: number;
  /** Offset of the crystal's centre from the rig, in screen pixels. */
  dx: number;
  dy: number;
  scale: number;
  to: Quat;
  /** If returning home mid-turn, preserve the starting depth as well. */
  returning?: { z: number };
}

export const FLY_IN_MS = 1400;
export const FLY_IN_LANDS_S = FLY_IN_MS * 0.83 / 1000;

// Show five at the front, one at the right, and three on top.
// All three are live portfolio faces, even on the welcome page.
export const CRYSTAL = multiply(fromAxisAngle([0, 0, 1], 0.11), multiply(rotX(-25), rotY(57)));

/** Measure the untransformed scene centre, never the already moving rig. */
export function startFlight(art: DOMRect, scene: DOMRect, size: number, to: Quat): FlyIn {
  return {
    start: performance.now(),
    dx: art.left + art.width / 2 - scene.left - scene.width / 2,
    dy: art.top + art.height / 2 - scene.top - scene.height / 2,
    scale: art.width * 0.94 / (size * 1.34),
    to,
  };
}

export function flyInPose(i: FlyIn, t: number) {
  const progress = (start: number, end: number) => easeInOut(clamp((t - start) / (end - start), 0, 1));
  const travel = progress(0, 0.76);
  const turn = spring(progress(0.04, 1) ** 0.58, 0.8);
  const grow = 0.24 * travel + 0.76 * progress(0.3, 0.95);
  return {
    x: i.dx * (1 - travel),
    y: i.dy * (1 - travel) - Math.sin(travel * Math.PI) * 0.09 * Math.abs(i.dx),
    scale: i.scale + (1 - i.scale) * grow,
    glass: 1 - progress(0.47, 0.94),
    pips: progress(0.44, 0.86),
    text: progress(0.64, 0.92),
    q: slerp(CRYSTAL, i.to, turn),
  };
}

/* ---------- opening a face and flying inside ---------- */

/** Lens outside the die, as a multiple of its size. Must match `.rig` in the CSS. */
export const OUTSIDE_LENS = 3.4;
/** Lens once you are standing inside: wide, so the walls wrap around you. */
const INSIDE_LENS = 0.7;
/** Half the die's depth, as a fraction of the face size: flat face plus rounded edge. */
export const HALF_DEPTH = 0.5 + BEVEL;
/** The lid swings forward on its bottom hinge, as in the first version of this site. */
const LID_OPEN_DEG = -96;
export const OPEN_MS = 1230;
export const CLOSE_MS = 930;

/**
 * The lid and the camera for an openness between 0 (shut, outside) and 1
 * (lid open, standing inside facing the far wall).
 *
 * The camera dollies in while the lens widens: the distance to the far wall
 * and the lens both ease geometrically, and the camera position follows from
 * them. At 1 the far wall sits exactly on the screen plane, so its text is
 * drawn at its true size and stays sharp.
 *
 * `lens` and `ahead` (how far the camera has moved in) are in die sizes.
 */
export function cameraFor(p: number) {
  const smooth = (t: number) => t * t * (3 - 2 * t);
  const lidDeg = LID_OPEN_DEG * smooth(clamp(p / 0.43, 0, 1));
  const u = smooth(clamp((p - 0.24) / 0.76, 0, 1));
  const lens = OUTSIDE_LENS ** (1 - u) * INSIDE_LENS ** u;
  const toFarWall = (OUTSIDE_LENS + HALF_DEPTH + 0.5) ** (1 - u) * INSIDE_LENS ** u;
  // The square opening is one die size closer to the eye than the back wall.
  // Once the eye crosses it, the aperture extends beyond the whole viewport.
  const aperture = lens / Math.max(0.01, toFarWall - 1);
  return { lidDeg, lens, ahead: lens + HALF_DEPTH + 0.5 - toFarWall, aperture, warp: 1 + 0.9 * u };
}

/* ---------- leaning toward the mouse ---------- */

/** How far the die leans toward the mouse, and how soon it settles back flat. */
export const TILT_DEG = 4.5;
const TILT_RELAX_MS = 1400;

export interface Lean {
  /** Current lean, and where it is heading, in degrees. */
  x: number;
  y: number;
  tx: number;
  ty: number;
  lastMove: number;
  lastFrame: number;
}

/**
 * Ease the lean toward the mouse, and flat once the mouse has rested
 * (unless `hold`). Returns whether it is still moving or leaning.
 */
export function stepLean(l: Lean, now: number, dt: number, hold: boolean) {
  if (now - l.lastMove > TILT_RELAX_MS && !hold) {
    l.tx = 0;
    l.ty = 0;
  }
  const follow = 1 - Math.exp(-dt / 140);
  l.x += (l.tx - l.x) * follow;
  l.y += (l.ty - l.y) * follow;
  // Stop once the remaining tilt is a fraction of a pixel.
  if (Math.abs(l.x - l.tx) < 0.02 && Math.abs(l.y - l.ty) < 0.02) {
    l.x = l.tx;
    l.y = l.ty;
  }
  return l.x !== l.tx || l.y !== l.ty || l.tx !== 0 || l.ty !== 0;
}
