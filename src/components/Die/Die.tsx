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
  fromAxisAngle,
  multiply,
  rotX,
  rotY,
  rotate,
  type Quat,
} from "@/lib/quaternion";
import { WAIT_FOR_ENTER, armSound, setSound, sfx } from "@/lib/sound";
import {
  DEFAULT_THEME,
  canSweep,
  readTheme,
  subscribeTheme,
  themeFading,
  writeTheme,
  type ThemeId,
} from "@/lib/themes";
import { REDUCED_MOTION_QUERY, useReducedMotion } from "@/lib/useReducedMotion";
import {
  BURST_AT,
  FLARE_AT,
  SPIN_MS,
  SWEEP_EASE,
  SWEEP_MS,
  WIND_UP_S,
  colourChange,
  flare,
  sendRing,
  spinPose,
  sweepFrom,
  tintFlare,
  type ColourChange,
} from "./colourChange";
import { Dock, TopBar, TurnArrows } from "./Controls";
import { DieFace } from "./DieFace";
import { CORNERS, EDGES, partTransforms } from "./geometry";
import { Interior } from "./Interior";
import { clamp } from "./motion";
import {
  CLOSE_MS,
  FLY_IN_AXIS,
  FLY_IN_DISTANCE,
  FLY_IN_LANDS_S,
  FLY_IN_MS,
  FLY_IN_TURNS,
  HALF_DEPTH,
  LANDS_AT,
  OPEN_MS,
  OUTSIDE_LENS,
  TILT_DEG,
  cameraFor,
  flyInPose,
  stepLean,
  turnBetween,
  turnPose,
  waitingPose,
  waitingTurns,
  type FlyIn,
  type Lean,
  type Turn,
} from "./moves";
import { paintDie, type DieParts } from "./paint";
import { Starfield, type ViewState } from "./Starfield";
import type { Arrival, FaceSpec, Labels } from "./types";
import s from "./Die.module.css";

export type { FaceSpec } from "./types";

/** Before the page runs, waiting on the Enter screen, flying in, and ready. */
type Phase = "pre" | "waiting" | "intro" | "ready";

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

/** The die's layout width in pixels, unaffected by any 3D transform. */
const layoutWidth = (el: HTMLElement) => Number.parseFloat(getComputedStyle(el).width) || el.offsetWidth;

