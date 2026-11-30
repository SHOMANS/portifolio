import s from "./faces.module.css";

/**
 * A link to another site, opened in a new tab. A small arrow after the text
 * says it leaves this one; it stays with the last word, so a long name never
 * leaves it on a line of its own.
 */
export function ExternalLink({
  href,
  children,
  className,
}: {
  href: string;
  children: string;
  className?: string;
}) {
  const words = children.split(" ");
  const last = words.pop();
  return (
    <a className={className} href={href} target="_blank" rel="noopener">
      {words.length > 0 && `${words.join(" ")} `}
      <span className={s.nowrap}>
        {last}
        <svg className={s.external} viewBox="0 0 24 24" aria-hidden="true">
          <path d="M7 17L17 7M9 7h8v8" />
        </svg>
      </span>
      <span className={s.srOnly}> (opens in a new tab)</span>
    </a>
  );
}
