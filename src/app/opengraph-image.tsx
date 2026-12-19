import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { person } from "@/content/profile";
import { BRAND, logoSource, starField } from "@/lib/brand";

export const alt = `${person.name}, ${person.role.toLowerCase()} in London`;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const dynamic = "force-static";

// Read at module level so the image is generated once, at build time.
const fonts = join(process.cwd(), "src/assets/fonts");
const [bold, medium] = await Promise.all([
  readFile(join(fonts, "bricolage-grotesque-latin-800-normal.woff")),
  readFile(join(fonts, "bricolage-grotesque-latin-500-normal.woff")),
]);

/** The card shown when the site is shared on LinkedIn, Slack, WhatsApp, X and so on. */
export default async function OpenGraphImage() {
  const logo = await logoSource("shomans");
  const crystal = await readFile(join(process.cwd(), "src/assets/crystal-share.png"));
  const stars = starField(90, size.width, size.height);

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          position: "relative",
          background: `radial-gradient(ellipse 70% 80% at 72% 45%, ${BRAND.deep} 0%, ${BRAND.void} 70%)`,
          fontFamily: "Bricolage Grotesque",
          color: BRAND.ink,
        }}
      >
        {stars.map((s, i) => (
          <div
            key={i}
            style={{
              position: "absolute",
              left: s.x,
              top: s.y,
              width: s.r,
              height: s.r,
              borderRadius: s.r,
              background: BRAND.ink,
              opacity: s.o,
            }}
          />
        ))}

        <div
          style={{
            position: "absolute",
            left: 760,
            top: 110,
            width: 420,
            height: 420,
            borderRadius: 420,
            background: "radial-gradient(circle, rgba(103,133,255,0.16) 0%, rgba(103,133,255,0) 65%)",
          }}
        />
        <img src={logo} width={165} height={40} alt="Shomans" style={{ position: "absolute", left: 84, top: 50 }} />
        <img src={`data:image/png;base64,${crystal.toString("base64")}`} width={380} height={380} alt="" style={{ position: "absolute", left: 780, top: 125 }} />

        <div
          style={{
            display: "flex",
            flexDirection: "column",
            justifyContent: "center",
            padding: "0 0 0 84px",
            width: 760,
          }}
        >
          <div style={{ fontSize: 100, fontWeight: 800, lineHeight: 0.95, letterSpacing: -2 }}>
            {person.name}
          </div>
          <div style={{ marginTop: 28, fontSize: 40, fontWeight: 500, color: BRAND.signal }}>
            Full-stack software engineer
          </div>
          <div style={{ marginTop: 18, fontSize: 30, fontWeight: 500, color: BRAND.muted, lineHeight: 1.35 }}>
            React, Next.js, TypeScript, Node.js and NestJS
          </div>
          <div style={{ marginTop: 40, fontSize: 26, fontWeight: 500, color: BRAND.muted, opacity: 0.8 }}>
            London, United Kingdom
          </div>
        </div>
      </div>
    ),
    {
      ...size,
      fonts: [
        { name: "Bricolage Grotesque", data: bold, weight: 800, style: "normal" },
        { name: "Bricolage Grotesque", data: medium, weight: 500, style: "normal" },
      ],
    },
  );
}
