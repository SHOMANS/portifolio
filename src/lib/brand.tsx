import { readFile } from "node:fs/promises";
import { join } from "node:path";

export const BRAND = {
  void: "#030516",
  deep: "#152656",
  ink: "#f6f8ff",
  muted: "#cdd9f5",
  signal: "#afceff",
};

// Read the same vector files that the site serves, once at build time.
export async function logoSource(file: "shomans" | "shomans-mark") {
  const svg = await readFile(join(process.cwd(), "public", `${file}.svg`));
  return `data:image/svg+xml;base64,${svg.toString("base64")}`;
}

export async function siteIcon(size: number) {
  const mark = await logoSource("shomans-mark");
  const width = Math.round(size * 0.69);
  return (
    <div
      style={{
        width: size, height: size, display: "flex",
        alignItems: "center", justifyContent: "center",
        background: `linear-gradient(145deg, ${BRAND.deep}, ${BRAND.void})`,
      }}
    >
      {/* ImageResponse rasterizes this at build time. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={mark} alt="" width={width} height={Math.round(width * 84 / 72)} />
    </div>
  );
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
