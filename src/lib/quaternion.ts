/**
 * Minimal quaternion helpers for orienting the die.
 *
 * Coordinates follow CSS: +x right, +y down, +z toward the viewer.
 * CSS rotateX/rotateY use the standard right-handed rotation matrices in
 * that space, so plain quaternion math maps 1:1 onto `matrix3d()`.
 */

export type Quat = readonly [w: number, x: number, y: number, z: number];
export type Vec3 = readonly [x: number, y: number, z: number];

export const IDENTITY: Quat = [1, 0, 0, 0];

export function fromAxisAngle(axis: Vec3, angle: number): Quat {
  const len = Math.hypot(axis[0], axis[1], axis[2]) || 1;
  const s = Math.sin(angle / 2) / len;
  return [Math.cos(angle / 2), axis[0] * s, axis[1] * s, axis[2] * s];
}

/** Same rotation as CSS `rotateX(deg)`. */
export const rotX = (deg: number) => fromAxisAngle([1, 0, 0], (deg * Math.PI) / 180);
/** Same rotation as CSS `rotateY(deg)`. */
export const rotY = (deg: number) => fromAxisAngle([0, 1, 0], (deg * Math.PI) / 180);

/** a ∘ b — apply b first, then a. */
export function multiply(a: Quat, b: Quat): Quat {
  const [aw, ax, ay, az] = a;
  const [bw, bx, by, bz] = b;
  return [
    aw * bw - ax * bx - ay * by - az * bz,
    aw * bx + ax * bw + ay * bz - az * by,
    aw * by - ax * bz + ay * bw + az * bx,
    aw * bz + ax * by - ay * bx + az * bw,
  ];
}

export function conjugate(q: Quat): Quat {
  return [q[0], -q[1], -q[2], -q[3]];
}

export function normalize(q: Quat): Quat {
  const len = Math.hypot(q[0], q[1], q[2], q[3]) || 1;
  return [q[0] / len, q[1] / len, q[2] / len, q[3] / len];
}

export function rotate(q: Quat, v: Vec3): Vec3 {
  const p = multiply(multiply(q, [0, v[0], v[1], v[2]]), conjugate(q));
  return [p[1], p[2], p[3]];
}

export function dot(a: Quat, b: Quat): number {
  return a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3];
}

/** Angle (radians) of the shortest rotation taking a to b. */
export function angleBetween(a: Quat, b: Quat): number {
  return 2 * Math.acos(Math.min(1, Math.abs(dot(a, b))));
}

/** Spherical interpolation along the shortest arc. */
export function slerp(a: Quat, b: Quat, t: number): Quat {
  let d = dot(a, b);
  let target = b;
  if (d < 0) {
    d = -d;
    target = [-b[0], -b[1], -b[2], -b[3]];
  }
  if (d > 0.9995) {
    return normalize([
      a[0] + (target[0] - a[0]) * t,
      a[1] + (target[1] - a[1]) * t,
      a[2] + (target[2] - a[2]) * t,
      a[3] + (target[3] - a[3]) * t,
    ]);
  }
  const theta = Math.acos(d);
  const sin = Math.sin(theta);
  const wa = Math.sin((1 - t) * theta) / sin;
  const wb = Math.sin(t * theta) / sin;
  return [
    a[0] * wa + target[0] * wb,
    a[1] * wa + target[1] * wb,
    a[2] * wa + target[2] * wb,
    a[3] * wa + target[3] * wb,
  ];
}

/** CSS `matrix3d()` (column-major) for a rotation quaternion. */
export function toCssMatrix(q: Quat): string {
  const [w, x, y, z] = q;
  const m00 = 1 - 2 * (y * y + z * z);
  const m01 = 2 * (x * y - z * w);
  const m02 = 2 * (x * z + y * w);
  const m10 = 2 * (x * y + z * w);
  const m11 = 1 - 2 * (x * x + z * z);
  const m12 = 2 * (y * z - x * w);
  const m20 = 2 * (x * z - y * w);
  const m21 = 2 * (y * z + x * w);
  const m22 = 1 - 2 * (x * x + y * y);
  const f = (n: number) => n.toFixed(6);
  return `matrix3d(${f(m00)},${f(m10)},${f(m20)},0,${f(m01)},${f(m11)},${f(m21)},0,${f(m02)},${f(m12)},${f(m22)},0,0,0,0,1)`;
}
