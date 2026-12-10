import type { Mark } from '@4dxo/engine';

/** Geometric X (two strokes) and O (circle), drawn with currentColor. */
export function MarkGlyph({ mark, className }: { mark: Mark; className?: string }) {
  return (
    <svg className={`glyph${className ? ` ${className}` : ''}`} viewBox="0 0 100 100" aria-hidden="true">
      {mark === 'X' ? (
        <path d="M24 24 L76 76 M76 24 L24 76" />
      ) : (
        <circle cx="50" cy="50" r="28" />
      )}
    </svg>
  );
}
