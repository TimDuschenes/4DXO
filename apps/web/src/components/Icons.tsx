/**
 * Icons from Lucide (https://lucide.dev, ISC licence), inlined so the project needs no icon dependency.
 * All are 24x24; stroke, width and size come from the CSS of the button that holds them.
 * To add one: copy its <path>/<circle> elements from the Lucide SVG.
 */
import type { ReactNode } from 'react';

const icon = (children: ReactNode) => () => (
  <svg viewBox="0 0 24 24" aria-hidden="true">{children}</svg>
);

export const SkullIcon = icon(
  <>
    <path d="m12.5 17-.5-1-.5 1z" />
    <path d="M15 22a1 1 0 0 0 1-1v-1a2 2 0 0 0 1.56-3.25 8 8 0 1 0-11.12 0A2 2 0 0 0 8 20v1a1 1 0 0 0 1 1z" />
    <circle cx="15" cy="12" r="1" />
    <circle cx="9" cy="12" r="1" />
  </>,
);

/** Lucide circle-question-mark */
export const QuestionIcon = icon(
  <>
    <circle cx="12" cy="12" r="10" />
    <path d="M9 9.5a3 3 0 0 1 6 0c0 2-2 2-3 3.5" />
    <path d="M12 17h.01" />
  </>,
);

/** Lucide rotate-ccw: also used for Restart ("wind back"). */
export const RotateCcwIcon = icon(
  <>
    <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
    <path d="M3 3v5h5" />
  </>,
);

export const RotateCwIcon = icon(
  <>
    <path d="M21 12a9 9 0 1 1-9-9c2.52 0 4.93 1 6.74 2.74L21 8" />
    <path d="M21 3v5h-5" />
  </>,
);

/** Light/dark split. */
export const ContrastIcon = icon(
  <>
    <circle cx="12" cy="12" r="10" />
    <path d="M12 18a6 6 0 0 0 0-12z" />
  </>,
);

/** Mirror left-right: vertical axis, triangles either side (Lucide flip-vertical-2). */
export const FlipLeftRightIcon = icon(
  <>
    <path d="M12 14v2" />
    <path d="M12 20v2" />
    <path d="M12 2v2" />
    <path d="M12 8v2" />
    <path d="M20.288 16.703A1 1 0 0 0 22 16V8a1 1 0 0 0-1.712-.703l-3.99 3.991a1 1 0 0 0-.001 1.424z" />
    <path d="M3.712 16.703A1 1 0 0 1 2 16V8a1 1 0 0 1 1.712-.703l3.99 3.991a1 1 0 0 1 .001 1.424z" />
  </>,
);

/** Mirror top-bottom: horizontal axis, triangles above and below (Lucide flip-horizontal-2). */
export const FlipTopBottomIcon = icon(
  <>
    <path d="M10 12H8" />
    <path d="M16 12h-2" />
    <path d="M22 12h-2" />
    <path d="M4 12H2" />
    <path d="M7.298 20.288A1 1 0 0 0 8 22h8a1 1 0 0 0 .703-1.712l-3.991-3.99a1 1 0 0 0-1.424-.001z" />
    <path d="M7.298 3.712A1 1 0 0 1 8 2h8a1 1 0 0 1 .703 1.712l-3.991 3.99a1 1 0 0 1-1.424.001z" />
  </>,
);

export const ChevronRightIcon = icon(<path d="m9 18 6-6-6-6" />);
export const CheckIcon = icon(<path d="M20 6 9 17l-5-5" />);
export const XIcon = icon(
  <>
    <path d="M18 6 6 18" />
    <path d="m6 6 12 12" />
  </>,
);

/** Lucide scroll-text: the game history (distinct from the rotate icon used for Restart). */
export const ScrollTextIcon = icon(
  <>
    <path d="M15 12h-5" />
    <path d="M15 8h-5" />
    <path d="M19 17V5a2 2 0 0 0-2-2H4" />
    <path d="M8 21h12a2 2 0 0 0 2-2v-1a1 1 0 0 0-1-1H11a1 1 0 0 0-1 1v1a2 2 0 1 1-4 0V5a2 2 0 1 0-4 0v2a1 1 0 0 0 1 1h3" />
  </>,
);
