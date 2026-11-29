import { Die, type FaceSpec } from "@/components/Die/Die";
import {
  AboutInside,
  ContactInside,
  ContactSummary,
  IntroSummary,
  RolesDetail,
  RolesSummary,
  SkillsDetail,
  SkillsSummary,
} from "@/components/faces/Faces";
import { earlierWork, education, person, recentWork, teaching } from "@/content/profile";
import { ALL_SKILLS, SEO_DESCRIPTION, SEO_TITLE, SITE_URL, SPOKEN } from "@/lib/site";

/** Last time the CV content changed; tells search engines the profile is current. */
const UPDATED = "2026-11-26";

/**
 * Structured data: who this page is about, in schema.org terms. Google uses
 * ProfilePage + Person for profile rich results; AI search tools read it too.
 */
const jsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "ProfilePage",
      "@id": `${SITE_URL}/#profile`,
      url: `${SITE_URL}/`,
      name: SEO_TITLE,
      description: SEO_DESCRIPTION,
      inLanguage: "en-GB",
      dateModified: UPDATED,
      isPartOf: { "@id": `${SITE_URL}/#website` },
      mainEntity: { "@id": `${SITE_URL}/#person` },
      primaryImageOfPage: `${SITE_URL}/opengraph-image`,
    },
    {
      "@type": "WebSite",
      "@id": `${SITE_URL}/#website`,
      url: `${SITE_URL}/`,
      name: person.name,
      inLanguage: "en-GB",
      publisher: { "@id": `${SITE_URL}/#person` },
    },
    {
      "@type": "Person",
      "@id": `${SITE_URL}/#person`,
      name: person.name,
      givenName: person.name.split(" ")[0],
      familyName: person.name.split(" ").slice(1).join(" "),
      jobTitle: "Full-Stack Software Engineer",
      description: `${person.headline} ${person.summary}`,
      url: `${SITE_URL}/`,
      image: `${SITE_URL}/opengraph-image`,
      email: `mailto:${person.links.email}`,
      telephone: person.links.phone.replace(/\s+/g, ""),
      address: {
        "@type": "PostalAddress",
        addressLocality: "London",
        addressCountry: "GB",
      },
      sameAs: [person.links.linkedin, person.links.github, person.links.discord],
      knowsAbout: ALL_SKILLS,
      knowsLanguage: SPOKEN,
      hasOccupation: {
        "@type": "Occupation",
        name: "Full-Stack Software Engineer",
        occupationLocation: { "@type": "City", name: "London" },
        skills: ALL_SKILLS.join(", "),
      },
      alumniOf: education
        .filter((e) => !e.dates.includes("expected"))
        .map((e) => ({ "@type": "CollegeOrUniversity", name: e.school })),
      affiliation: education
        .filter((e) => e.dates.includes("expected"))
        .map((e) => ({ "@type": "CollegeOrUniversity", name: e.school })),
    },
  ],
};

/*
 * Like a real die, opposite faces add up to 7:
 * intro ↔ contact, recent work ↔ skills, earlier work ↔ teaching.
 *
 * `summary` is printed on the outside of the face; `inside` is on the far
 * wall when you open that face and step into the die.
 */
const faces: FaceSpec[] = [
  {
    n: 1,
    slug: "intro",
    label: "Intro",
    insideTitle: "About me",
    summary: <IntroSummary />,
    inside: <AboutInside />,
    turnTo: { label: "See my work", face: 2 },
  },
  {
    n: 2,
    slug: "recent-work",
    label: "Recent work",
    title: "Recent work",
    summary: <RolesSummary roles={recentWork} />,
    inside: <RolesDetail roles={recentWork} />,
  },
  {
    n: 3,
    slug: "earlier-work",
    label: "Earlier work",
    title: "Earlier work",
    summary: <RolesSummary roles={earlierWork} />,
    inside: <RolesDetail roles={earlierWork} />,
  },
  {
    n: 4,
    slug: "teaching",
    label: "Teaching",
    title: "Teaching",
    summary: <RolesSummary roles={teaching} />,
    inside: <RolesDetail roles={teaching} />,
  },
  {
    n: 5,
    slug: "skills",
    label: "Skills",
    title: "Skills",
    summary: <SkillsSummary />,
    inside: <SkillsDetail />,
  },
  {
    n: 6,
    slug: "contact",
    label: "Contact",
    title: "Contact and education",
    insideTitle: "Get in touch",
    summary: <ContactSummary />,
    inside: <ContactInside />,
  },
];

export default function Home() {
  return (
    <>
      <script
        type="application/ld+json"
        // Escape "<" so the JSON can never close the script tag early.
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
      />
      <Die faces={faces} />
    </>
  );
}
