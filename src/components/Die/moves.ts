import { IDENTITY, fromAxisAngle, multiply, slerp, type Quat, type Vec3 } from "@/lib/quaternion";
import { BEVEL } from "./geometry";
import { clamp, easeInOut, easeOutBack, easeOutCubic, spring } from "./motion";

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
    duration: settle ? 420 + angle * 320 : 520 + angle * 330,
    pull: settle ? 0 : size * 0.55 * Math.min(1, angle / (Math.PI / 2)),
    soft: settle,
    landed: false,
  };
}

/* ---------- flying in from deep space ---------- */

export interface FlyIn {
  start: number;
  duration: number;
  /** How far away it starts, in pixels. */
  distance: number;
  axis: Vec3;
  /** How far it has tumbled when it starts, in radians. */
  turns: number;
}

export const FLY_IN_MS = 2600;
export const FLY_IN_AXIS: Vec3 = [0.55, 1, 0.3];
export const FLY_IN_TURNS = Math.PI * 5;
/** How far away the die starts, in die sizes. */
export const FLY_IN_DISTANCE = 18;
/** When it lands, in seconds, for the knock. */
export const FLY_IN_LANDS_S = 1.5;
/** How fast it tumbles while it waits far away on the Enter screen, in radians per millisecond. */
const WAIT_SPIN = 0.0006;

/** How far it has tumbled after waiting `waited` ms: where the fly-in then starts from. */
export function waitingTurns(waited: number) {
  return FLY_IN_TURNS + ((waited * WAIT_SPIN) % (Math.PI * 2));
}

/** Waiting far away for the visitor to enter: the fly-in's first moment, tumbling slowly. */
export function waitingPose(waited: number, size: number) {
  return { z: -size * FLY_IN_DISTANCE, spin: fromAxisAngle(FLY_IN_AXIS, waitingTurns(waited)), warp: 0 };
}

/** The tumble dies away as it closes in, then the die rocks once or twice as it lands. */
export function flyInPose(i: FlyIn, t: number) {
  if (t >= 1) return { z: 0, spin: IDENTITY, warp: 1 };
  const e = easeOutCubic(t);
  let spin = fromAxisAngle(i.axis, i.turns * (1 - e) ** 2);
  const landing = clamp((t - 0.55) / 0.45, 0, 1);
  if (landing > 0) {
    const rock = 0.16 * Math.sin(landing * Math.PI * 2.5) * (1 - landing) ** 1.5;
    spin = multiply(fromAxisAngle([1, 0, 0.3], rock), spin);
  }
  // The stars widen like a jump to light speed, then settle.
  return { z: -i.distance * (1 - e), spin, warp: e };
}

/* ---------- opening a face and flying inside ---------- */

/** Lens outside the die, as a multiple of its size. Must match `.rig` in the CSS. */
export const OUTSIDE_LENS = 3.4;
/** Lens once you are standing inside: wide, so the walls wrap around you. */
const INSIDE_LENS = 0.7;
/** Half the die's depth, as a fraction of the face size: flat face plus rounded edge. */
export const HALF_DEPTH = 0.5 + BEVEL;
/** The lid swings forward on its bottom hinge, as in the first version of this site. */
const LID_OPEN_DEG = -75;
export const OPEN_MS = 1900;
export const CLOSE_MS = 1500;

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
  if (p <= 0) return { lidDeg: 0, lens: OUTSIDE_LENS, ahead: 0, warp: 1 };
  const lidDeg = LID_OPEN_DEG * easeOutBack(clamp(p / 0.35, 0, 1));
  const u = easeInOut(clamp((p - 0.25) / 0.75, 0, 1));
  const lens = OUTSIDE_LENS ** (1 - u) * INSIDE_LENS ** u;
  const toFarWall = (OUTSIDE_LENS + HALF_DEPTH + 0.5) ** (1 - u) * INSIDE_LENS ** u;
  return { lidDeg, lens, ahead: lens + HALF_DEPTH + 0.5 - toFarWall, warp: 1 + 0.9 * u };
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
  if (Math.abs(l.x - l.tx) < 0.004 && Math.abs(l.y - l.ty) < 0.004) {
    l.x = l.tx;
    l.y = l.ty;
  }
  return l.x !== l.tx || l.y !== l.ty || l.tx !== 0 || l.ty !== 0;
}
