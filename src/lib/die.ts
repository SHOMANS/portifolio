import {
  IDENTITY,
  conjugate,
  multiply,
  rotX,
  rotY,
  rotate,
  type Quat,
  type Vec3,
} from "./quaternion";

/** A die face number. Opposite faces add up to 7, like a real die. */
export type FaceNumber = 1 | 2 | 3 | 4 | 5 | 6;
export type Direction = "up" | "down" | "left" | "right";
/** Faces are coloured by the axis they sit on; each theme picks the three colours. */
export type Tone = "x" | "y" | "z";

interface Placement {
  /** Where the face sits on the cube, before it is pushed out by half the size. */
  css: string;
  /** The same rotation as a quaternion. */
  q: Quat;
  /** Colour by axis, as in the original site. */
  tone: Tone;
}

/**
 * 1 front ↔ 6 back, 2 right ↔ 5 left, 3 top ↔ 4 bottom.
 */
export const PLACEMENT: Record<FaceNumber, Placement> = {
  1: { css: "rotateY(0deg)", q: IDENTITY, tone: "z" },
  2: { css: "rotateY(90deg)", q: rotY(90), tone: "x" },
  3: { css: "rotateX(90deg)", q: rotX(90), tone: "y" },
  4: { css: "rotateX(-90deg)", q: rotX(-90), tone: "y" },
  5: { css: "rotateY(-90deg)", q: rotY(-90), tone: "x" },
  6: { css: "rotateY(180deg)", q: rotY(180), tone: "z" },
};

export const FACE_NUMBERS: FaceNumber[] = [1, 2, 3, 4, 5, 6];

const FORWARD: Vec3 = [0, 0, 1];

/** Outward normal of a face, in cube space. */
export function normalOf(face: FaceNumber): Vec3 {
  return rotate(PLACEMENT[face].q, FORWARD);
}

/** The cube orientation that shows `face` to the viewer, upright. */
export function restingOrientation(face: FaceNumber): Quat {
  return conjugate(PLACEMENT[face].q);
}

/**
 * Screen-space quarter turns. "right" means "show me what is to the right",
 * so the cube turns its right-hand face toward the viewer.
 */
export const TURN: Record<Direction, Quat> = {
  right: rotY(-90),
  left: rotY(90),
  up: rotX(-90),
  down: rotX(90),
};

/** Which face ends up in front after turning in `dir` from `face`. */
export function neighbour(face: FaceNumber, dir: Direction): FaceNumber {
  const turned = multiply(TURN[dir], restingOrientation(face));
  let best: FaceNumber = face;
  let bestZ = -Infinity;
  for (const n of FACE_NUMBERS) {
    const z = rotate(turned, normalOf(n))[2];
    if (z > bestZ) {
      bestZ = z;
      best = n;
    }
  }
  return best;
}
