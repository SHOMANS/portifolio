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
import { PortfolioDetail, PortfolioSummary } from "@/components/faces/Portfolio";
import { experience, person, teaching } from "@/content/profile";
import { profileJsonLd } from "@/lib/structuredData";

/*
 * Like a real die, opposite faces add up to 7:
 * intro ↔ contact, experience ↔ skills, portfolio ↔ teaching.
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
    slug: "experience",
    label: "Experience",
    title: "Experience",
    summary: <RolesSummary roles={experience} />,
    inside: <RolesDetail roles={experience} />,
  },
  {
    n: 3,
    slug: "portfolio",
    label: "Portfolio",
    title: "Portfolio",
    summary: <PortfolioSummary />,
    inside: <PortfolioDetail />,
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
        dangerouslySetInnerHTML={{ __html: profileJsonLd() }}
      />
      <Die
        faces={faces}
        welcome={{ title: person.name, subtitle: `${person.role}, ${person.location.split(",")[0]}` }}
      />
    </>
  );
}
