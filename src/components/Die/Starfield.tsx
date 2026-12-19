"use client";

import { useEffect, useRef, type RefObject } from "react";
import { toCssMatrix, type Quat } from "@/lib/quaternion";
import { FACE_NUMBERS, PLACEMENT } from "@/lib/die";
import styles from "./Die.module.css";

export interface ViewState {
  /** Where the camera is looking: the die's orientation (plus any lean). */
  q: Quat;
  /** Changes the field of view as the camera travels inside. */
  warp: number;
  /** Camera distance from the die's centre, in die sizes. */
  camDist: number;
  /** The CSS perspective, in die sizes. */
  lens: number;
  /** The die's size in pixels. */
  size: number;
}

type Vec = [number, number, number];

/** Which of the theme's star colours: most stars, a few accent ones, some tinted. */
type StarTone = 0 | 1 | 2;

interface Star {
  v: Vec;
  size: number;
  alpha: number;
  phase: number;
  speed: number;
  tone: StarTone;
  spikes: boolean;
}

/** Which of the theme's glow colours: the four nebulae, or the Milky Way. */
type GlowTone = 0 | 1 | 2 | 3 | "milky";

interface Glow {
  v: Vec;
  radius: number;
  tone: GlowTone;
  /** Before the theme's nebula strength. */
  alpha: number;
}

interface Mote {
  /** Position around the die, in die sizes. */
  p: Vec;
  size: number;
  alpha: number;
  /** Last screen position, for motion streaks. */
  sx: number;
  sy: number;
  seen: boolean;
}

