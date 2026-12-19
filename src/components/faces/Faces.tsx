import {
  education,
  highlights,
  languages,
  person,
  skills,
  type Role,
} from "@/content/profile";
import { Conjure } from "../Die/Conjure";
import { ExternalLink } from "./ExternalLink";
import s from "./faces.module.css";

/* ---------- Inside face 1 ---------- */

export function AboutInside() {
  return (
    <div className={s.about}>
      <p className={s.lede}>{person.summary}</p>
      <ul className={s.points}>
        {highlights.map((h) => (
          <li key={h}>{h}</li>
        ))}
      </ul>
      <p className={s.muted}>
        {languages.map((l) => `${l.name}: ${l.level.toLowerCase()}`).join(". ")}.
      </p>
    </div>
  );
}

/* ---------- Inside face 6 ---------- */

/** "+44 7351 817127" → "tel:+447351817127" */
const telHref = (phone: string) => `tel:${phone.replace(/[^\d+]/g, "")}`;

function Education() {
  return (
    <>
      <h3 className={s.subhead}>Education</h3>
      <ul className={s.education}>
        {education.map((e) => (
          <li key={e.degree}>
            <span className={s.degree}>{e.degree}</span>
            <span className={s.muted}>
              {e.school}, {e.dates}
            </span>
          </li>
        ))}
      </ul>
    </>
  );
}

export function ContactInside() {
  const { email, phone, whatsapp, discord, linkedin, github } = person.links;
  const bare = (url: string) => url.replace(/^https:\/\/(www\.)?/, "");
  return (
    <div className={s.about}>
      <p className={s.lede}>Based in {person.location}.</p>
      <ul className={s.bigLinks}>
        <li>
          <span className={s.muted}>Email</span>
          <a href={`mailto:${email}`}>{email}</a>
        </li>
        <li>
          <span className={s.muted}>Phone</span>
          <a href={telHref(phone)}>{phone}</a>
        </li>
        <li>
          <span className={s.muted}>LinkedIn</span>
          <a href={linkedin} target="_blank" rel="noopener noreferrer">
            {bare(linkedin)}
          </a>
        </li>
        <li>
          <span className={s.muted}>GitHub</span>
          <a href={github} target="_blank" rel="noopener noreferrer">
            {bare(github)}
          </a>
        </li>
        <li>
          <span className={s.muted}>WhatsApp</span>
          <a href={whatsapp} target="_blank" rel="noopener noreferrer">
            Send a message
          </a>
        </li>
        <li>
          <span className={s.muted}>Discord</span>
          <a href={discord} target="_blank" rel="noopener noreferrer">
            Open my profile
          </a>
        </li>
      </ul>
      <Education />
    </div>
  );
}

/* ---------- Face 1: intro ---------- */

export function IntroSummary() {
  const [first, ...rest] = person.name.split(" ");
  return (
    <div className={s.intro}>
      {/* data-conjure: the letters animate one by one, not the whole heading. */}
      <h1 className={s.name} data-conjure="">
        <Conjure text={first} />
        <br />
        <Conjure text={rest.join(" ")} from={first.length} />
      </h1>
      <p className={s.role}>
        {person.role}, {person.location.split(",")[0]}
      </p>
      <p className={s.lede}>{person.headline}</p>
      <p className={`${s.secondary} ${s.muted}`}>{person.summary}</p>
    </div>
  );
}

/* ---------- Faces 2 and 4: experience and teaching ---------- */

/** The company's name, linked to its website (in a new tab) when it has one. */
function Company({ role }: { role: Role }) {
  return (
    <h3 className={s.company}>
      {role.url ? (
        <ExternalLink className={s.companyLink} href={role.url}>
          {role.company}
        </ExternalLink>
      ) : (
        role.company
      )}
    </h3>
  );
}

export function RolesSummary({ roles }: { roles: Role[] }) {
  return (
    <ol className={s.roles} data-crowded={roles.length > 2 ? "" : undefined}>
      {roles.map((r) => (
        <li key={r.title + r.dates} className={s.roleItem}>
          <div className={s.roleTop}>
            <Company role={r} />
            <span className={s.dates}>{r.dates}</span>
          </div>
          <p className={s.roleTitle}>{r.title}</p>
          <p className={s.gist}>{r.gist}</p>
        </li>
      ))}
    </ol>
  );
}

export function RolesDetail({ roles }: { roles: Role[] }) {
  return (
    <ol className={s.detailRoles}>
      {roles.map((r) => (
        <li key={r.title + r.dates}>
          <div className={s.roleTop}>
            <Company role={r} />
            <span className={s.dates}>{r.dates}</span>
          </div>
          <p className={s.roleTitle}>{r.title}</p>
          <p className={s.muted}>
            {r.context}, {r.mode.toLowerCase()}
          </p>
          <ul className={s.points}>
            {r.points.map((p) => (
              <li key={p}>{p}</li>
            ))}
          </ul>
        </li>
      ))}
    </ol>
  );
}

/* ---------- Face 5: skills ---------- */

export function SkillsSummary() {
  return (
    <dl className={s.skills}>
      {skills.map((g) => (
        <div key={g.name} className={s.skillRow}>
          <dt className={s.muted}>{g.name}</dt>
          <dd>{g.top.join(", ")}</dd>
        </div>
      ))}
    </dl>
  );
}

export function SkillsDetail() {
  return (
    <dl className={s.skillsDetail}>
      {skills.map((g) => (
        <div key={g.name}>
          <dt>{g.name}</dt>
          <dd>
            <ul className={s.chips}>
              {g.all.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </dd>
        </div>
      ))}
    </dl>
  );
}

/* ---------- Face 6: contact and education ---------- */

export function ContactSummary() {
  const { email, phone, whatsapp, discord, linkedin, github } = person.links;
  return (
    <div className={s.contact}>
      <ul className={s.links}>
        <li>
          <a href={`mailto:${email}`}>{email}</a>
        </li>
        <li>
          <a href={telHref(phone)}>{phone}</a>
        </li>
        <li>
          <a href={linkedin} target="_blank" rel="noopener noreferrer">
            LinkedIn
          </a>
        </li>
        <li>
          <a href={github} target="_blank" rel="noopener noreferrer">
            GitHub
          </a>
        </li>
        <li>
          <a href={whatsapp} target="_blank" rel="noopener noreferrer">
            WhatsApp
          </a>
        </li>
        <li>
          <a href={discord} target="_blank" rel="noopener noreferrer">
            Discord
          </a>
        </li>
      </ul>

      <Education />

      <h3 className={`${s.subhead} ${s.roomy}`}>Languages</h3>
      <p className={s.roomy}>
        {languages.map((l, i) => (
          <span key={l.name}>
            {i > 0 && ", "}
            {l.name} <span className={s.muted}>({l.level.toLowerCase()})</span>
          </span>
        ))}
      </p>
    </div>
  );
}
