"use client";

import {
  useCallback,
  useEffect,
  useEffectEvent,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type CSSProperties,
  type PointerEvent as ReactPointerEvent,
  type WheelEvent as ReactWheelEvent,
} from "react";
import {
  FACE_NUMBERS,
  PLACEMENT,
  neighbour,
  normalOf,
  restingOrientation,
  type Direction,
  type FaceNumber,
} from "@/lib/die";
import {
  IDENTITY,
  angleBetween,
  conjugate,
  fromAxisAngle,
  multiply,
  rotX,
  rotY,
  rotate,
  slerp,
  toCssMatrix,
  type Quat,
  type Vec3,
} from "@/lib/quaternion";
import { DEFAULT_THEME, readTheme, subscribeTheme } from "@/lib/themes";
import { REDUCED_MOTION_QUERY, useReducedMotion } from "@/lib/useReducedMotion";
import { Dock, TopBar, TurnArrows } from "./Controls";
import { DieFace } from "./DieFace";
import { BEVEL, CORNERS, EDGES, partTransforms } from "./geometry";
import { Interior } from "./Interior";
import { glossSpot, light } from "./lighting";
import { clamp, easeInOut, easeOutBack, easeOutCubic, spring } from "./motion";
import { Starfield, type ViewState } from "./Starfield";
import type { Arrival, FaceSpec, Labels } from "./types";
import s from "./Die.module.css";

export type { FaceSpec } from "./types";

type Phase = "pre" | "intro" | "ready";

interface Motion {
  from: Quat;
  to: Quat;
  z0: number;
  start: number;
  duration: number;
  pull: number;
}

interface Intro {
  start: number;
  duration: number;
  distance: number;
  axis: Vec3;
  turns: number;
}

interface Drag {
  id: number;
  x0: number;
  y0: number;
  base: Quat;
  axis: "x" | "y" | null;
  angle: number;
  samples: [time: number, angle: number][];
}

/** Opening runs 0 → 1, stepping out runs back to 0. */
interface Opening {
  from: number;
  to: 0 | 1;
  start: number;
  duration: number;
}

const ACROSS: Vec3 = [1, 0, 0];
const DOWN: Vec3 = [0, 1, 0];
const FORWARD: Vec3 = [0, 0, 1];

/** Lens outside the die, as a multiple of its size. Must match `.rig` in the CSS. */
const OUTSIDE_LENS = 3.4;
/** Lens once you are standing inside: wide, so the walls wrap around you. */
const INSIDE_LENS = 0.7;
/** Half the die's depth, as a fraction of the face size: flat face plus rounded edge. */
const HALF_DEPTH = 0.5 + BEVEL;
/** The lid swings forward on its bottom hinge, as in the first version of this site. */
const LID_OPEN_DEG = -75;
const OPEN_MS = 1900;
const CLOSE_MS = 1500;
/** How far the die leans toward the mouse, and how soon it settles back flat. */
const TILT_DEG = 4.5;
const TILT_RELAX_MS = 1400;

/**
 * The lid of an open face: the face itself with its four rounded edges and
 * corners, one solid slab as thick as the bevel. Below it the box is cut flat,
 * so the walls show their thickness as a rim around the opening (.wallRim in
 * Die.module.css). The lid swings on a hinge along its bottom outer edge, where
 * it meets the box.
 *
 * `local` swings a point in the face's own frame; `css` swings a point in die
 * space; `q` turns normals, for the lighting.
 */
