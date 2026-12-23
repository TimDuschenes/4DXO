import { SCHEDULE, markOf } from '@4dxo/engine';
import type { HistoryEntry } from './TurnStrip';

/** Steps from the current one until the next "choose a layer" step (always at least 1). */
function turnsToLayerMove(stepIndex: number): number {
  for (let n = 1; n <= SCHEDULE.length; n++) {
    if (SCHEDULE[(stepIndex + n) % SCHEDULE.length]!.kind === 'choose') return n;
  }
  return SCHEDULE.length;
}

interface Props {
  /** The big centre text: whose turn it is and what to do. */
  prompt: string;
  last: HistoryEntry | null;
  live: boolean;
  stepIndex: number;
}

/** One line above the board: previous play (left), what to do now (centre), layer-move countdown (right). */
export function TurnStatus({ prompt, last, live, stepIndex }: Props) {
  const kind = SCHEDULE[stepIndex % SCHEDULE.length]!.kind;
  const n = turnsToLayerMove(stepIndex);
  // The countdown is only useful while marks are being placed; it hides on the layer steps and at game over.
  const showNext = live && kind === 'place';
  return (
    <div className="turn-status">
      <div className="turn-grid">
        <p className="turn-prompt" aria-live="polite">{prompt}</p>
        <p className="turn-last">{last ? `Last:\n${markOf(last.actor)} ${last.desc}` : ''}</p>
        <p className="turn-next">{showNext ? `Layer move\nin ${n} turn${n === 1 ? '' : 's'}` : ''}</p>
      </div>
    </div>
  );
}
