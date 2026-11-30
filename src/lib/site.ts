import { languages, person, skills } from "@/content/profile";

/**
 * The site's public address, used for canonical URLs, social previews,
 * the sitemap and structured data.
 *
 * Set NEXT_PUBLIC_SITE_URL to the real address in production. On Cloudflare
 * it is a build variable, and the build log warns if it is missing (see
 * next.config.ts). Vercel and Netlify builds fall back to the project's
 * production URL.
 */
export const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL ??
  (process.env.VERCEL_PROJECT_PRODUCTION_URL
    ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
    : undefined) ??
  process.env.URL ??
  "http://localhost:3000"
).replace(/\/+$/, "");

/** Last time the CV content changed; tells search engines the profile is current. */
export const CONTENT_UPDATED = "2026-11-29";

/** Shown as the page title in search results (keep it under ~60 characters). */
export const SEO_TITLE = `${person.name} | Full-Stack Engineer, React & Next.js, London`;

/** Shown under the title in search results (keep it under ~160 characters). */
export const SEO_DESCRIPTION =
  "Mohammed Shoman: London-based full-stack software engineer with 5+ years in React, Next.js, TypeScript, Node.js and NestJS, building enterprise and AI products.";

export const SEO_KEYWORDS = [
  person.name,
  "Mohammed Shoman software engineer",
  "full-stack software engineer London",
  "React developer London",
  "Next.js developer",
  "TypeScript engineer",
  "senior frontend developer",
  "Node.js",
  "NestJS",
  "React Native",
  "InvoisorAI",
  "Python",
  "FastAPI",
  "data science and AI",
];

/** Every skill on the CV, flattened, for structured data. */
export const ALL_SKILLS = [...new Set(skills.flatMap((g) => g.all))];

/** Language names with their ISO codes, for structured data. */
const LANGUAGE_CODES: Record<string, string> = { Arabic: "ar", English: "en" };

export const SPOKEN = languages.map((l) => ({
  "@type": "Language",
  name: l.name,
  alternateName: LANGUAGE_CODES[l.name] ?? l.name,
}));
