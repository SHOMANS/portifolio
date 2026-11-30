import { FACE_NUMBERS, PLACEMENT, type FaceNumber } from "@/lib/die";
import { multiply, rotX, rotate, toCssMatrix, type Quat, type Vec3 } from "@/lib/quaternion";
import { CORNERS, EDGES, lidHinge, onLid, type partTransforms } from "./geometry";
import { glossSpot, light } from "./lighting";

/**
 * Writing a pose of the die to the page: every face, edge strip and corner,
 * and the underside of an open lid, each with its own transform and light.
 *
 * Each part gets the full transform (die orientation × its placement) rather
 * than rotating a shared parent: Chrome cannot hit-test children of a
 * preserve-3d parent that is edge-on to the screen, which a parent turned
 * exactly 90° always is. That made the buttons on four faces unclickable.
 */

/** A face's light layers, driven by opacity and transform only so its text never repaints. */
export interface FaceLights {
  gloss: HTMLElement;
  rim: HTMLElement;
  shade: HTMLElement;
}

/** The elements that make up the die. */
export interface DieParts {
  faces: Partial<Record<FaceNumber, HTMLElement | null>>;
  lights: Partial<Record<FaceNumber, FaceLights>>;
  edges: (HTMLElement | null)[];
  corners: (HTMLElement | null)[];
  lidUnder: HTMLElement | null;
  /** Where the edges and corners sit at the die's current size. */
  placed: ReturnType<typeof partTransforms>;
}

export interface Pose {
  /** The die's orientation on screen, with any lean and spin. */
  shown: Quat;
  /** How far toward the camera the die is pushed, in pixels (negative: away). */
  lift: number;
  /** The face whose lid is open, and by how much (negative degrees swing it toward you). */
  lid: { face: FaceNumber; deg: number } | null;
  size: number;
  /** How glossy the theme's die is, and how strong its rim light. */
  strengths: { gloss: number; rim: number };
}

const ACROSS: Vec3 = [1, 0, 0];
const DOWN: Vec3 = [0, 1, 0];
const FORWARD: Vec3 = [0, 0, 1];

/** Write the lighting for one surface to its CSS custom properties. */
function setLight(el: HTMLElement, normal: Vec3, suffix = "") {
  const l = light(normal);
  el.style.setProperty(`--shade${suffix}`, l.shade.toFixed(3));
  el.style.setProperty(`--rim${suffix}`, l.rim.toFixed(3));
  el.style.setProperty(`--gloss${suffix}`, l.gloss.toFixed(3));
}

export function paintDie(parts: DieParts, { shown, lift: z, lid: open, size, strengths }: Pose) {
  const lift = `translateZ(${z.toFixed(2)}px)`;
  const oriented = `${lift} ${toCssMatrix(shown)}`;
  const lid = open ? lidHinge(open.face, open.deg, size) : null;
  const lidShown = lid ? multiply(shown, lid.q) : shown;

  for (const n of FACE_NUMBERS) {
    const el = parts.faces[n];
    if (!el) continue;
    const placed = multiply(shown, PLACEMENT[n].q);
    const swings = lid !== null && n === open?.face;
    el.style.transform = `${lift} ${toCssMatrix(placed)}${swings ? ` ${lid.local}` : ""} translateZ(calc(var(--size) / 2 + var(--bevel)))`;
    const layers = parts.lights[n];
    if (!layers) continue;
    const facing = swings ? multiply(placed, rotX(open.deg)) : placed;
    const l = light(rotate(facing, FORWARD));
    const [gx, gy] = glossSpot(rotate(facing, ACROSS), rotate(facing, DOWN));
    layers.shade.style.opacity = l.shade.toFixed(3);
    layers.rim.style.opacity = (l.rim * strengths.rim).toFixed(3);
    layers.gloss.style.opacity = (l.gloss * strengths.gloss).toFixed(3);
    layers.gloss.style.transform = `translate(${(gx - 50).toFixed(1)}%, ${(gy - 50).toFixed(1)}%)`;
  }

  // Each edge is lit from one face's light, through its own, to the other
  // face's, so the chamfer shades like a rounded edge.
  EDGES.forEach((edge, i) => {
    const el = parts.edges[i];
    if (!el) return;
    const swings = lid !== null && (onLid(lid, edge.a, 0.5) || onLid(lid, edge.b, 0.5));
    const q = swings ? lidShown : shown;
    el.style.transform = `${oriented}${swings ? ` ${lid.css}` : ""} ${parts.placed.edges[i]}`;
    setLight(el, rotate(q, edge.a), "-a");
    setLight(el, rotate(q, edge.mid), "-m");
    setLight(el, rotate(q, edge.b), "-b");
  });

  CORNERS.forEach((corner, i) => {
    const el = parts.corners[i];
    if (!el) return;
    const swings = lid !== null && onLid(lid, corner.normal, 0);
    el.style.transform = `${oriented}${swings ? ` ${lid.css}` : ""} ${parts.placed.corners[i]}`;
    setLight(el, rotate(swings ? lidShown : shown, corner.normal));
  });

  const under = parts.lidUnder;
  if (under && lid && open) {
    // Where the lid meets the box, half a face out from the centre, facing in.
    under.style.transform = `${lift} ${toCssMatrix(multiply(shown, PLACEMENT[open.face].q))} ${lid.local} translateZ(calc(var(--size) / 2)) rotateY(180deg)`;
    const [x, y, zz] = lid.normal;
    setLight(under, rotate(lidShown, [-x, -y, -zz]));
  }
}
