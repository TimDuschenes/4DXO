import { currentStep, reduce, type GameState, type Player, type Reject } from '@4dxo/engine';
import type { HistoryEntry } from './components/Timeline';
import { historyEntry, type Play } from './historyEntry';
import type { GameRow } from './games';

/** What the local player can do. Declarations and cube views are allowed off-turn; plays and the draw agreement are not special. */
export type OnlineAction = Play | { type: 'cube' } | { type: 'declare' } | { type: 'agreeDraw' };

/** One database write, ready to send. `state` is what the screen shows while the write is in flight. */
export interface WritePlan {
  rpc: 'make_move' | 'submit_declaration';
  args: Record<string, unknown>;
  state: GameState;
  /** The Timeline entry this write adds, or null (declarations, cube views). */
  entry: HistoryEntry | null;
}

export type PlanError = 'not_active' | 'not_your_turn' | 'no_opponent' | 'not_a_draw' | Reject;

/** The player number (1 = creator = X, 2 = opponent = O) of a user in this game, or null if not in it. */
export function playerNumber(row: GameRow, userId: string): Player | null {
  return row.creator_id === userId ? 1 : row.opponent_id === userId ? 2 : null;
}

const idOf = (row: GameRow, p: Player): string | null => (p === 1 ? row.creator_id : row.opponent_id);

/**
 * Turns "this player does this" into the database call that records it, or says why it can't be done.
 *
 * The database re-checks turn, status and step on its own; this keeps the screen from sending what
 * would be refused, and works out the fields the database cannot (next mover, who won).
 * A full board is not an end: the game stays active until someone declares a win or both agree to a draw.
 */
export function planWrite(row: GameRow, me: Player, action: OnlineAction): WritePlan | { error: PlanError } {
  if (row.status !== 'active') return { error: 'not_active' };
  const state = row.state;
  const base = { p_game: row.id, p_expected_step: row.step };

  if (action.type === 'agreeDraw') {
    if (state.result?.type !== 'draw') return { error: 'not_a_draw' };
    return {
      rpc: 'submit_declaration',
      args: { ...base, p_state: state, p_end_reason: 'draw', p_winner: null },
      state,
      entry: null,
    };
  }

  if (action.type === 'cube' || action.type === 'declare') {
    const out = reduce(state, { type: action.type, player: me });
    if (!out.ok) return { error: out.reason };
    const next = out.state;
    const result = next.result;
    let end: { p_end_reason: string; p_winner: string } | null = null;
    if (result?.type === 'win') {
      end = { p_end_reason: 'win', p_winner: idOf(row, result.winner)! };
    } else if (result?.type === 'forfeit') {
      end = { p_end_reason: 'strikes', p_winner: idOf(row, result.winner)! };
    }
    return {
      rpc: 'submit_declaration',
      args: { ...base, p_state: next, ...(end ?? {}) },
      state: next,
      entry: null,
    };
  }

  // A play: only on your own step.
  if (currentStep(state).actor !== me) return { error: 'not_your_turn' };
  const out = reduce(state, { ...action, player: me });
  if (!out.ok) return { error: out.reason };
  const next = out.state;
  const nextMover = idOf(row, currentStep(next).actor);
  if (!nextMover) return { error: 'no_opponent' };
  const entry = historyEntry(state, action, me);
  return {
    rpc: 'make_move',
    args: { ...base, p_state: next, p_next_mover: nextMover, p_entry: entry },
    state: next,
    entry,
  };
}

/** The row as it will be once `plan` is saved, so the screen can update before the database answers. */
export function applyPlan(row: GameRow, plan: WritePlan): GameRow {
  const a = plan.args;
  const next: GameRow = {
    ...row,
    state: plan.state,
    moves: plan.entry ? [...row.moves, plan.entry] : row.moves,
    step: row.step + 1,
  };
  if (typeof a.p_end_reason === 'string') {
    return {
      ...next,
      status: 'finished',
      to_move_id: null,
      winner_id: (a.p_winner as string | null | undefined) ?? null,
      end_reason: a.p_end_reason as GameRow['end_reason'],
      creator_seen: false,
      opponent_seen: false,
    };
  }
  return plan.rpc === 'make_move' ? { ...next, to_move_id: a.p_next_mover as string } : next;
}
