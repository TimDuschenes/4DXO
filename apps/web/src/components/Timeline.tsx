import type { ReactNode } from 'react';
import { SCHEDULE, markOf, type Player, type StepKind } from '@4dxo/engine';
import { MarkGlyph } from './MarkGlyph';

export interface HistoryEntry {
  actor: Player;
  kind: StepKind;
  /** Short form shown in the timeline pill: 'E8', '2' (chose layer 2), '↑' (moved it). */
  ref: string;
  /** Short form for "what happened", e.g. 'E8', 'L1', 'L1 ↑'. */
  desc: string;
}

// More than can fit: the future list clips, so the timeline never shows an end.
const UPCOMING = 24;

const stepAt = (i: number) => SCHEDULE[i % SCHEDULE.length]!;

interface StepProps {
  actor: Player;
  kind: StepKind;
  /** Played steps only: text that turns the circle into a pill. */
  label?: string;
  now?: boolean;
}

/** One step: a circle with the actor's mark (layer steps: the same, reversed out), or a pill once played. */
function Step({ actor, kind, label, now }: StepProps) {
  const layerStep = kind !== 'place';
  const cls = ['tl-step', layerStep && 'layer-step', label && 'pill', now && 'now'].filter(Boolean).join(' ');
  return (
    <li className={cls} aria-current={now ? 'step' : undefined} aria-label={`${markOf(actor)} ${label ?? ''}`.trim()}>
      <MarkGlyph mark={markOf(actor)} />
      {label && <span className="tl-label">{label}</span>}
    </li>
  );
}

/** What a played step shows inside its pill. */
function pillLabel(h: HistoryEntry): string {
  return h.kind === 'choose' ? `L${h.ref}` : h.ref;
}

interface Props {
  history: HistoryEntry[];
  stepIndex: number;
  live: boolean;
  /** The prompt callout above the current step. */
  children: ReactNode;
}

/**
 * Prompt callout over a one-line timeline. All steps share one row with stable keys, so a step that has
 * just been played is the same element that was the current circle: it stretches into a pill while the
 * whole row slides left. The row is offset so the current step is always dead centre (see .tl-row).
 */
export function Timeline({ history, stepIndex, live, children }: Props) {
  const played = history.length;
  const total = live ? played + 1 + UPCOMING : played + 1;
  return (
    <section className="timeline">
      <div className="tl-callout" aria-live="polite">{children}</div>
      <div className="tl-track">
        <ol className="tl-row" aria-label="Turn order" style={{ ['--played' as string]: played }}>
          {Array.from({ length: total }, (_, n) => {
            if (n < played) {
              const h = history[n]!;
              return <Step key={n} actor={h.actor} kind={h.kind} label={pillLabel(h)} />;
            }
            if (!live) return <li key={n} className="tl-step over" aria-hidden="true" />;
            const s = stepAt(stepIndex + (n - played));
            return <Step key={n} actor={s.actor} kind={s.kind} now={n === played} />;
          })}
        </ol>
      </div>
    </section>
  );
}