export function Die({
  faces,
  welcome,
}: {
  faces: FaceSpec[];
  /** Shown on the Enter screen while the die waits far away (WAIT_FOR_ENTER in sound.ts). */
  welcome?: { title: string; subtitle: string };
}) {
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
  /** The colour just picked, shown as selected before the die bursts into it. */
  const [picked, setPicked] = useState<ThemeId | null>(null);
  /** The Enter screen: up until the visitor enters, fading as the die flies in, then gone. */
  const [gate, setGate] = useState<"open" | "leaving" | "gone">(welcome && WAIT_FOR_ENTER ? "open" : "gone");
  /** Faces that have already turned to you during this visit. */
  const seen = useRef(new Set<FaceNumber>());

  const rigRef = useRef<HTMLDivElement>(null);
  const cameraRef = useRef<HTMLDivElement>(null);
  const cubeRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<HTMLDivElement>(null);
  const farWallRef = useRef<HTMLElement>(null);
  /** A flash of light over the die, and the ring at the edge of a colour sweep. */
  const flareRef = useRef<HTMLDivElement>(null);
  const ringRef = useRef<HTMLDivElement>(null);
  /** Everything paintDie() writes to; the edges and corners are re-placed when the die is resized. */
  const parts = useRef<DieParts>({
    faces: {},
    lights: {},
    edges: [],
    corners: [],
    lidUnder: null,
    placed: partTransforms(520),
  });
  /** The theme's gloss and rim strengths, read from CSS when the theme changes. */
  const strengths = useRef({ gloss: 0.1, rim: 0.5 });

  // Animation state lives in refs so a turn never re-renders React.
  const view = useRef<ViewState>({ q: IDENTITY, warp: 1, camDist: OUTSIDE_LENS + HALF_DEPTH, lens: OUTSIDE_LENS, size: 520 });
  const shownQ = useRef<Quat>(IDENTITY);
  const shownZ = useRef(0);
  /** Any spin on top of the orientation (the fly-in, a colour change). */
  const shownSpin = useRef<Quat>(IDENTITY);
  /** How far the die alone has dipped back; the sky does not follow it. */
  const dip = useRef(0);
  const activeRef = useRef<FaceNumber>(1);
  const turn = useRef<Turn | null>(null);
  const flyIn = useRef<FlyIn | null>(null);
  /** When the die began waiting far away for the visitor to enter. */
  const waiting = useRef<number | null>(null);
  /** When the waiting tumble was last painted: it is slow, so 30 frames a second is plenty. */
  const waitPainted = useRef(0);
  const change = useRef<ColourChange | null>(null);
  const drag = useRef<Drag | null>(null);
  const opening = useRef<Opening | null>(null);
  const openness = useRef(0);
  const lens = useRef(OUTSIDE_LENS);
  const forward = useRef(0);
  const lidFace = useRef<FaceNumber | null>(null);
  const lidDeg = useRef(0);
  const lean = useRef<Lean>({ x: 0, y: 0, tx: 0, ty: 0, lastMove: 0, lastFrame: 0 });
  const opener = useRef<HTMLElement | null>(null);
  const raf = useRef(0);
  const size = useRef(520);
  const reducedRef = useRef(false);
  const suppressClickUntil = useRef(0);
  const wheel = useRef({ acc: 0, last: 0, lockUntil: 0 });

  /** Write a pose to the die (paint.ts), and tell the sky where the camera is. */
  const paint = useCallback((q: Quat, z: number, spin: Quat = IDENTITY) => {
    const l = lean.current;
    const leaning = l.x === 0 && l.y === 0 ? IDENTITY : multiply(rotY(l.y), rotX(l.x));
    const open = lidFace.current && lidDeg.current !== 0 ? { face: lidFace.current, deg: lidDeg.current } : null;
    paintDie(parts.current, {
      shown: multiply(leaning, multiply(spin, q)),
      lift: z + dip.current,
      lid: open,
      size: size.current,
      strengths: strengths.current,
    });
    view.current.q = multiply(leaning, q);
    view.current.camDist = lens.current + HALF_DEPTH - z / size.current - forward.current;
    view.current.lens = lens.current;
    view.current.size = size.current;
  }, []);

  /** Place the lid and the camera for an openness between 0 (outside) and 1 (inside); see cameraFor. */
  const applyOpenness = useCallback((p: number) => {
    openness.current = p;
    const cam = cameraFor(p);
    lidDeg.current = cam.lidDeg;
    lens.current = cam.lens;
    forward.current = cam.ahead;
    view.current.warp = cam.warp;
    const rig = rigRef.current;
    const camera = cameraRef.current;
    if (!rig || !camera) return;
    if (p <= 0) {
      rig.style.perspective = "";
      camera.style.transform = "";
      return;
    }
    rig.style.perspective = `${(cam.lens * size.current).toFixed(2)}px`;
    camera.style.transform = `translateZ(${((cam.ahead - HALF_DEPTH) * size.current).toFixed(2)}px)`;
  }, []);

  /** Each theme sets how glossy the die is and how strong its rim light is. */
  const readStrengths = useCallback(() => {
    // From the die itself, which may still be keeping its old theme.
    const css = getComputedStyle(sceneRef.current ?? document.documentElement);
    strengths.current = {
      gloss: Number.parseFloat(css.getPropertyValue("--gloss-strength")) || 0.1,
      rim: Number.parseFloat(css.getPropertyValue("--rim-strength")) || 0.5,
    };
  }, []);

  /**
   * The moment the die bursts into a new colour. With a sweep, the page has
   * its new colours already and the sweep sets off now by itself, so the die
   * only lets go of its old ones. Without one, the colours change here.
   * Either way a glowing ring runs out from the die.
   */
  const burstInto = useCallback(
    (c: ColourChange) => {
      sfx.burst(c.theme);
      if (c.swept) {
        if (sceneRef.current) delete sceneRef.current.dataset.theme;
        readStrengths();
      } else {
        writeTheme(c.theme);
      }
      sendRing(ringRef.current, sweepFrom(rigRef.current));
    },
    [readStrengths],
  );

  /** Run the frame loop until every running animation has settled. */
  const kick = useCallback(() => {
    if (raf.current) return;
    const loop = (now: number) => {
      let q = shownQ.current;
      let z = 0;
      let spin: Quat = IDENTITY;
      let warp: number | null = null;

      const m = turn.current;
      if (m) {
        const t = clamp((now - m.start) / m.duration, 0, 1);
        ({ q, z } = turnPose(m, t));
        if (!m.landed && t >= LANDS_AT) {
          m.landed = true;
          sfx.land(m.soft ? 0.5 : 1);
        }
        if (t >= 1) turn.current = null;
      }

      if (waiting.current !== null) {
        ({ z, spin, warp } = waitingPose(now - waiting.current, size.current));
      }

      const i = flyIn.current;
      if (i) {
        const t = clamp((now - i.start) / i.duration, 0, 1);
        const pose = flyInPose(i, t);
        z += pose.z;
        spin = pose.spin;
        warp = pose.warp;
        if (t >= 1) {
          flyIn.current = null;
          setPhase("ready");
        }
      }

      const c = change.current;
      dip.current = 0;
      if (c) {
        const t = clamp((now - c.start) / SPIN_MS, 0, 1);
        const pose = spinPose(t, size.current);
        spin = multiply(pose.spin, spin);
        dip.current = pose.dip;
        if (!c.flared && t >= FLARE_AT) {
          c.flared = true;
          flare(flareRef.current);
        }
        if (!c.burst && t >= BURST_AT) {
          c.burst = true;
          burstInto(c);
        }
        if (t >= 1) {
          spin = IDENTITY;
          dip.current = 0;
          change.current = null;
          sfx.land(0.8);
          if (c.next && c.next !== readTheme()) {
            // A colour picked after the burst: change again, straight away.
            change.current = colourChange(c.next, now);
            tintFlare(flareRef.current, c.next);
            sfx.windUp(WIND_UP_S);
            setPicked(c.next);
          } else {
            setPicked(null);
          }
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
            sfx.land(0.7);
          }
        }
      }

      // Lean toward the mouse, and relax flat when it rests. Hold the lean
      // through a colour sweep, so the die does not move under it.
      const l = lean.current;
      const dt = l.lastFrame ? Math.min(64, now - l.lastFrame) : 16;
      l.lastFrame = now;
      const leaning = stepLean(l, now, dt, themeFading());

      // After a fly-in that was cut short, let the stars ease back to normal.
      if (warp === null && !flyIn.current && view.current.warp < 1) {
        warp = Math.min(1, view.current.warp + dt / 700);
      }

      shownQ.current = q;
      shownZ.current = z;
      shownSpin.current = spin;
      if (warp !== null) view.current.warp = warp;
      // The waiting tumble is slow: every other frame is plenty, and halves the work.
      const onlyWaiting = waiting.current !== null && !turn.current && !flyIn.current && !change.current && !opening.current;
      if (!onlyWaiting || now - waitPainted.current >= 30) {
        waitPainted.current = now;
        paint(q, z, spin);
      }

      const warping = view.current.warp < 1;
      const moving = turn.current || flyIn.current || waiting.current !== null || change.current || opening.current;
      if (moving || leaning || warping) {
        raf.current = requestAnimationFrame(loop);
      } else {
        raf.current = 0;
        l.lastFrame = 0;
      }
    };
    raf.current = requestAnimationFrame(loop);
  }, [applyOpenness, burstInto, paint]);

  /** Pick a colour theme: the die spins up and bursts into it (colourChange.ts). */
  const pickTheme = useCallback(
    (id: ThemeId) => {
      const c = change.current;
      if (c) {
        // Still winding up: burst into this one instead. Already burst: play it next.
        if (c.burst) {
          c.next = id;
        } else {
          c.theme = id;
          tintFlare(flareRef.current, id);
        }
        setPicked(id);
        return;
      }
      if (id === readTheme()) return;
      if (reducedRef.current) {
        writeTheme(id);
        sfx.chime(id);
        return;
      }
      const next = colourChange(id);
      change.current = next;
      tintFlare(flareRef.current, id);
      setPicked(id);
      if (!canSweep()) {
        sfx.windUp(WIND_UP_S);
        kick();
        return;
      }
      // Change the page's colours now, out of sight, and set the sweep to go
      // off at the burst. The spin starts once that is done.
      void writeTheme(id, {
        ...sweepFrom(rigRef.current),
        delay: BURST_AT * SPIN_MS,
        duration: SWEEP_MS,
        easing: SWEEP_EASE,
        keep: sceneRef.current,
      }).then((swept) => {
        next.swept = swept;
        next.start = performance.now();
        sfx.windUp(WIND_UP_S);
        kick();
      });
    },
    [kick],
  );

  /** Turn the die so `target` faces the viewer. */
  const goTo = useCallback(
    (target: FaceNumber, { settle = false }: { settle?: boolean } = {}) => {
      if (lidFace.current || waiting.current !== null) return;
      if (flyIn.current) {
        // Take over from the fly-in exactly where the die is now.
        shownQ.current = multiply(shownSpin.current, shownQ.current);
        shownSpin.current = IDENTITY;
        flyIn.current = null;
        setPhase("ready");
      }
      const to = restingOrientation(target);
      activeRef.current = target;
      setActive(target);

      // How much of the face already shows: 1 facing you, 0 edge-on. A face
      // half dragged into view, or turned back to mid-turn, is already
      // visible, so hiding its text to conjure it would look like a glitch.
      const [side, , facing] = rotate(shownQ.current, normalOf(target));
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
        turn.current = null;
        shownQ.current = to;
        shownZ.current = 0;
        paint(to, 0);
        sfx.land(settle ? 0.5 : 1);
        return;
      }

      // The whoosh comes from the side the new face is on.
      if (!settle) sfx.turn(side);
      const from = shownQ.current;
      turn.current = turnBetween(from, to, shownZ.current, size.current, angleBetween(from, to), settle);
      kick();
    },
    [byNumber, kick, paint],
  );

  /** Fly in from deep space, from a tumble `turns` in, onto the face toward you. */
  const flyInNow = useCallback(
    (turns: number) => {
      view.current.warp = 0;
      flyIn.current = {
        start: performance.now(),
        duration: FLY_IN_MS,
        distance: size.current * FLY_IN_DISTANCE,
        axis: FLY_IN_AXIS,
        turns,
      };
      setPhase("intro");
      sfx.enter(FLY_IN_LANDS_S);
      seen.current.add(activeRef.current);
      setArrival({ n: activeRef.current, how: "intro" });
      kick();
    },
    [kick],
  );

  /** Leave the Enter screen: the die flies in from where it was tumbling. */
  const enter = useCallback(
    (withSound: boolean) => {
      const since = waiting.current;
      if (since === null) return;
      if (!withSound) setSound(false);
      waiting.current = null;
      setGate("leaving");
      flyInNow(waitingTurns(performance.now() - since));
    },
    [flyInNow],
  );

  // The Enter screen fades out as the die flies in, then goes.
  useEffect(() => {
    if (gate !== "leaving") return;
    const id = window.setTimeout(() => setGate("gone"), 700);
    return () => window.clearTimeout(id);
  }, [gate]);

  /* ---------- opening a face and stepping inside ---------- */

  const openFace = useCallback(
    (n: FaceNumber) => {
      if (waiting.current !== null || flyIn.current || turn.current || change.current || n !== activeRef.current) return;
      if (lidFace.current && lidFace.current !== n) return;
      if (!opener.current) {
        opener.current =
          document.activeElement instanceof HTMLElement && document.activeElement !== document.body
            ? document.activeElement
            : (parts.current.faces[n]?.querySelector<HTMLElement>("[data-open]") ?? null);
      }
      lidFace.current = n;
      setInside(n);
      setMoved(true);
      sfx.open();
      // Stand straight in front of the opening before going in.
      Object.assign(lean.current, { tx: 0, ty: 0, x: 0, y: 0 });

      if (reducedRef.current) {
        applyOpenness(1);
        paint(shownQ.current, 0);
        return;
      }
      const from = openness.current;
      opening.current = { from, to: 1, start: performance.now(), duration: Math.max(1, OPEN_MS * (1 - from)) };
      kick();
    },
    [applyOpenness, kick, paint],
  );

  const stepOut = useCallback(() => {
    if (!lidFace.current) return;
    sfx.close();
    if (reducedRef.current) {
      applyOpenness(0);
      lidFace.current = null;
      paint(shownQ.current, 0);
      setInside(null);
      sfx.land(0.7);
      return;
    }
    const from = openness.current;
    opening.current = { from, to: 0, start: performance.now(), duration: Math.max(1, CLOSE_MS * from) };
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
        parts.current.placed = partTransforms(width);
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

      const wait = WAIT_FOR_ENTER && !!welcome && !reducedRef.current && document.documentElement.dataset.enter !== "skip";
      if (!wait) setGate("gone");
      if (reducedRef.current) {
        paint(q0, 0);
        setPhase("ready");
        return;
      }
      if (wait) {
        // Far away in deep space, tumbling slowly, until the visitor enters.
        view.current.warp = 0;
        waiting.current = performance.now();
        setPhase("waiting");
        kick();
        return;
      }
      flyInNow(FLY_IN_TURNS);
    });

    return () => {
      cancelAnimationFrame(start);
      cancelAnimationFrame(raf.current);
      raf.current = 0;
      ro.disconnect();
    };
  }, [faces, welcome, kick, paint, applyOpenness, flyInNow]);

  useEffect(() => {
    reducedRef.current = reduced;
  }, [reduced]);

  // Sound can start from the visitor's first click, tap or key press.
  useEffect(() => armSound(), []);

  // A new theme can change how glossy the die is.
  useEffect(() => {
    readStrengths();
    paint(shownQ.current, shownZ.current, shownSpin.current);
  }, [theme, paint, readStrengths]);

  /* ---------- keyboard ---------- */

  const onKey = useEffectEvent((e: KeyboardEvent) => {
    if (phase === "pre" || e.defaultPrevented) return;
    if (phase === "waiting") {
      // Any key enters, except moving between the Enter screen's own buttons.
      const own = e.target instanceof Element && e.target.closest("button");
      if (own || e.altKey || e.ctrlKey || e.metaKey || ["Tab", "Shift", "Control", "Alt", "Meta"].includes(e.key)) return;
      e.preventDefault();
      enter(true);
      return;
    }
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
    const l = lean.current;
    l.ty = nx * TILT_DEG;
    l.tx = -ny * TILT_DEG;
    l.lastMove = performance.now();
    kick();
  };

  const onRootPointerLeave = () => {
    // A colour sweep covers the page, which reads as the pointer leaving.
    if (themeFading()) return;
    lean.current.lastMove = 0;
    kick();
  };

  /* ---------- drag / swipe ---------- */

  const onPointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (phase !== "ready" || inside || turn.current) return;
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
    w.lockUntil = now + (turn.current?.duration ?? 500) + 120;
  };

  /** Keep each face's element and its light layers, for paintDie(). */
  const registerFace = useCallback((n: FaceNumber, el: HTMLElement | null) => {
    parts.current.faces[n] = el;
    const pick = (name: string) => el?.querySelector<HTMLElement>(`.${name}`);
    const gloss = pick(s.gloss);
    const rim = pick(s.rim);
    const shade = pick(s.shade);
    parts.current.lights[n] = gloss && rim && shade ? { gloss, rim, shade } : undefined;
  }, []);

  const labels = useMemo(
    () => Object.fromEntries(faces.map((f) => [f.n, f.label])) as Labels,
    [faces],
  );
  const ready = phase === "ready";
  const outsideUi = phase !== "pre" && phase !== "waiting" && inside === null;
  const insideSpec = inside ? byNumber[inside] : null;
  const roomFace = inside ?? active;

  return (
    <main
      className={s.root}
      data-phase={phase}
      data-inside={inside ? "" : undefined}
      data-gate={gate === "open" ? "" : undefined}
      onPointerMove={onRootPointerMove}
      onPointerLeave={onRootPointerLeave}
      onClick={(e) => {
        // On the Enter screen, a click or tap anywhere enters with sound.
        if (phase === "waiting" && !(e.target instanceof Element && e.target.closest("[data-quiet]"))) enter(true);
      }}
    >
      <Starfield view={view} reducedMotion={reduced} theme={theme} />

      <TopBar
        active={active}
        theme={picked ?? theme}
        interactive={outsideUi}
        onHome={() => goTo(1)}
        onPickTheme={pickTheme}
      />

      {/* The glowing edge of a new colour sweeping across the page. */}
      <div ref={ringRef} className={s.sweep} aria-hidden="true" />

      <div
        ref={sceneRef}
        className={s.scene}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        onWheel={onWheel}
        // A screenshot on a face would otherwise be dragged as an image, instead of turning the die.
        onDragStart={(e) => e.preventDefault()}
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
                    parts.current.edges[i] = el;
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
                    parts.current.corners[i] = el;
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
                  usable={f.n === active && inside === null && phase !== "waiting"}
                  arrival={arrival?.n === f.n ? arrival.how : undefined}
                  register={registerFace}
                  onOpen={openFace}
                  onTurn={goTo}
                />
              ))}

              <div
                ref={(el) => {
                  parts.current.lidUnder = el;
                }}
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

          {/* Light flaring over the die as it bursts into a new colour. */}
          <div ref={flareRef} className={s.flare} aria-hidden="true" />

          <TurnArrows active={active} labels={labels} interactive={outsideUi} onTurn={goTo} />
        </div>

        {welcome && gate !== "gone" && (
          <div className={s.welcome} data-welcome={gate}>
            <div className={s.welcomeTitle}>
              <p className={s.welcomeName}>{welcome.title}</p>
              <p className={s.welcomeRole}>{welcome.subtitle}</p>
            </div>
            <div className={s.welcomeActions}>
              <button type="button" className={s.enter} onClick={() => enter(true)}>
                Enter
              </button>
              <button type="button" className={s.enterQuiet} data-quiet="" onClick={() => enter(false)}>
                Enter without sound
              </button>
            </div>
          </div>
        )}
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