/** Deterministic so the sky is the same on every visit. */
function seeded(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function unit(x: number, y: number, z: number): Vec {
  const l = Math.hypot(x, y, z);
  return [x / l, y / l, z / l];
}

interface SkyColours {
  /** Most stars, a few accent stars, and some tinted ones. */
  stars: [string, string, string];
  /** Four nebula colours as space-separated RGB, e.g. "15 90 104". */
  nebulae: [string, string, string, string];
  milkyWay: string;
  strength: number;
}

/** The current theme's sky, from the CSS tokens in globals.css. */
function readSkyColours(): SkyColours {
  const css = getComputedStyle(document.documentElement);
  const v = (name: string) => css.getPropertyValue(name).trim();
  return {
    stars: [v("--star-a") || "#e8f5f2", v("--star-b") || "#7fffd4", v("--star-c") || "#a8ccff"],
    nebulae: [
      v("--nebula-a") || "15 90 104",
      v("--nebula-b") || "20 79 138",
      v("--nebula-c") || "61 78 97",
      v("--nebula-d") || "40 140 130",
    ],
    milkyWay: v("--milky-way") || "190 235 230",
    strength: Number.parseFloat(v("--nebula-strength")) || 1,
  };
}

/** Tilt of the Milky Way across the sky. */
const BAND = unit(0.35, 1, 0.4);

/**
 * Where everything in the sky is, the same for every theme: colours are
 * looked up from the theme's palette as it is drawn, so a new theme only
 * repaints the sky.
 */
function makeSky(density: number) {
  const rand = seeded(1729);
  const gauss = () => (rand() + rand() + rand() - 1.5) / 1.5;

  const stars: Star[] = [];
  for (let i = 0; i < Math.round(1100 * Math.max(0.6, density)); i++) {
    const u = rand() * 2 - 1;
    const t = rand() * Math.PI * 2;
    const r = Math.sqrt(1 - u * u);
    const mag = rand();
    const tinted = rand();
    const size = 0.28 + mag ** 5 * 1.65;
    stars.push({
      v: [r * Math.cos(t), r * Math.sin(t), u],
      size,
      alpha: 0.22 + mag * 0.78,
      phase: rand() * Math.PI * 2,
      speed: 0.4 + rand() * 1.4,
      tone: tinted < 0.08 ? 1 : tinted < 0.2 ? 2 : 0,
      spikes: size > 1.84,
    });
  }

  // The Milky Way: a dense, faint band of stars along a great circle, with a glow.
  const e1 = unit(BAND[1], -BAND[0], 0);
  const e2: Vec = [
    BAND[1] * e1[2] - BAND[2] * e1[1],
    BAND[2] * e1[0] - BAND[0] * e1[2],
    BAND[0] * e1[1] - BAND[1] * e1[0],
  ];
  const onBand = (theta: number, spread: number): Vec =>
    unit(
      Math.cos(theta) * e1[0] + Math.sin(theta) * e2[0] + spread * BAND[0],
      Math.cos(theta) * e1[1] + Math.sin(theta) * e2[1] + spread * BAND[1],
      Math.cos(theta) * e1[2] + Math.sin(theta) * e2[2] + spread * BAND[2],
    );
  const dust: Star[] = [];
  for (let i = 0; i < Math.round(2400 * density); i++) {
    const spread = gauss() * 0.11;
    dust.push({
      v: onBand(rand() * Math.PI * 2, spread),
      size: 0.3 + rand() * 0.55,
      alpha: (0.12 + rand() * 0.4) * (1 - Math.min(1, Math.abs(spread) * 5)),
      phase: 0,
      speed: 0,
      tone: 0,
      spikes: false,
    });
  }

  const glows: Glow[] = [
    // Nebulae: mostly behind the die at rest, some only seen once you turn.
    { v: unit(-0.55, -0.35, -1), radius: 0.95, tone: 0, alpha: 0.55 },
    { v: unit(0.7, 0.45, -1), radius: 0.8, tone: 1, alpha: 0.5 },
    { v: unit(0.15, -0.9, -0.4), radius: 0.7, tone: 2, alpha: 0.45 },
    { v: unit(1, -0.2, 0.3), radius: 0.85, tone: 0, alpha: 0.5 },
    { v: unit(-1, 0.4, 0.5), radius: 0.9, tone: 1, alpha: 0.5 },
    { v: unit(-0.2, 0.3, 1), radius: 1, tone: 0, alpha: 0.45 },
    { v: unit(0.3, 1, 0.1), radius: 0.75, tone: 3, alpha: 0.3 },
  ];
  for (let i = 0; i < 56; i++) {
    glows.push({
      v: onBand((i / 56) * Math.PI * 2 + rand() * 0.08, gauss() * 0.04),
      radius: 0.16 + rand() * 0.16,
      tone: i % 5 === 0 ? 3 : "milky",
      alpha: 0.05 + rand() * 0.06,
    });
  }

  // Dust close to the die, between it and where the camera flies in from.
  const motes: Mote[] = [];
  while (motes.length < Math.round(260 * Math.max(0.6, density))) {
    const p: Vec = [(rand() * 2 - 1) * 7, (rand() * 2 - 1) * 5, -6 + rand() * 30];
    if (Math.abs(p[0]) < 1.6 && Math.abs(p[1]) < 1.6 && Math.abs(p[2]) < 4.5) continue;
    motes.push({ p, size: 0.5 + rand() * 1.1, alpha: 0.25 + rand() * 0.5, sx: 0, sy: 0, seen: false });
  }

  return { stars, dust, glows, motes };
}

export function Starfield({
  view,
  reducedMotion,
  theme,
}: {
  view: RefObject<ViewState>;
  reducedMotion: boolean;
  /** Changing theme repaints the same sky in the new colours. */
  theme: string;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const nebulaRef = useRef<HTMLDivElement>(null);
  /** The current theme's colours, and whether the sky needs repainting in them. */
  const palette = useRef<SkyColours | null>(null);
  const repaint = useRef(true);

  // A new theme: new colours for the same sky.
  useEffect(() => {
    palette.current = readSkyColours();
    repaint.current = true;
  }, [theme]);

  useEffect(() => {
    const nebula = nebulaRef.current;
    const skybox = nebula?.parentElement;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    const cache = document.createElement("canvas");
    const cctx = cache.getContext("2d");
    if (!nebula || !skybox || !canvas || !ctx || !cctx) return;

    // Fewer stars on small screens: same look, less work for a phone.
    const density = Math.min(1.2, Math.max(0.4, (window.innerWidth * window.innerHeight) / (1440 * 900)));
    const sky = makeSky(density);
    palette.current ??= readSkyColours();
    const colours = () => palette.current ?? readSkyColours();
    // Bright stars twinkle; everything else is drawn once into a cache and
    // redrawn only when the camera moves.
    const bright = sky.stars.filter((st) => st.size >= 1);
    const dim = sky.stars.filter((st) => st.size < 1);

    let w = 0;
    let h = 0;
    let dpr = 1;
    let raf = 0;
    let last: number[] | null = null;
    let wasMoving = false;
    let lastFrame = 0;

    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = window.innerWidth;
      h = window.innerHeight;
      for (const c of [canvas, cache]) {
        c.width = Math.round(w * dpr);
        c.height = Math.round(h * dpr);
      }
      last = null;
      for (const m of sky.motes) m.seen = false;
    };
    resize();
    window.addEventListener("resize", resize);

    /** Rotation matrix rows for the current view. */
    const matrix = (q: Quat) => {
      const [qw, qx, qy, qz] = q;
      return [
        1 - 2 * (qy * qy + qz * qz), 2 * (qx * qy - qz * qw), 2 * (qx * qz + qy * qw),
        2 * (qx * qy + qz * qw), 1 - 2 * (qx * qx + qz * qz), 2 * (qy * qz - qx * qw),
        2 * (qx * qz - qy * qw), 2 * (qy * qz + qx * qw), 1 - 2 * (qx * qx + qy * qy),
      ];
    };

    /** Everything that only changes when the camera moves. */
    const drawStill = (r: number[], focal: number, streaks: boolean) => {
      const [r00, r01, r02, r10, r11, r12, r20, r21, r22] = r;
      const { camDist, lens, size } = view.current;
      const cx = w / 2;
      const cy = h / 2;
      cctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      cctx.clearRect(0, 0, w, h);
      const { stars: starColours, nebulae, milkyWay, strength } = colours();

      // Nebulae and the Milky Way's glow, additively, so they bloom where they overlap.
      cctx.globalCompositeOperation = "lighter";
      for (const n of sky.glows) {
        const [x, y, z] = n.v;
        const depth = -(r20 * x + r21 * y + r22 * z);
        if (depth < 0.15) continue;
        const sx = cx + (focal * (r00 * x + r01 * y + r02 * z)) / depth;
        const sy = cy + (focal * (r10 * x + r11 * y + r12 * z)) / depth;
        const radius = (focal * n.radius) / depth;
        if (sx + radius < 0 || sx - radius > w || sy + radius < 0 || sy - radius > h) continue;
        const a = Math.min(1, n.alpha * strength * Math.min(1, depth * 1.4));
        const rgb = n.tone === "milky" ? milkyWay : nebulae[n.tone];
        const g = cctx.createRadialGradient(sx, sy, 0, sx, sy, radius);
        g.addColorStop(0, `rgb(${rgb} / ${a})`);
        g.addColorStop(0.45, `rgb(${rgb} / ${a * 0.35})`);
        g.addColorStop(1, `rgb(${rgb} / 0)`);
        cctx.fillStyle = g;
        cctx.fillRect(sx - radius, sy - radius, radius * 2, radius * 2);
      }
      cctx.globalCompositeOperation = "source-over";

      // The Milky Way's stars: many, tiny, one colour.
      cctx.fillStyle = `rgb(${milkyWay})`;
      for (const s of sky.dust) {
        const [x, y, z] = s.v;
        const depth = -(r20 * x + r21 * y + r22 * z);
        if (depth < 0.08) continue;
        const sx = cx + (focal * (r00 * x + r01 * y + r02 * z)) / depth;
        if (sx < -2 || sx > w + 2) continue;
        const sy = cy + (focal * (r10 * x + r11 * y + r12 * z)) / depth;
        if (sy < -2 || sy > h + 2) continue;
        cctx.globalAlpha = s.alpha;
        cctx.fillRect(sx, sy, s.size, s.size);
      }

      for (const s of dim) {
        const [x, y, z] = s.v;
        const depth = -(r20 * x + r21 * y + r22 * z);
        if (depth < 0.08) continue;
        const sx = cx + (focal * (r00 * x + r01 * y + r02 * z)) / depth;
        if (sx < -2 || sx > w + 2) continue;
        const sy = cy + (focal * (r10 * x + r11 * y + r12 * z)) / depth;
        if (sy < -2 || sy > h + 2) continue;
        cctx.globalAlpha = s.alpha * 0.86;
        cctx.fillStyle = starColours[s.tone];
        cctx.fillRect(sx, sy, s.size + 0.4, s.size + 0.4);
      }

      // Dust near the die: it has depth, so it streams past when the camera moves.
      cctx.strokeStyle = starColours[0];
      cctx.fillStyle = starColours[0];
      cctx.lineCap = "round";
      const pixels = size * lens;
      for (const m of sky.motes) {
        const [x, y, z] = m.p;
        const px = r00 * x + r01 * y + r02 * z;
        const py = r10 * x + r11 * y + r12 * z;
        const pz = r20 * x + r21 * y + r22 * z;
        const depth = camDist - pz;
        if (depth < 0.35 || depth > 34) {
          m.seen = false;
          continue;
        }
        const sx = cx + (px * pixels) / depth;
        const sy = cy + (py * pixels) / depth;
        if (sx < -40 || sx > w + 40 || sy < -40 || sy > h + 40) {
          m.seen = false;
          continue;
        }
        const near = Math.min(1, 3.2 / depth);
        const dotSize = Math.max(0.5, m.size * near * 1.6);
        cctx.globalAlpha = m.alpha * Math.min(1, near * 1.2);
        const moved = Math.hypot(sx - m.sx, sy - m.sy);
        if (streaks && m.seen && moved > 2 && moved < 400) {
          // Motion streak, as a camera would catch it.
          cctx.lineWidth = dotSize;
          cctx.beginPath();
          cctx.moveTo(m.sx, m.sy);
          cctx.lineTo(sx, sy);
          cctx.stroke();
        } else {
          cctx.beginPath();
          cctx.arc(sx, sy, dotSize / 2, 0, Math.PI * 2);
          cctx.fill();
        }
        m.sx = sx;
        m.sy = sy;
        m.seen = true;
      }
      cctx.globalAlpha = 1;
    };

    /** Bright stars, with halos and spikes, twinkling every frame. */
    const drawBright = (r: number[], focal: number, time: number) => {
      const [r00, r01, r02, r10, r11, r12, r20, r21, r22] = r;
      const cx = w / 2;
      const cy = h / 2;
      const t = time / 1000;
      const starColours = colours().stars;
      for (const s of bright) {
        const [x, y, z] = s.v;
        const depth = -(r20 * x + r21 * y + r22 * z);
        if (depth < 0.08) continue;
        const sx = cx + (focal * (r00 * x + r01 * y + r02 * z)) / depth;
        if (sx < -12 || sx > w + 12) continue;
        const sy = cy + (focal * (r10 * x + r11 * y + r12 * z)) / depth;
        if (sy < -12 || sy > h + 12) continue;
        const twinkle = reducedMotion ? 1 : 0.72 + 0.28 * Math.sin(t * s.speed + s.phase);
        const a = s.alpha * twinkle;
        ctx.fillStyle = starColours[s.tone];
        const halo = ctx.createRadialGradient(sx, sy, 0, sx, sy, s.size * 5);
        halo.addColorStop(0, starColours[s.tone]);
        halo.addColorStop(1, "transparent");
        ctx.globalAlpha = a * 0.25;
        ctx.fillStyle = halo;
        ctx.fillRect(sx - s.size * 5, sy - s.size * 5, s.size * 10, s.size * 10);
        ctx.fillStyle = starColours[s.tone];
        ctx.globalAlpha = a;
        ctx.beginPath();
        ctx.arc(sx, sy, s.size * 0.8, 0, Math.PI * 2);
        ctx.fill();
        if (s.spikes) {
          const len = s.size * 5;
          ctx.globalAlpha = a * 0.45;
          ctx.fillRect(sx - len, sy - 0.4, len * 2, 0.8);
          ctx.fillRect(sx - 0.4, sy - len, 0.8, len * 2);
        }
      }
      ctx.globalAlpha = 1;
    };

    const draw = (time: number) => {
      raf = requestAnimationFrame(draw);
      const v = view.current;
      const key = [...v.q, v.warp, v.camDist, v.lens, v.size];
      const moving = !last || key.some((k, i) => Math.abs(k - last![i]) > 1e-6);
      const settling = !moving && wasMoving;
      const recolour = repaint.current;
      // Still and nothing to twinkle (or twinkling at ~30fps): skip this frame.
      if (!moving && !settling && !recolour && (reducedMotion ? last !== null : time - lastFrame < 33)) return;
      lastFrame = time;
      repaint.current = false;

      const r = matrix(v.q);
      // The camera sits at the centre of a skybox. Its six textured planes
      // use the same lens and orientation as the stars projected below.
      const focal = Math.max(w, h) * 0.6 * (0.3 + 0.7 * v.warp);
      if (moving) nebula.style.transform = `translateZ(var(--radius)) ${toCssMatrix(v.q)}`;
      if (!last || v.warp !== last[4]) skybox.style.setProperty("--radius", `${focal}px`);
      // On the frame the camera stops, redraw once more without motion streaks.
      if (moving || settling || recolour) drawStill(r, focal, moving);
      last = key;
      wasMoving = moving;

      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(cache, 0, 0);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      drawBright(r, focal, time);
    };
    raf = requestAnimationFrame(draw);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
    };
  }, [view, reducedMotion]);

  return (
    <div className={styles.universe} aria-hidden="true">
      <div className={styles.skybox}>
        <div ref={nebulaRef} className={styles.nebula}>
          {FACE_NUMBERS.map((n) => (
            <div
              key={n}
              className={styles.cloud}
              style={{ transform: `${PLACEMENT[n].css} translateZ(calc(-1 * var(--radius)))` }}
            />
          ))}
        </div>
      </div>
      <canvas ref={canvasRef} className={styles.sky} />
    </div>
  );
}
