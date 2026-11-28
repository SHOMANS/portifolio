/**
 * Artwork for generated images (icons and the social preview), drawn with
 * next/og. Colours are the default Teal theme.
 */

export const BRAND = {
  void: "#000b11",
  deep: "#012a3a",
  faceZ: "#0f5a68",
  faceX: "#3d4e61",
  faceY: "#144f8a",
  ink: "#e8f5f2",
  muted: "#cfe3df",
  signal: "#7fffd4",
};

/** A die face showing five, for app icons. Fills its container. */
export function DieFaceIcon({ size }: { size: number }) {
  const pip = size * 0.15;
  const inset = size * 0.2;
  const spots: [number, number][] = [
    [inset, inset],
    [size - inset - pip, inset],
    [(size - pip) / 2, (size - pip) / 2],
    [inset, size - inset - pip],
    [size - inset - pip, size - inset - pip],
  ];
  return (
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        position: "relative",
        borderRadius: size * 0.22,
        background: `linear-gradient(145deg, #1a7384 0%, ${BRAND.faceZ} 45%, #083540 100%)`,
      }}
    >
      {spots.map(([x, y]) => (
        <div
          key={`${x}-${y}`}
          style={{
            position: "absolute",
            left: x,
            top: y,
            width: pip,
            height: pip,
            borderRadius: pip,
            background: BRAND.signal,
          }}
        />
      ))}
    </div>
  );
}

/** Pip positions on a unit face for 1, 2 and 3. */
const PIPS: Record<1 | 2 | 3, [number, number][]> = {
  1: [[0.5, 0.5]],
  2: [
    [0.27, 0.27],
    [0.73, 0.73],
  ],
  3: [
    [0.27, 0.27],
    [0.5, 0.5],
    [0.73, 0.73],
  ],
};

/**
 * An isometric die showing 1 on top, 2 and 3 on the sides (they meet at a
 * corner on a real die), as an SVG data URI for an <img>.
 */
export function isometricDieSvg(): string {
  // Each face: origin, then the vectors along its two sides, in a 400×400 box.
  const faces = [
    { n: 1 as const, o: [200, 40], u: [146, 84], v: [-146, 84], fill: "#1b6aa8", rim: "#3d8fd0" },
    { n: 2 as const, o: [54, 124], u: [146, 84], v: [0, 168], fill: BRAND.faceZ, rim: "#2a8193" },
    { n: 3 as const, o: [200, 208], u: [146, -84], v: [0, 168], fill: "#2b3a4b", rim: "#4f6378" },
  ];
  const body = faces
    .map(({ n, o, u, v, fill, rim }) => {
      const pts = [o, [o[0] + u[0], o[1] + u[1]], [o[0] + u[0] + v[0], o[1] + u[1] + v[1]], [o[0] + v[0], o[1] + v[1]]]
        .map((p) => p.join(","))
        .join(" ");
      const m = `matrix(${u[0]} ${u[1]} ${v[0]} ${v[1]} ${o[0]} ${o[1]})`;
      const pips = PIPS[n]
        .map(
          ([x, y]) =>
            `<circle cx="${x}" cy="${y}" r="0.095" fill="#00141c" opacity="0.55"/><circle cx="${x + 0.008}" cy="${y + 0.01}" r="0.08" fill="${BRAND.signal}"/>`,
        )
        .join("");
      return `<polygon points="${pts}" fill="${fill}" stroke="${rim}" stroke-width="10" stroke-linejoin="round"/><g transform="${m}">${pips}</g>`;
    })
    .join("");
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400" width="400" height="400">${body}</svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

/** A deterministic scatter of stars for backgrounds. */
export function starField(count: number, width: number, height: number, seed = 7) {
  let s = seed;
  const rand = () => {
    s = (s * 16807) % 2147483647;
    return s / 2147483647;
  };
  return Array.from({ length: count }, () => ({
    x: Math.round(rand() * width),
    y: Math.round(rand() * height),
    r: rand() < 0.1 ? 2.4 : rand() < 0.4 ? 1.6 : 1,
    o: 0.3 + rand() * 0.6,
  }));
}
