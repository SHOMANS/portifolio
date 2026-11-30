/**
 * Colour themes for the die. The full palettes live in `src/app/globals.css`
 * under `[data-theme="…"]`; this list is what the picker shows.
 *
 * Every theme keeps text, accent and muted text at 4.5:1 or better on all
 * three face colours, including both ends of the face gradient.
 */
export const THEMES = [
  {
    id: "teal",
    label: "Teal",
    swatch: { face: "#0f5a68", pip: "#7fffd4" },
    themeColor: "#000b11",
  },
  {
    id: "ember",
    label: "Ember",
    swatch: { face: "#72202f", pip: "#ffc98a" },
    themeColor: "#0b0305",
  },
  {
    id: "aurora",
    label: "Aurora",
    swatch: { face: "#164c41", pip: "#ffb8dd" },
    themeColor: "#02040f",
  },
  {
    id: "midnight",
    label: "Midnight",
    swatch: { face: "#1b2756", pip: "#6ea8ff" },
    themeColor: "#080b16",
  },
  {
    id: "ivory",
    label: "Ivory",
    swatch: { face: "#f8f5ee", pip: "#9c1b22" },
    themeColor: "#c3c9d2",
  },
] as const;

export type ThemeId = (typeof THEMES)[number]["id"];

/** The theme a first-time visitor sees. */
export const DEFAULT_THEME: ThemeId = "midnight";

/**
 * Show the colour picker to visitors. Set to false to lock the site to
 * DEFAULT_THEME.
 */
export const SHOW_THEME_PICKER = true;

const THEME_STORAGE_KEY = "die-theme";

function isThemeId(value: unknown): value is ThemeId {
  return THEMES.some((t) => t.id === value);
}

/**
 * Runs in <head> before the page paints, so a returning visitor never sees
 * the default colours flash first.
 */
export const themeBootScript = `try{var t=localStorage.getItem(${JSON.stringify(THEME_STORAGE_KEY)});var m=${JSON.stringify(
  Object.fromEntries(THEMES.map((t) => [t.id, t.themeColor])),
)};if(${JSON.stringify(SHOW_THEME_PICKER)}&&m[t]){document.documentElement.dataset.theme=t;var c=document.querySelector('meta[name="theme-color"]');if(c)c.content=m[t]}}catch(e){}`;

/* ---------- a tiny store, read with useSyncExternalStore ---------- */

const listeners = new Set<() => void>();

export function subscribeTheme(cb: () => void) {
  listeners.add(cb);
  return () => {
    listeners.delete(cb);
  };
}

export function readTheme(): ThemeId {
  const t = document.documentElement.dataset.theme;
  return isThemeId(t) ? t : DEFAULT_THEME;
}

export function writeTheme(id: ThemeId) {
  document.documentElement.dataset.theme = id;
  try {
    localStorage.setItem(THEME_STORAGE_KEY, id);
  } catch {
    // Private mode or storage disabled: the choice lasts for this visit only.
  }
  const meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
  const theme = THEMES.find((t) => t.id === id);
  if (meta && theme) meta.content = theme.themeColor;
  listeners.forEach((l) => l());
}
