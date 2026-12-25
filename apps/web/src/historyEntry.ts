import { cellRef, type GameState, type GridCell, type LayerMove, type Player } from '@4dxo/engine';
import type { HistoryEntry } from './components/Timeline';

// ︎ keeps the two-way arrows as text glyphs rather than emoji.
export const ARROW: Record<LayerMove, string> = {
  up: '↑', down: '↓', left: '←', right: '→',
  rotcw: '↻', rotccw: '↺', flipx: '↔︎', flipy: '↕︎',
};

/** The three plays that make a Timeline entry (declarations and cube views do not). */
export type Play =
  | { type: 'place'; cell: GridCell }
  | { type: 'choose'; layer: number }
  | { type: 'move'; dir: LayerMove };

/** The Timeline entry for `player` making `play` from `before` (the state before the play). */
export function historyEntry(before: GameState, play: Play, player: Player): HistoryEntry {
  if (play.type === 'place') {
    return { actor: player, kind: 'place', ref: cellRef(play.cell), desc: cellRef(play.cell) };
  }
  if (play.type === 'choose') {
    return { actor: player, kind: 'choose', ref: String(play.layer + 1), desc: `L${play.layer + 1}` };
  }
  return {
    actor: player, kind: 'move', ref: ARROW[play.dir],
    desc: `L${(before.chosen ?? 0) + 1} ${ARROW[play.dir]}`,
  };
}
