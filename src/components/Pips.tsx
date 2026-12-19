import type { FaceNumber } from "@/lib/die";

const A = 7.5;
const B = 15;
const C = 22.5;

export const LAYOUT: Record<FaceNumber, [number, number][]> = {
  1: [[B, B]],
  2: [[A, A], [C, C]],
  3: [[A, A], [B, B], [C, C]],
  4: [[A, A], [C, A], [A, C], [C, C]],
  5: [[A, A], [C, A], [B, B], [A, C], [C, C]],
  6: [[A, A], [A, B], [A, C], [C, A], [C, B], [C, C]],
};

/**
 * The pips of a die face. Decorative; the label lives on the parent.
 * `engraved` cuts them into the surface: a shadow on the upper-left rim,
 * as if lit from the upper left like the die.
 */
export function Pips({
  n,
  className,
  engraved = false,
}: {
  n: FaceNumber;
  className?: string;
  engraved?: boolean;
}) {
  return (
    <svg viewBox="0 0 30 30" className={className} aria-hidden="true" focusable="false">
      {LAYOUT[n].map(([cx, cy]) =>
        engraved ? (
          <g key={`${cx}-${cy}`}>
            <circle cx={cx} cy={cy} r={3.5} fill="rgb(0 0 0 / 0.42)" />
            <circle cx={cx + 0.45} cy={cy + 0.45} r={2.95} fill="currentColor" />
          </g>
        ) : (
          <circle key={`${cx}-${cy}`} cx={cx} cy={cy} r={3.1} fill="currentColor" />
        ),
      )}
    </svg>
  );
}