function lidHinge(face: FaceNumber, deg: number, size: number) {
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

const dot3 = (a: Vec3, b: Vec3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

/** Write the lighting for one surface to its CSS custom properties. */
function setLight(el: HTMLElement, normal: Vec3, suffix = "") {
  const l = light(normal);
  el.style.setProperty(`--shade${suffix}`, l.shade.toFixed(3));
  el.style.setProperty(`--rim${suffix}`, l.rim.toFixed(3));
  el.style.setProperty(`--gloss${suffix}`, l.gloss.toFixed(3));
}

/** The die's layout width in pixels, unaffected by any 3D transform. */
const layoutWidth = (el: HTMLElement) => Number.parseFloat(getComputedStyle(el).width) || el.offsetWidth;

export function Die({ faces }: { faces: FaceSpec[] }) {
  const byNumber = useMemo(
    () => Object.fromEntries(faces.map((f) => [f.n, f])) as Record<FaceNumber, FaceSpec>,
    [faces],
  );

  const reduced = useReducedMotion();
  const theme = useSyncExternalStore(subscribeTheme, readTheme, () => DEFAULT_THEME);
  const [phase, setPhase] = useState<Phase>("pre");
  const [active, setActive] = useState<FaceNumber>(1);
  const [moved, setMoved] = useState(false);
  /** The face you have stepped into, from the moment its lid starts to open until it shuts. */
  const [inside, setInside] = useState<FaceNumber | null>(null);
  /**
   * The face that just turned to you and how its text greets you (see
   * Arrival). Null until the intro starts, so the text is plainly visible
   * without JavaScript.
   */
  const [arrival, setArrival] = useState<{ n: FaceNumber; how: Arrival } | null>(null);
  /** Faces that have already turned to you during this visit. */
  const seen = useRef(new Set<FaceNumber>());

  const rigRef = useRef<HTMLDivElement>(null);
  const cameraRef = useRef<HTMLDivElement>(null);
  const cubeRef = useRef<HTMLDivElement>(null);
  const farWallRef = useRef<HTMLElement>(null);
  const faceEls = useRef<Partial<Record<FaceNumber, HTMLElement | null>>>({});
  /** Per-face light layers, driven by opacity and transform only so text never repaints. */
  const faceLights = useRef<
    Partial<Record<FaceNumber, { gloss: HTMLElement; rim: HTMLElement; shade: HTMLElement }>>
  >({});
  /** The theme's gloss and rim strengths, read from CSS when the theme changes. */
  const strengths = useRef({ gloss: 0.1, rim: 0.5 });
  const introSpin = useRef<Quat>(IDENTITY);
  const edgeEls = useRef<(HTMLElement | null)[]>([]);
  const cornerEls = useRef<(HTMLElement | null)[]>([]);
  /** The underside of the lid, seen once it swings open. */
  const lidUnderRef = useRef<HTMLDivElement>(null);
  /** Static transforms of the edges and corners, rebuilt when the die is resized. */
  const parts = useRef(partTransforms(520));

  // Animation state lives in refs so a turn never re-renders React.
  const view = useRef<ViewState>({ q: IDENTITY, warp: 1, camDist: OUTSIDE_LENS + HALF_DEPTH, lens: OUTSIDE_LENS, size: 520 });
  const shownQ = useRef<Quat>(IDENTITY);
  const shownZ = useRef(0);
  const activeRef = useRef<FaceNumber>(1);
  const motion = useRef<Motion | null>(null);
  const intro = useRef<Intro | null>(null);
  const drag = useRef<Drag | null>(null);
  const opening = useRef<Opening | null>(null);
  const openness = useRef(0);
  const lens = useRef(OUTSIDE_LENS);
  const forward = useRef(0);
  const lidFace = useRef<FaceNumber | null>(null);
  const lidDeg = useRef(0);
  const tilt = useRef({ x: 0, y: 0, tx: 0, ty: 0, lastMove: 0, lastFrame: 0 });
  const opener = useRef<HTMLElement | null>(null);
  const raf = useRef(0);
  const size = useRef(520);
  const reducedRef = useRef(false);
  const suppressClickUntil = useRef(0);
  const wheel = useRef({ acc: 0, last: 0, lockUntil: 0 });

  /**
   * Write an orientation to the DOM: every face, edge strip and core plane,
   * each with its own lighting.
   *
   * Each part gets the full transform (die orientation × its placement) rather
   * than rotating a shared parent: Chrome cannot hit-test children of a
   * preserve-3d parent that is edge-on to the screen, which a parent turned
   * exactly 90° always is. That made the buttons on four faces unclickable.
   */
  const paint = useCallback((q: Quat, z: number, spin: Quat = IDENTITY) => {
    const t = tilt.current;
    const lean =
      t.x === 0 && t.y === 0 ? IDENTITY : multiply(rotY(t.y), rotX(t.x));
    const shown = multiply(lean, multiply(spin, q));
    const lift = `translateZ(${z.toFixed(2)}px)`;
    const oriented = `${lift} ${toCssMatrix(shown)}`;

    const lidN = lidDeg.current !== 0 ? lidFace.current : null;
    const lid = lidN ? lidHinge(lidN, lidDeg.current, size.current) : null;
    const lidShown = lid ? multiply(shown, lid.q) : shown;
    /** Whether a part of the die (by its normal) belongs to the open lid. */
    const onLid = (v: Vec3, min: number) => lid !== null && dot3(v, lid.normal) > min;

    for (const n of FACE_NUMBERS) {
      const el = faceEls.current[n];
      if (!el) continue;
      const placed = multiply(shown, PLACEMENT[n].q);
      const swing = lid && n === lidN ? ` ${lid.local}` : "";
      el.style.transform = `${lift} ${toCssMatrix(placed)}${swing} translateZ(calc(var(--size) / 2 + var(--bevel)))`;
      const facing = swing ? multiply(placed, rotX(lidDeg.current)) : placed;
      const layers = faceLights.current[n];
      if (layers) {
        const l = light(rotate(facing, FORWARD));
        const [gx, gy] = glossSpot(rotate(facing, ACROSS), rotate(facing, DOWN));
        layers.shade.style.opacity = l.shade.toFixed(3);
        layers.rim.style.opacity = (l.rim * strengths.current.rim).toFixed(3);
        layers.gloss.style.opacity = (l.gloss * strengths.current.gloss).toFixed(3);
        layers.gloss.style.transform = `translate(${(gx - 50).toFixed(1)}%, ${(gy - 50).toFixed(1)}%)`;
      }
    }

    // Each edge is lit from one face's light, through its own, to the other
    // face's, so the chamfer shades like a rounded edge.
    EDGES.forEach((edge, i) => {
      const el = edgeEls.current[i];
      if (!el) return;
      const moving = lid && (onLid(edge.a, 0.5) || onLid(edge.b, 0.5));
      const q = moving ? lidShown : shown;
      el.style.transform = `${oriented}${moving ? ` ${lid.css}` : ""} ${parts.current.edges[i]}`;
      setLight(el, rotate(q, edge.a), "-a");
      setLight(el, rotate(q, edge.mid), "-m");
      setLight(el, rotate(q, edge.b), "-b");
    });

    CORNERS.forEach((corner, i) => {
      const el = cornerEls.current[i];
      if (!el) return;
      const moving = lid && onLid(corner.normal, 0);
      el.style.transform = `${oriented}${moving ? ` ${lid.css}` : ""} ${parts.current.corners[i]}`;
      setLight(el, rotate(moving ? lidShown : shown, corner.normal));
    });

    const under = lidUnderRef.current;
    if (under && lid && lidN) {
      // Where the lid meets the box, half a face out from the centre, facing in.
      under.style.transform = `${lift} ${toCssMatrix(multiply(shown, PLACEMENT[lidN].q))} ${lid.local} translateZ(calc(var(--size) / 2)) rotateY(180deg)`;
      const [x, y, zz] = lid.normal;
      setLight(under, rotate(lidShown, [-x, -y, -zz]));
    }

    view.current.q = multiply(lean, q);
    view.current.camDist = lens.current + HALF_DEPTH - z / size.current - forward.current;
    view.current.lens = lens.current;
    view.current.size = size.current;
  }, []);

  /**
   * Place the lid and the camera for an openness between 0 (shut, outside)
   * and 1 (lid open, standing inside facing the far wall).
   *
   * The camera dollies in while the lens widens: the distance to the far wall
   * and the lens both ease geometrically, and the camera position follows from
   * them. At 1 the far wall sits exactly on the screen plane, so its text is
   * drawn at its true size and stays sharp.
   */
  const applyOpenness = useCallback((p: number) => {
    openness.current = p;
    lidDeg.current = LID_OPEN_DEG * easeOutBack(clamp(p / 0.35, 0, 1));
    const rig = rigRef.current;
    const camera = cameraRef.current;
    if (!rig || !camera) return;
    if (p <= 0) {
      lidDeg.current = 0;
      lens.current = OUTSIDE_LENS;
      forward.current = 0;
      rig.style.perspective = "";
      camera.style.transform = "";
      view.current.warp = 1;
      return;
    }
    const u = easeInOut(clamp((p - 0.25) / 0.75, 0, 1));
    const l = OUTSIDE_LENS ** (1 - u) * INSIDE_LENS ** u;
    const toFarWall = (OUTSIDE_LENS + HALF_DEPTH + 0.5) ** (1 - u) * INSIDE_LENS ** u;
    const ahead = l + HALF_DEPTH + 0.5 - toFarWall;
    lens.current = l;
    forward.current = ahead;
    rig.style.perspective = `${(l * size.current).toFixed(2)}px`;
    camera.style.transform = `translateZ(${((ahead - HALF_DEPTH) * size.current).toFixed(2)}px)`;
    view.current.warp = 1 + 0.9 * u;
  }, []);

  /** Run the frame loop until every running animation has settled. */
  const kick = useCallback(() => {
    if (raf.current) return;
    const loop = (now: number) => {
      let q = shownQ.current;
      let z = 0;
      let spin: Quat = IDENTITY;
      let warp: number | null = null;

      const m = motion.current;
      if (m) {
        const t = clamp((now - m.start) / m.duration, 0, 1);
        // A die tips onto its face and rocks a little before it settles.
        q = slerp(m.from, m.to, spring(t));
        z = m.z0 * (1 - easeOutCubic(t)) - m.pull * Math.sin(Math.PI * Math.min(1, t / 0.8));
        if (t >= 1) {
          q = m.to;
          z = 0;
          motion.current = null;
        }
      }

      const i = intro.current;
      if (i) {
        const t = clamp((now - i.start) / i.duration, 0, 1);
        const e = easeOutCubic(t);
        z -= i.distance * (1 - e);
        // The tumble dies away, then the die rocks once or twice as it lands.
        spin = fromAxisAngle(i.axis, i.turns * (1 - e) ** 2);
        const landing = clamp((t - 0.55) / 0.45, 0, 1);
        if (landing > 0) {
          const rock = 0.16 * Math.sin(landing * Math.PI * 2.5) * (1 - landing) ** 1.5;
          spin = multiply(fromAxisAngle([1, 0, 0.3], rock), spin);
        }
        warp = e;
        if (t >= 1) {
          intro.current = null;
          spin = IDENTITY;
          warp = 1;
          setPhase("ready");
        }
      }

      const o = opening.current;
      if (o) {
        const t = clamp((now - o.start) / o.duration, 0, 1);
        applyOpenness(o.from + (o.to - o.from) * t);
        if (t >= 1) {
          opening.current = null;
          if (o.to === 0) {
            lidFace.current = null;
            setInside(null);
          }
        }
      }

      // Lean toward the mouse, and relax flat when it rests.
      const tl = tilt.current;
      const dt = tl.lastFrame ? Math.min(64, now - tl.lastFrame) : 16;
      tl.lastFrame = now;
      if (now - tl.lastMove > TILT_RELAX_MS) {
        tl.tx = 0;
        tl.ty = 0;
      }
      const follow = 1 - Math.exp(-dt / 140);
      tl.x += (tl.tx - tl.x) * follow;
      tl.y += (tl.ty - tl.y) * follow;
      if (Math.abs(tl.x - tl.tx) < 0.004 && Math.abs(tl.y - tl.ty) < 0.004) {
        tl.x = tl.tx;
        tl.y = tl.ty;
      }
      const leaning = tl.x !== tl.tx || tl.y !== tl.ty || tl.tx !== 0 || tl.ty !== 0;

      // After a fly-in that was cut short, let the stars ease back to normal.
      if (warp === null && !intro.current && view.current.warp < 1) {
        warp = Math.min(1, view.current.warp + dt / 700);
      }

      shownQ.current = q;
      shownZ.current = z;
      introSpin.current = spin;
      if (warp !== null) view.current.warp = warp;
      paint(q, z, spin);

      const warping = view.current.warp < 1;
      if (motion.current || intro.current || opening.current || leaning || warping) {
        raf.current = requestAnimationFrame(loop);
      } else {
        raf.current = 0;
        tl.lastFrame = 0;
      }
    };
    raf.current = requestAnimationFrame(loop);
  }, [applyOpenness, paint]);

  /** Turn the die so `target` faces the viewer. */
  const goTo = useCallback(
    (target: FaceNumber, { settle = false }: { settle?: boolean } = {}) => {
      if (lidFace.current) return;
      if (intro.current) {
        // Take over from the fly-in exactly where the die is now.
        shownQ.current = multiply(introSpin.current, shownQ.current);
        introSpin.current = IDENTITY;
        intro.current = null;
        setPhase("ready");
      }
      const to = restingOrientation(target);
      activeRef.current = target;
      setActive(target);

      // How much of the face already shows: 1 facing you, 0 edge-on. A face
      // half dragged into view, or turned back to mid-turn, is already
      // visible, so hiding its text to conjure it would look like a glitch.
      const facing = rotate(shownQ.current, normalOf(target))[2];
      const how = !seen.current.has(target) && facing < 0.3 ? "conjure" : "kindle";
      seen.current.add(target);
      // Settling back onto the same face keeps its text as it is.
      setArrival((a) => (a?.n === target ? a : { n: target, how }));
      if (!settle) setMoved(true);

      const slug = byNumber[target]?.slug;
      const url =
        target === 1 || !slug
          ? window.location.pathname + window.location.search
          : `#${slug}`;
      window.history.replaceState(null, "", url);

      if (reducedRef.current) {
        motion.current = null;
        shownQ.current = to;
        shownZ.current = 0;
        paint(to, 0);
        return;
      }

      const from = shownQ.current;
      const angle = angleBetween(from, to);
      motion.current = {
        from,
        to,
        z0: shownZ.current,
        start: performance.now(),
        duration: settle ? 420 + angle * 320 : 520 + angle * 330,
        pull: settle ? 0 : size.current * 0.55 * Math.min(1, angle / (Math.PI / 2)),
      };
      kick();
    },
    [byNumber, kick, paint],
  );

  /* ---------- opening a face and stepping inside ---------- */

  const openFace = useCallback(
    (n: FaceNumber) => {
      if (intro.current || motion.current || n !== activeRef.current) return;
      if (lidFace.current && lidFace.current !== n) return;
      if (!opener.current) {
        opener.current =
          document.activeElement instanceof HTMLElement && document.activeElement !== document.body
            ? document.activeElement
            : (faceEls.current[n]?.querySelector<HTMLElement>("[data-open]") ?? null);
      }
      lidFace.current = n;
      setInside(n);
      setMoved(true);
      // Stand straight in front of the opening before going in.
      Object.assign(tilt.current, { tx: 0, ty: 0, x: 0, y: 0 });

      if (reducedRef.current) {
        applyOpenness(1);
        paint(shownQ.current, 0);
        return;
      }
      const from = openness.current;
      opening.current = {
        from,
        to: 1,
        start: performance.now(),
        duration: Math.max(1, OPEN_MS * (1 - from)),
      };
      kick();
    },
    [applyOpenness, kick, paint],
  );

  const stepOut = useCallback(() => {
    if (!lidFace.current) return;
    if (reducedRef.current) {
      applyOpenness(0);
      lidFace.current = null;
      paint(shownQ.current, 0);
      setInside(null);
      return;
    }
    const from = openness.current;
    opening.current = {
      from,
      to: 0,
      start: performance.now(),
      duration: Math.max(1, CLOSE_MS * from),
    };
    kick();
  }, [applyOpenness, kick, paint]);

  // Move focus in when the box opens, and back to where it was when it shuts.
  useEffect(() => {
    if (inside) {
      farWallRef.current?.focus({ preventScroll: true });
      return;
    }
    const el = opener.current;
    opener.current = null;
    if (el?.isConnected) el.focus({ preventScroll: true });
  }, [inside]);

  // Measure the die, then fly it in from deep space.
  useEffect(() => {
    const cube = cubeRef.current;
    if (!cube) return;
    const measure = () => {
      const width = layoutWidth(cube);
      if (width !== size.current) {
        size.current = width;
        parts.current = partTransforms(width);
      }
    };
    const ro = new ResizeObserver(() => {
      measure();
      // The camera is placed in pixels, so re-place it if you are inside.
      if (openness.current > 0) applyOpenness(openness.current);
      paint(shownQ.current, shownZ.current);
    });
    ro.observe(cube);

    const start = requestAnimationFrame(() => {
      measure();
      reducedRef.current = window.matchMedia(REDUCED_MOTION_QUERY).matches;

      const fromHash = faces.find((f) => `#${f.slug}` === window.location.hash)?.n ?? 1;
      activeRef.current = fromHash;
      setActive(fromHash);
      const q0 = restingOrientation(fromHash);
      shownQ.current = q0;

      if (reducedRef.current) {
        paint(q0, 0);
        setPhase("ready");
        return;
      }
      view.current.warp = 0;
      intro.current = {
        start: performance.now(),
        duration: 2600,
        distance: size.current * 18,
        axis: [0.55, 1, 0.3],
        turns: Math.PI * 5,
      };
      setPhase("intro");
      seen.current.add(fromHash);
      setArrival({ n: fromHash, how: "intro" });
      kick();
    });

    return () => {
      cancelAnimationFrame(start);
      cancelAnimationFrame(raf.current);
      raf.current = 0;
      ro.disconnect();
    };
  }, [faces, kick, paint, applyOpenness]);

  useEffect(() => {
    reducedRef.current = reduced;
  }, [reduced]);

  // Each theme sets how glossy the die is and how strong its rim light is.
  useEffect(() => {
    const css = getComputedStyle(document.documentElement);
    strengths.current = {
      gloss: Number.parseFloat(css.getPropertyValue("--gloss-strength")) || 0.1,
      rim: Number.parseFloat(css.getPropertyValue("--rim-strength")) || 0.5,
    };
    paint(shownQ.current, shownZ.current, introSpin.current);
  }, [theme, paint]);

  /* ---------- keyboard ---------- */

  const onKey = useEffectEvent((e: KeyboardEvent) => {
    if (phase === "pre" || e.defaultPrevented) return;
    if (inside) {
      if (e.key === "Escape") {
        e.preventDefault();
        stepOut();
      }
      return;
    }
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    const dirs: Record<string, Direction> = {
      ArrowUp: "up",
      ArrowDown: "down",
      ArrowLeft: "left",
      ArrowRight: "right",
    };
    const dir = dirs[e.key];
    if (dir) {
      e.preventDefault();
      goTo(neighbour(activeRef.current, dir));
      return;
    }
    const digit = Number(e.key);
    if (digit >= 1 && digit <= 6) goTo(digit as FaceNumber);
  });

  useEffect(() => {
    const handler = (e: KeyboardEvent) => onKey(e);
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, []);

  // In-page links like href="#skills" turn the die.
  const onHash = useEffectEvent(() => {
    if (phase !== "ready" || inside) return;
    const face = faces.find((f) => `#${f.slug}` === window.location.hash)?.n;
    if (face && face !== activeRef.current) goTo(face);
  });

  useEffect(() => {
    const handler = () => onHash();
    window.addEventListener("hashchange", handler);
    return () => window.removeEventListener("hashchange", handler);
  }, []);

  /* ---------- the die leans toward the mouse ---------- */

  const onRootPointerMove = (e: ReactPointerEvent<HTMLElement>) => {
    if (e.pointerType !== "mouse" || phase !== "ready" || inside || drag.current || reduced) return;
    const rig = rigRef.current?.getBoundingClientRect();
    if (!rig) return;
    const nx = clamp((e.clientX - (rig.left + rig.width / 2)) / (window.innerWidth / 2), -1, 1);
    const ny = clamp((e.clientY - (rig.top + rig.height / 2)) / (window.innerHeight / 2), -1, 1);
    const t = tilt.current;
    t.ty = nx * TILT_DEG;
    t.tx = -ny * TILT_DEG;
    t.lastMove = performance.now();
    kick();
  };

  const onRootPointerLeave = () => {
    tilt.current.lastMove = 0;
    kick();
  };

  /* ---------- drag / swipe ---------- */

  const onPointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (phase !== "ready" || inside || motion.current) return;
    if (e.pointerType === "mouse" && e.button !== 0) return;
    if ((e.target as Element).closest("[data-nodrag]")) return;
    drag.current = {
      id: e.pointerId,
      x0: e.clientX,
      y0: e.clientY,
      base: shownQ.current,
      axis: null,
      angle: 0,
      samples: [],
    };
  };

  const onPointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d || e.pointerId !== d.id) return;
    const dx = e.clientX - d.x0;
    const dy = e.clientY - d.y0;
    if (!d.axis) {
      if (Math.hypot(dx, dy) < 8) return;
      d.axis = Math.abs(dx) > Math.abs(dy) ? "x" : "y";
      e.currentTarget.setPointerCapture(e.pointerId);
    }
    const travel = d.axis === "x" ? dx : -dy;
    const angle = clamp((travel / size.current) * Math.PI * 0.6, -Math.PI * 0.6, Math.PI * 0.6);
    d.angle = angle;
    d.samples.push([e.timeStamp, angle]);
    if (d.samples.length > 6) d.samples.shift();

    const r = fromAxisAngle(d.axis === "x" ? [0, 1, 0] : [1, 0, 0], angle);
    const q = multiply(r, d.base);
    shownQ.current = q;
    shownZ.current = 0;
    paint(q, 0);
  };

  const endDrag = (e: ReactPointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d || e.pointerId !== d.id) return;
    drag.current = null;
    if (!d.axis) return;
    suppressClickUntil.current = performance.now() + 350;

    const first = d.samples[0];
    const last = d.samples[d.samples.length - 1];
    // A finger that stopped before lifting is not a fling.
    const stillFor = last ? e.timeStamp - last[0] : Infinity;
    const velocity =
      first && last && last[0] > first[0] && stillFor < 90
        ? (last[1] - first[1]) / (last[0] - first[0])
        : 0;
    const flung = Math.abs(velocity) > 0.0018 && Math.sign(velocity) === Math.sign(d.angle);
    const commit = e.type !== "pointercancel" && (Math.abs(d.angle) > 0.32 || flung);

    if (!commit) {
      goTo(activeRef.current, { settle: true });
      return;
    }
    const dir: Direction =
      d.axis === "x" ? (d.angle < 0 ? "right" : "left") : d.angle > 0 ? "down" : "up";
    goTo(neighbour(activeRef.current, dir));
  };

  /* ---------- wheel: one gesture, one face, in die order ---------- */

  const onWheel = (e: ReactWheelEvent<HTMLDivElement>) => {
    if (phase !== "ready" || inside) return;
    const now = performance.now();
    const w = wheel.current;
    if (now < w.lockUntil) {
      // Trackpad momentum keeps firing; treat it as the same gesture.
      w.lockUntil = Math.max(w.lockUntil, now + 180);
      return;
    }
    if (now - w.last > 250) w.acc = 0;
    w.last = now;
    w.acc += Math.abs(e.deltaY) > Math.abs(e.deltaX) ? e.deltaY : e.deltaX;
    if (Math.abs(w.acc) < 60) return;
    const step = Math.sign(w.acc);
    w.acc = 0;
    const next = (((activeRef.current - 1 + step + 6) % 6) + 1) as FaceNumber;
    goTo(next);
    w.lockUntil = now + (motion.current?.duration ?? 500) + 120;
  };

  /** Keep each face's element and its light layers, for paint(). */
  const registerFace = useCallback((n: FaceNumber, el: HTMLElement | null) => {
    faceEls.current[n] = el;
    const pick = (name: string) => el?.querySelector<HTMLElement>(`.${name}`);
    const gloss = pick(s.gloss);
    const rim = pick(s.rim);
    const shade = pick(s.shade);
    faceLights.current[n] = gloss && rim && shade ? { gloss, rim, shade } : undefined;
  }, []);

  const labels = useMemo(
    () => Object.fromEntries(faces.map((f) => [f.n, f.label])) as Labels,
    [faces],
  );
  const ready = phase === "ready";
  const outsideUi = phase !== "pre" && inside === null;
  const insideSpec = inside ? byNumber[inside] : null;
  const roomFace = inside ?? active;

  return (
    <main
      className={s.root}
      data-phase={phase}
      data-inside={inside ? "" : undefined}
      onPointerMove={onRootPointerMove}
      onPointerLeave={onRootPointerLeave}
    >
      <Starfield view={view} reducedMotion={reduced} theme={theme} />

      <TopBar active={active} theme={theme} interactive={outsideUi} onHome={() => goTo(1)} />

      <div
        className={s.scene}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        onWheel={onWheel}
        onClickCapture={(e) => {
          if (performance.now() < suppressClickUntil.current) {
            e.preventDefault();
            e.stopPropagation();
          }
        }}
      >
        <div className={s.rig} ref={rigRef}>
          <div className={s.camera} ref={cameraRef}>
            <div className={s.cube} ref={cubeRef} data-cube="">
              {/* The rounded edges and corners that make the die one solid object. */}
              {EDGES.map((edge, i) => (
                <div
                  key={edge.key}
                  ref={(el) => {
                    edgeEls.current[i] = el;
                  }}
                  className={s.edge}
                  style={
                    {
                      "--tone-a": `var(--face-${edge.toneA})`,
                      "--tone-b": `var(--face-${edge.toneB})`,
                    } as CSSProperties
                  }
                  data-part=""
                  aria-hidden="true"
                />
              ))}
              {CORNERS.map((corner, i) => (
                <div
                  key={corner.key}
                  ref={(el) => {
                    cornerEls.current[i] = el;
                  }}
                  className={s.corner}
                  data-part=""
                  aria-hidden="true"
                />
              ))}

              {faces.map((f) => (
                <DieFace
                  key={f.n}
                  face={f}
                  usable={f.n === active && inside === null}
                  arrival={arrival?.n === f.n ? arrival.how : undefined}
                  register={registerFace}
                  onOpen={openFace}
                  onTurn={goTo}
                />
              ))}

              <div
                ref={lidUnderRef}
                className={s.lidUnder}
                data-tone={inside ? PLACEMENT[inside].tone : undefined}
                hidden={!inside}
                aria-hidden="true"
              />

              <Interior
                faces={faces}
                inside={inside}
                roomFace={roomFace}
                wallRef={farWallRef}
                reducedMotion={reduced}
                onStepOut={stepOut}
              />
            </div>
          </div>

          <TurnArrows active={active} labels={labels} interactive={outsideUi} onTurn={goTo} />
        </div>
      </div>

      <Dock active={active} labels={labels} interactive={outsideUi} moved={moved} onGo={goTo} />

      <p className={s.srOnly} aria-live="polite">
        {!ready
          ? ""
          : insideSpec
            ? `Inside ${insideSpec.label}`
            : `${byNumber[active].label}, face ${active} of 6`}
      </p>
    </main>
  );
}
