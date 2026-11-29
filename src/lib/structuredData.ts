import { education, person } from "@/content/profile";
import { ALL_SKILLS, CONTENT_UPDATED, SEO_DESCRIPTION, SEO_TITLE, SITE_URL, SPOKEN } from "@/lib/site";

/**
 * Structured data: who this page is about, in schema.org terms. Google uses
 * ProfilePage + Person for profile rich results; AI search tools read it too.
 */
const graph = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "ProfilePage",
      "@id": `${SITE_URL}/#profile`,
      url: `${SITE_URL}/`,
      name: SEO_TITLE,
      description: SEO_DESCRIPTION,
      inLanguage: "en-GB",
      dateModified: CONTENT_UPDATED,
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

/** The graph as a string for a JSON-LD script tag. "<" is escaped so it can never close the tag early. */
export function profileJsonLd() {
  return JSON.stringify(graph).replace(/</g, "\\u003c");
}
