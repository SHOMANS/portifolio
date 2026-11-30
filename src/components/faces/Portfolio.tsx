import Image from "next/image";
import { projects, type Themed } from "@/content/projects";
import { ExternalLink } from "./ExternalLink";
import f from "./faces.module.css";
import s from "./portfolio.module.css";

/* ---------- Face 3: portfolio ---------- */

/**
 * Both versions of an image, light and dark; CSS shows the one that matches
 * the die's colour theme. The other is display: none, so as a lazy image it
 * is never downloaded.
 */
function ThemedImage({ image, alt, className }: { image: Themed; alt: string; className?: string }) {
  const cls = className ? `${className} ` : "";
  return (
    <>
      <Image src={image.light} alt={alt} className={`${cls}${s.onLight}`} />
      <Image src={image.dark} alt={alt} className={`${cls}${s.onDark}`} />
    </>
  );
}

/** The first product, with three of its screens. Others are named under it. */
export function PortfolioSummary() {
  const [lead, ...others] = projects;
  return (
    <div className={s.summary}>
      <div className={s.head}>
        <ThemedImage image={lead.icon} alt="" className={s.icon} />
        <div>
          <h3 className={s.name}>
            <ExternalLink className={f.companyLink} href={lead.url}>
              {lead.name}
            </ExternalLink>
          </h3>
          <p className={s.tagline}>{lead.tagline}</p>
        </div>
      </div>
      <ul className={s.shelf}>
        {lead.screens.slice(0, 3).map((shot) => (
          <li key={shot.caption}>
            <ThemedImage image={shot} alt={shot.caption} className={s.phone} />
          </li>
        ))}
      </ul>
      {others.length > 0 && (
        <p className={f.muted}>Also inside: {others.map((p) => p.name).join(", ")}.</p>
      )}
    </div>
  );
}

/** Each product in full: links, screenshots, what it does and how it was built. */
export function PortfolioDetail() {
  return (
    <div className={s.detail}>
      {projects.map((p) => (
        <article key={p.name} className={s.case}>
          <header className={s.head}>
            <ThemedImage image={p.icon} alt={`${p.name} app icon`} className={s.icon} />
            <div>
              <h3 className={s.name}>
                <ExternalLink className={f.companyLink} href={p.url}>
                  {p.name}
                </ExternalLink>
              </h3>
              <p className={s.tagline}>{p.tagline}</p>
            </div>
          </header>

          <p className={f.muted}>
            {p.role}. {p.status}.
          </p>

          <ul className={s.links}>
            {p.links.map((l) => (
              <li key={l.href}>
                <ExternalLink className={s.pill} href={l.href}>
                  {l.label}
                </ExternalLink>
              </li>
            ))}
          </ul>

          {/* Focusable so the keyboard can scroll it sideways. */}
          <div
            className={s.gallery}
            role="region"
            aria-label={`${p.name} screenshots`}
            tabIndex={0}
          >
            <ul>
              {p.screens.map((shot) => (
                <li key={shot.caption}>
                  <figure className={s.shot}>
                    <ThemedImage image={shot} alt={shot.alt} className={s.phone} />
                    <figcaption>{shot.caption}</figcaption>
                  </figure>
                </li>
              ))}
            </ul>
          </div>

          <p className={s.about}>{p.about}</p>

          <section>
            <h4 className={f.subhead}>What I built</h4>
            <ul className={f.points}>
              {p.built.map((b) => (
                <li key={b}>{b}</li>
              ))}
            </ul>
          </section>

          <section>
            <h4 className={f.subhead}>What it does</h4>
            <ul className={f.points}>
              {p.features.map((x) => (
                <li key={x}>{x}</li>
              ))}
            </ul>
          </section>

          <section>
            <h4 className={f.subhead}>Built with</h4>
            <ul className={`${f.chips} ${s.stack}`}>
              {p.stack.map((x) => (
                <li key={x}>{x}</li>
              ))}
            </ul>
          </section>

          {p.website && (
            <figure className={s.site}>
              <ThemedImage image={p.website} alt={p.website.alt} />
              <figcaption>{p.website.caption}</figcaption>
            </figure>
          )}
        </article>
      ))}
    </div>
  );
}
