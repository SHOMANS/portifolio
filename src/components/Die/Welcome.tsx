import { useSyncExternalStore, type RefObject } from "react";
import { person } from "@/content/profile";
import type { FaceNumber } from "@/lib/die";
import { SOUND_BY_DEFAULT, setSound, soundOn, subscribeSound } from "@/lib/sound";
import s from "./Welcome.module.css";

const [first, ...last] = person.name.split(" ");

function SoundSwitch() {
  const on = useSyncExternalStore(subscribeSound, soundOn, () => SOUND_BY_DEFAULT);
  return (
    <button className={s.sound} aria-label="Sound" aria-pressed={on} onClick={() => setSound(!on)}>
      <span className={s.wave} aria-hidden="true">
        <i /><i /><i /><i /><i />
      </span>
      Sound {on ? "on" : "off"}
    </button>
  );
}

function SocialLinks() {
  const { github, linkedin, email } = person.links;
  return (
    <nav className={s.social} aria-label="Social links">
      <a href={github} target="_blank" rel="me noopener noreferrer" aria-label="GitHub">
        <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
          <path d="M12 .7a11.6 11.6 0 0 0-3.67 22.6c.58.1.79-.25.79-.56v-2.16c-3.23.7-3.91-1.37-3.91-1.37-.53-1.34-1.29-1.7-1.29-1.7-1.06-.72.08-.71.08-.71 1.17.08 1.79 1.2 1.79 1.2 1.04 1.78 2.72 1.27 3.38.97.1-.75.41-1.27.74-1.56-2.58-.29-5.29-1.29-5.29-5.74 0-1.27.46-2.31 1.2-3.12-.12-.3-.52-1.48.12-3.08 0 0 .98-.31 3.2 1.19a11.1 11.1 0 0 1 5.82 0c2.22-1.5 3.2-1.19 3.2-1.19.64 1.6.24 2.78.12 3.08.75.81 1.2 1.85 1.2 3.12 0 4.46-2.72 5.44-5.31 5.73.42.37.79 1.07.79 2.16v3.18c0 .31.21.67.8.56A11.6 11.6 0 0 0 12 .7Z" />
        </svg>
      </a>
      <a href={linkedin} target="_blank" rel="me noopener noreferrer" aria-label="LinkedIn">
        <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
          <path fillRule="evenodd" d="M3 1h18a2 2 0 0 1 2 2v18a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V3a2 2 0 0 1 2-2Zm1.4 8.2h3.2v10.5H4.4zM6 4a1.9 1.9 0 1 0 0 3.8A1.9 1.9 0 0 0 6 4Zm4 5.2h3.1v1.45h.04c.44-.83 1.5-1.72 3.1-1.72 3.32 0 3.94 2.19 3.94 5.04v5.73h-3.26v-5.08c0-1.21-.02-2.78-1.7-2.78-1.7 0-1.96 1.33-1.96 2.69v5.17H10z" />
        </svg>
      </a>
      <a href={`mailto:${email}`} aria-label="Email">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
          <rect x="1.8" y="4" width="20.4" height="16" rx="3.5" />
          <path d="m3 6 7.8 6.1a2 2 0 0 0 2.4 0L21 6" />
        </svg>
      </a>
    </nav>
  );
}

function Arrow() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M3 12h17m-7-7 7 7-7 7" />
    </svg>
  );
}

export function Welcome({ inert, artRef, onEnter }: {
  inert: boolean;
  artRef: RefObject<HTMLButtonElement | null>;
  onEnter: (face: FaceNumber) => void;
}) {
  return (
    <div className={s.welcome} data-welcome="" inert={inert}>
      <header className={s.header}>
        <span className={s.logo} role="img" aria-label="Shomans" />
        <SoundSwitch />
        <button className={s.contact} onClick={() => onEnter(6)}>Get in touch <Arrow /></button>
      </header>
      <div className={s.hero}>
        <div className={s.copy}>
          <h1>{first}<br />{last.join(" ")}</h1>
          <p>{person.role}</p>
          <button className={s.enter} onClick={() => onEnter(1)}>Enter portfolio <Arrow /></button>
        </div>
        <button ref={artRef} className={s.art} aria-label="Open introduction" title="Open introduction" onClick={() => onEnter(1)}>
          <span className={s.orbit} />
          <span className={s.orbit} />
        </button>
      </div>
      <footer className={s.footer}>
        <SocialLinks />
        <p className={s.location}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
            <path d="M20 10c0 5.3-8 12-8 12S4 15.3 4 10a8 8 0 1 1 16 0Z" />
            <circle cx="12" cy="10" r="2.7" />
          </svg>
          {person.location}
        </p>
      </footer>
    </div>
  );
}
