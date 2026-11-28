/**
 * Studio lighting for the die, evaluated per surface per frame and written to
 * CSS custom properties:
 *
 * - a white key light from the upper left, slightly in front (diffuse + gloss)
 * - a soft ambient fill, so faces turned away never go fully black
 * - an accent-coloured rim light from behind on the right, which catches the
 *   rounded edges and the sides as the die turns
 *
 * The face toward you at rest is always fully lit, so its text keeps the
 * contrast the themes were checked at.
 */
import type { Vec3 } from "@/lib/quaternion";

const unit = (v: Vec3): Vec3 => {
  const l = Math.hypot(v[0], v[1], v[2]);
  return [v[0] / l, v[1] / l, v[2] / l];
};
const dot = (a: Vec3, b: Vec3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

const KEY = unit([-0.32, -0.5, 1]);
const RIM = unit([0.75, -0.35, -0.55]);
const VIEW: Vec3 = [0, 0, 1];
/** Halfway between the key light and the viewer: where the gloss peaks. */
const HALF = unit([KEY[0] + VIEW[0], KEY[1] + VIEW[1], KEY[2] + VIEW[2]]);
const AMBIENT = 0.26;

export interface Light {
  /** Darkening overlay, 0 (fully lit) to ~0.75. */
  shade: number;
  /** Accent rim glow, 0 to 1. */
  rim: number;
  /** Glossy highlight strength, 0 to 1. */
  gloss: number;
}

export function light(normal: Vec3): Light {
  const diffuse = Math.max(0, dot(normal, KEY)) / KEY[2];
  const brightness = AMBIENT + (1 - AMBIENT) * Math.min(1, diffuse);
  return {
    shade: Math.min(0.78, (1 - brightness) * 0.95),
    rim: Math.max(0, dot(normal, RIM)) ** 1.6 * Math.min(1, Math.max(0, normal[2] + 0.35) * 1.6),
    gloss: Math.max(0, dot(normal, HALF)) ** 5,
  };
}

/**
 * Where the glossy highlight sits on a face, as percentages across and down.
 * `across` and `down` are the face's own x and y axes in screen space.
 */
export function glossSpot(across: Vec3, down: Vec3): [number, number] {
  const x = 50 + dot(HALF, across) * 60;
  const y = 50 + dot(HALF, down) * 60;
  return [Math.max(-40, Math.min(140, x)), Math.max(-40, Math.min(140, y))];
}
