import {
  education,
  experience,
  highlights,
  languages,
  person,
  skills,
  teaching,
  type Role,
} from "@/content/profile";
import { projects } from "@/content/projects";
import { SITE_URL } from "@/lib/site";

export const dynamic = "force-static";

/**
 * /llms.txt: the whole profile as plain Markdown, for AI assistants and
 * search tools that read text rather than run the 3D page.
 */
const roles = (list: Role[]) =>
  list
    .map(
      (r) =>
        `### ${r.title}, ${r.url ? `[${r.company}](${r.url})` : r.company} (${r.context})\n${r.dates}, ${r.mode.toLowerCase()}\n\n${r.points.map((p) => `- ${p}`).join("\n")}`,
    )
    .join("\n\n");

const list = (items: string[]) => items.map((x) => `- ${x}`).join("\n");

const portfolio = projects
  .map((p) =>
    [
      `### [${p.name}](${p.url})`,
      p.tagline,
      p.role && `${p.role}. ${p.status}.`,
      p.about,
      list(p.links.map((l) => `${l.label} — ${l.href}`)),
      p.built && `What I built\n\n${list(p.built)}`,
      `What it does\n\n${list(p.features)}`,
      p.stack && `Built with ${p.stack.join(", ")}.`,
    ].filter(Boolean).join("\n\n"),
  )
  .join("\n\n");

const body = `# ${person.name}

> ${person.role} based in ${person.location}. ${person.headline}

${person.summary}

- Website: ${SITE_URL}/
- Email: ${person.links.email}
- Phone: ${person.links.phone}
- LinkedIn: ${person.links.linkedin}
- GitHub: ${person.links.github}
- WhatsApp: ${person.links.whatsapp}
- Discord: ${person.links.discord}

## Highlights

${highlights.map((h) => `- ${h}`).join("\n")}

## Experience

${roles(experience)}

## Portfolio

${portfolio}

## Teaching and mentoring

${roles(teaching)}

## Skills

${skills.map((g) => `- ${g.name}: ${g.all.join(", ")}`).join("\n")}

## Education

${education.map((e) => `- ${e.degree}, ${e.school} (${e.dates})`).join("\n")}

## Languages

${languages.map((l) => `- ${l.name}: ${l.level}`).join("\n")}
`;

export function GET() {
  return new Response(body, {
    headers: { "content-type": "text/markdown; charset=utf-8" },
  });
}
