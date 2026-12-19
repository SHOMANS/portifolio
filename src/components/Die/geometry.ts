/**
 * The solid parts of the die besides its six faces: rounded edges and corners.
 *
 * The flat faces are `size` wide and sit `size / 2 + bevel` from the centre.
 * Each of the 12 edges is one chamfer strip joining two faces, and each of the
 * 8 corners is a small triangle joining three strips, so the surface is closed
 * from every angle. The strips are lit with a gradient that runs from one
 * face's lighting to the other's (see paint.ts), which makes the chamfer read
 * as a smoothly rounded edge.
 *
 * Positions are in pixels, so parts are rebuilt when the die is resized.
 */
import { FACE_NUMBERS, PLACEMENT, normalOf, type FaceNumber, type Tone } from "@/lib/die";
import { conjugate, multiply, rotX, toCssMatrix, type Quat, type Vec3 } from "@/lib/quaternion";

/** Edge radius as a fraction of the face size. Must match --bevel in Die.module.css. */
export const BEVEL = 0.035;

export interface EdgePart {
  key: string;
  /** Normals of the two faces it joins: `a` at its bottom edge, `b` at its top. */
  a: Vec3;
  b: Vec3;
  /** The chamfer's own normal, halfway between. */
  mid: Vec3;
  toneA: Tone;
  toneB: Tone;
}

export interface CornerPart {
  key: string;
  normal: Vec3;
  /** The three faces that meet here, for blending their colours. */
  tones: [Tone, Tone, Tone];
}

const add = (a: Vec3, b: Vec3): Vec3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const sub = (a: Vec3, b: Vec3): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const scale = (a: Vec3, k: number): Vec3 => [a[0] * k, a[1] * k, a[2] * k];
const cross = (a: Vec3, b: Vec3): Vec3 => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
const unit = (v: Vec3): Vec3 => scale(v, 1 / Math.hypot(v[0], v[1], v[2]));
const fmt = (n: number) => (Math.abs(n) < 1e-9 ? "0" : n.toFixed(4));
const toneOf = (n: Vec3): Tone => (Math.abs(n[0]) > 0.5 ? "x" : Math.abs(n[1]) > 0.5 ? "y" : "z");

/** Column-major affine transform with the given axes and origin. */
const affine = (x: Vec3, y: Vec3, z: Vec3, o: Vec3) =>
  `matrix3d(${[...x, 0, ...y, 0, ...z, 0, ...o, 1].map(fmt).join(",")})`;

const NORMALS: Vec3[] = FACE_NUMBERS.map((n) => normalOf(n).map(Math.round) as unknown as Vec3);

/** The 12 edges, as pairs of adjacent face normals. */
export const EDGES: EdgePart[] = NORMALS.flatMap((a, i) =>
  NORMALS.slice(i + 1)
    .filter((b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2] === 0)
    .map((b, j) => ({
      key: `edge-${i}-${j}`,
      a,
      b,
      mid: unit(add(a, b)),
      toneA: toneOf(a),
      toneB: toneOf(b),
    })),
);

/** The 8 corners. */
export const CORNERS: CornerPart[] = [-1, 1].flatMap((sx) =>
  [-1, 1].flatMap((sy) =>
    [-1, 1].map((sz) => ({
      key: `corner-${sx}${sy}${sz}`,
      normal: unit([sx, sy, sz]),
      tones: ["x", "y", "z"] as [Tone, Tone, Tone],
    })),
  ),
);

/** Size in pixels of an edge strip (width × height) and a corner (width × height). */
function partSizes(size: number) {
  const r = size * BEVEL;
  const chamfer = Math.SQRT2 * r;
  return {
    edge: { width: size, height: chamfer },
    corner: { width: chamfer, height: (chamfer * Math.sqrt(3)) / 2 },
  };
}

/**
 * Static transforms (from the die's centre, in pixels) for every edge strip
 * and corner. An edge strip is centred on its element; a corner uses
 * `transform-origin: 0 0` with its element's top-left at the die's centre.
 */
export function partTransforms(size: number) {
  const half = size / 2;
  const depth = half + size * BEVEL;
  const { corner } = partSizes(size);

  const edges = EDGES.map(({ a, b, mid }) => {
    const along = cross(a, b);
    // Local y runs across the strip, from face b (top) to face a (bottom).
    const across = unit(sub(a, b));
    const centre = scale(add(a, b), (depth + half) / 2);
    return `translate3d(${fmt(centre[0])}px,${fmt(centre[1])}px,${fmt(centre[2])}px) ${affine(along, across, mid, [0, 0, 0])}`;
  });

  const corners = CORNERS.map(({ normal }) => {
    const s = normal.map(Math.sign) as unknown as Vec3;
    // Where the three strips end at this corner.
    let v1: Vec3 = [s[0] * depth, s[1] * half, s[2] * half];
    let v2: Vec3 = [s[0] * half, s[1] * depth, s[2] * half];
    const v3: Vec3 = [s[0] * half, s[1] * half, s[2] * depth];
    // Wind the triangle so its front faces outward.
    if (cross(sub(v3, v1), sub(v2, v1)).reduce((acc, c, i) => acc + c * s[i], 0) < 0) {
      [v1, v2] = [v2, v1];
    }
    // Apex at the element's top-centre, base along its bottom edge.
    const x = unit(sub(v3, v2));
    const midBase = scale(add(v2, v3), 0.5);
    const y = unit(sub(midBase, v1));
    const z = cross(x, y);
    const origin = sub(v1, scale(x, corner.width / 2));
    return affine(x, y, z, origin);
  });

  return { edges, corners };
}

/* ---------- the open lid ---------- */

/** A lid swung open, ready to place its parts. */
export interface LidSwing {
  /** Swings a point in the face's own frame (centred on the die). */
  local: string;
  /** Swings a point in die space. */
  css: string;
  /** Turns normals, for the lighting. */
  q: Quat;
  /** The face's outward normal, before it swings. */
  normal: Vec3;
}

/**
 * The lid of an open face: the face itself with its four rounded edges and
 * corners, one solid slab as thick as the bevel. Below it the box is cut flat,
 * so the walls show their thickness as a rim around the opening (.wallRim in
 * Die.module.css). The lid swings on a hinge along its bottom outer edge, where
 * it meets the box.
 */
export function lidHinge(face: FaceNumber, deg: number, size: number): LidSwing {
  const place = PLACEMENT[face].q;
  const down = (size * (0.5 + BEVEL)).toFixed(2);
  const back = (size * 0.5).toFixed(2);
  const local = `translate3d(0px,${down}px,${back}px) rotateX(${deg.toFixed(3)}deg) translate3d(0px,-${down}px,-${back}px)`;
  return {
    local,
    css: `${toCssMatrix(place)} ${local} ${toCssMatrix(conjugate(place))}`,
    q: multiply(place, multiply(rotX(deg), conjugate(place))),
    normal: normalOf(face),
  };
}

/**
 * Whether a part of the die belongs to the lid, by its normal: an edge
 * belongs if either face it joins is the lid (`min` 0.5), a corner if it
 * leans toward the lid at all (`min` 0).
 */
export const onLid = (lid: LidSwing, normal: Vec3, min: number) =>
  normal[0] * lid.normal[0] + normal[1] * lid.normal[1] + normal[2] * lid.normal[2] > min;
