import type { ThemeId } from "./themes";

/**
 * The die's sounds, made on the spot with the Web Audio API: oscillators and
 * filtered noise, with a little reverb for a sense of space. No files to
 * download.
 *
 * Browsers only allow sound after the visitor's first click, tap or key
 * press, so nothing plays before that (the fly-in on arrival is usually
 * silent). The speaker button turns sound off, and the choice is remembered.
 */

/** Whether first-time visitors hear sound (they can turn it off). */
export const SOUND_BY_DEFAULT = true;

/**
 * Hold the fly-in on an Enter screen until the visitor clicks, taps or
 * presses a key, so it can have sound: browsers block sound until then.
 * Visitors with sound off, or who ask for less motion, skip it.
 */
export const WAIT_FOR_ENTER = true;

const STORAGE_KEY = "die-sound";

/**
 * Runs in <head> before the page paints: marks the page when the Enter
 * screen is not wanted (sound off, or less motion), so it never flashes up.
 */
export const enterBootScript = `try{var s=localStorage.getItem(${JSON.stringify(STORAGE_KEY)});if(!${WAIT_FOR_ENTER}||(s===null?!${SOUND_BY_DEFAULT}:s!=="on")||matchMedia("(prefers-reduced-motion: reduce)").matches)document.documentElement.dataset.enter="skip"}catch(e){}`;

/* ---------- on or off, as a tiny store for useSyncExternalStore ---------- */

const listeners = new Set<() => void>();
let enabled: boolean | null = null;

export function subscribeSound(cb: () => void) {
  listeners.add(cb);
  return () => {
    listeners.delete(cb);
  };
}

export function soundOn(): boolean {
  if (enabled === null) {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      enabled = saved === null ? SOUND_BY_DEFAULT : saved === "on";
    } catch {
      enabled = SOUND_BY_DEFAULT;
    }
  }
  return enabled;
}

export function setSound(on: boolean) {
  enabled = on;
  try {
    localStorage.setItem(STORAGE_KEY, on ? "on" : "off");
  } catch {
    // Private mode or storage disabled: the choice lasts for this visit only.
  }
  listeners.forEach((l) => l());
  // Turning it on is a click, so the browser lets sound start here.
  if (on) {
    wake();
    sfx.on();
  }
}

/* ---------- the audio graph ---------- */

interface Rig {
  ac: AudioContext;
  out: GainNode;
  /** Send to the reverb. */
  verb: GainNode;
  noise: AudioBuffer;
}

let rig: Rig | null = null;

function build(): Rig | null {
  const Ctor =
    window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctor) return null;
  const ac = new Ctor();

  // Overall level, and a gentle limiter so overlapping sounds never clip.
  const out = ac.createGain();
  out.gain.value = 0.5;
  const limiter = ac.createDynamicsCompressor();
  limiter.threshold.value = -12;
  limiter.ratio.value = 6;
  out.connect(limiter).connect(ac.destination);

  // Reverb: two seconds of noise fading away, a cheap sense of a big space.
  const tail = ac.createBuffer(2, Math.floor(ac.sampleRate * 2.2), ac.sampleRate);
  for (let c = 0; c < 2; c++) {
    const d = tail.getChannelData(c);
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 3;
  }
  const convolver = ac.createConvolver();
  convolver.buffer = tail;
  const verb = ac.createGain();
  verb.gain.value = 0.9;
  verb.connect(convolver).connect(out);

  const noise = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate);
  const n = noise.getChannelData(0);
  for (let i = 0; i < n.length; i++) n[i] = Math.random() * 2 - 1;

  return { ac, out, verb, noise };
}

/** Start (or resume) audio. Only works during a click, tap or key press. */
function wake() {
  if (!rig) rig = build();
  if (rig && rig.ac.state === "suspended") void rig.ac.resume();
}

/**
 * Listen for the visitor's first click, tap or key press, which is when the
 * browser lets sound start. Returns a function that stops listening.
 */
export function armSound() {
  const events = ["pointerdown", "keydown", "touchend"] as const;
  const onGesture = () => {
    if (!soundOn()) return;
    wake();
    if (rig?.ac.state === "running") stop();
  };
  const stop = () => events.forEach((e) => window.removeEventListener(e, onGesture, true));
  events.forEach((e) => window.addEventListener(e, onGesture, true));
  return stop;
}

