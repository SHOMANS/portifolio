import type { ReactNode } from "react";
import type { FaceNumber } from "@/lib/die";

/** One face of the die: what it says outside, and what is inside it. */
export interface FaceSpec {
  n: FaceNumber;
  /** Used in the URL hash, e.g. #recent-work. */
  slug: string;
  /** Short name for the dock and the arrows. */
  label: string;
  /** Heading on the face. The intro face brings its own. */
  title?: string;
  /** Heading on the far wall inside. Defaults to `title`, then `label`. */
  insideTitle?: string;
  /** Printed on the outside of the face. */
  summary: ReactNode;
  /** On the far wall when you open this face and step inside the die. */
  inside: ReactNode;
  /** A button that turns the die to another face. */
  turnTo?: { label: string; face: FaceNumber };
}

/**
 * How a face's text greets you when it turns to you (see "Text that
 * conjures itself" in Die.module.css):
 * - "conjure": the text appears out of nothing. Only the first time a face
 *   turns to you, and only if it was out of view, so you never see text you
 *   have already read disappear.
 * - "kindle": the text stays put and a glow runs through the heading.
 * - "intro": the fly-in, which kindles the name as the die lands.
 */
export type Arrival = "intro" | "conjure" | "kindle";

/** Face numbers to their short labels, for the dock and the arrows. */
export type Labels = Record<FaceNumber, string>;