/** The rig, if sound is on and the browser has let it start. */
function live(): Rig | null {
  if (!soundOn() || !rig || rig.ac.state === "closed") return null;
  return rig;
}

/* ---------- building blocks ---------- */

/** Where a sound goes: panned, straight out, and partly into the reverb. */
function bus(r: Rig, t: number, pan: number, panTo: number | undefined, end: number, wet: number) {
  const panner = r.ac.createStereoPanner();
  panner.pan.setValueAtTime(pan, t);
  if (panTo !== undefined) panner.pan.linearRampToValueAtTime(panTo, end);
  panner.connect(r.out);
  if (wet > 0) {
    const send = r.ac.createGain();
    send.gain.value = wet;
    panner.connect(send).connect(r.verb);
  }
  return panner;
}

/** Rise to `peak` over `attack` seconds, then fade away over `decay`. */
function envelope(param: AudioParam, t: number, peak: number, attack: number, decay: number) {
  param.setValueAtTime(0.0001, t);
  param.exponentialRampToValueAtTime(peak, t + attack);
  param.exponentialRampToValueAtTime(0.0001, t + attack + decay);
}

interface ToneOptions {
  delay?: number;
  freq: number;
  /** Glide to this pitch over the whole sound. */
  to?: number;
  type?: OscillatorType;
  peak: number;
  attack?: number;
  decay: number;
  pan?: number;
  wet?: number;
}

function tone(r: Rig, { delay = 0, freq, to, type = "sine", peak, attack = 0.005, decay, pan = 0, wet = 0.2 }: ToneOptions) {
  const t = r.ac.currentTime + delay;
  const end = t + attack + decay;
  const osc = r.ac.createOscillator();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  if (to) osc.frequency.exponentialRampToValueAtTime(to, end);
  const gain = r.ac.createGain();
  envelope(gain.gain, t, peak, attack, decay);
  osc.connect(gain).connect(bus(r, t, pan, undefined, end, wet));
  osc.start(t);
  osc.stop(end + 0.05);
}

interface NoiseOptions {
  delay?: number;
  duration: number;
  /** The filter sweeps from one frequency to the other. */
  from: number;
  to: number;
  q?: number;
  filter?: BiquadFilterType;
  peak: number;
  attack?: number;
  pan?: number;
  panTo?: number;
  wet?: number;
}

function noise(
  r: Rig,
  { delay = 0, duration, from, to, q = 1, filter = "bandpass", peak, attack, pan = 0, panTo, wet = 0.2 }: NoiseOptions,
) {
  const t = r.ac.currentTime + delay;
  const end = t + duration;
  const rise = attack ?? duration * 0.4;
  const src = r.ac.createBufferSource();
  src.buffer = r.noise;
  src.loop = true;
  const f = r.ac.createBiquadFilter();
  f.type = filter;
  f.Q.value = q;
  f.frequency.setValueAtTime(from, t);
  f.frequency.exponentialRampToValueAtTime(to, end);
  const gain = r.ac.createGain();
  envelope(gain.gain, t, peak, rise, Math.max(0.01, duration - rise));
  src.connect(f).connect(gain).connect(bus(r, t, pan, panTo, end, wet));
  src.start(t, Math.random() * 1.5);
  src.stop(end + 0.05);
}

/** A chord for each theme, so every colour has its own sound when it arrives. */
const CHORDS: Record<ThemeId, number[]> = {
  teal: [523.25, 659.25, 783.99, 1174.66],
  ember: [587.33, 739.99, 880, 1318.51],
  aurora: [659.25, 830.61, 987.77, 1479.98],
  midnight: [440, 523.25, 659.25, 987.77],
  ivory: [392, 493.88, 587.33, 880],
};

function chord(r: Rig, theme: ThemeId, level: number, delay = 0) {
  CHORDS[theme].forEach((f, i) => {
    const pan = (i - 1.5) * 0.35;
    tone(r, { delay: delay + i * 0.045, freq: f, type: i % 2 ? "sine" : "triangle", peak: 0.1 * level, attack: 0.01, decay: 1.8, pan, wet: 0.55 });
    // A soft octave above, slightly out of tune, for shimmer.
    tone(r, { delay: delay + i * 0.045, freq: f * 2.004, peak: 0.025 * level, attack: 0.01, decay: 1.2, pan: -pan, wet: 0.6 });
  });
}

/* ---------- the sounds ---------- */

export const sfx = {
  /** The die turns to a new face. `from` is where it comes from: -1 left to 1 right. */
  turn(from = 0) {
    const r = live();
    if (!r) return;
    noise(r, { duration: 0.42, from: 380, to: 1500, q: 1.4, peak: 0.22, pan: from * 0.7, panTo: 0, wet: 0.15 });
  },

  /** The die lands on a face: a soft knock, as if on felt. */
  land(weight = 1) {
    const r = live();
    if (!r) return;
    tone(r, { freq: 150, to: 80, peak: 0.45 * weight, decay: 0.18, wet: 0.12 });
    tone(r, { freq: 720, to: 520, type: "triangle", peak: 0.08 * weight, decay: 0.06, wet: 0.1 });
    noise(r, { duration: 0.035, from: 3000, to: 1800, q: 0.7, peak: 0.12 * weight, attack: 0.002, wet: 0.05 });
  },

  /** The lid swings open and you fly inside: a whoosh and a rising hum. */
  open() {
    const r = live();
    if (!r) return;
    noise(r, { duration: 1.1, from: 250, to: 900, q: 0.9, peak: 0.2, attack: 0.45, wet: 0.35 });
    tone(r, { freq: 55, to: 110, peak: 0.18, attack: 0.4, decay: 1.2, wet: 0.4 });
    tone(r, { delay: 0.15, freq: 220, to: 330, type: "triangle", peak: 0.035, attack: 0.5, decay: 1, wet: 0.5 });
  },

  /** Stepping back out. The knock comes when the lid shuts. */
  close() {
    const r = live();
    if (!r) return;
    noise(r, { duration: 0.9, from: 900, to: 260, q: 0.9, peak: 0.18, attack: 0.25, wet: 0.3 });
    tone(r, { freq: 110, to: 55, peak: 0.12, attack: 0.2, decay: 0.8, wet: 0.35 });
  },

  /** The die winding up before it bursts into a new colour. */
  windUp(seconds: number) {
    const r = live();
    if (!r) return;
    noise(r, { duration: seconds, from: 220, to: 3200, q: 2.2, peak: 0.24, attack: seconds * 0.95, wet: 0.25 });
    tone(r, { freq: 160, to: 640, type: "triangle", peak: 0.05, attack: seconds * 0.95, decay: 0.06, wet: 0.3 });
  },

  /** The burst: a deep boom, the new theme's chord, and sparkles as the colour spreads. */
  burst(theme: ThemeId) {
    const r = live();
    if (!r) return;
    tone(r, { freq: 95, to: 38, peak: 0.7, decay: 0.9, wet: 0.35 });
    noise(r, { duration: 0.7, from: 2400, to: 160, q: 0.6, filter: "lowpass", peak: 0.35, attack: 0.01, wet: 0.4 });
    chord(r, theme, 1, 0.03);
    for (let i = 0; i < 10; i++) {
      tone(r, {
        delay: 0.12 + i * 0.08 + Math.random() * 0.05,
        freq: 2200 + Math.random() * 2600,
        peak: 0.035,
        attack: 0.003,
        decay: 0.12,
        pan: Math.random() * 1.6 - 0.8,
        wet: 0.6,
      });
    }
  },

  /** A new colour without the animation (for visitors who ask for less motion). */
  chime(theme: ThemeId) {
    const r = live();
    if (!r) return;
    chord(r, theme, 0.7);
  },

  /** The fly-in from deep space, landing as the die arrives. */
  enter(landAfter: number) {
    const r = live();
    if (!r) return;
    noise(r, { duration: landAfter + 0.3, from: 140, to: 1400, q: 0.8, peak: 0.25, attack: landAfter * 0.85, wet: 0.4 });
    tone(r, { delay: landAfter, freq: 150, to: 80, peak: 0.45, decay: 0.2, wet: 0.2 });
  },

  /** Sound switched on: two notes up. */
  on() {
    const r = live();
    if (!r) return;
    tone(r, { freq: 659.25, type: "triangle", peak: 0.1, decay: 0.25, wet: 0.3 });
    tone(r, { delay: 0.09, freq: 987.77, type: "triangle", peak: 0.1, decay: 0.4, wet: 0.35 });
  },
};
