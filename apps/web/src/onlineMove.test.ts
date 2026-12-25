import { describe, expect, it } from 'vitest';
import { newGame, reduce, type GameState, type Player } from '@4dxo/engine';
import type { GameRow } from './games';
import { applyPlan, planWrite, playerNumber, type WritePlan } from './onlineMove';

const A = 'user-a'; // creator, player 1, X
const B = 'user-b'; // opponent, player 2, O

const rowOf = (state: GameState, over: Partial<GameRow> = {}): GameRow => ({
  id: 'g1', code: 'a-b-c-d', creator_id: A, opponent_id: B, status: 'active',
  state, moves: [], step: 7, to_move_id: A, winner_id: null, end_reason: null,
  creator_seen: false, opponent_seen: false, ...over,
});

const plan = (row: GameRow, me: Player, action: Parameters<typeof planWrite>[2]): WritePlan => {
  const p = planWrite(row, me, action);
  if ('error' in p) throw new Error(`unexpected error ${p.error}`);
  return p;
};
const errorOf = (row: GameRow, me: Player, action: Parameters<typeof planWrite>[2]) => {
  const p = planWrite(row, me, action);
  return 'error' in p ? p.error : null;
};

/** Apply plays straight through the engine (turn order from the schedule), to reach a position. */
function after(...plays: Parameters<typeof reduce>[1][]): GameState {
  let s = newGame();
  for (const a of plays) {
    const out = reduce(s, a);
    if (!out.ok) throw new Error(`setup rejected: ${out.reason}`);
    s = out.state;
  }
  return s;
}

const cell = (col: number, row: number) => ({ col, row });

describe('playerNumber', () => {
  it('maps creator to 1, opponent to 2, others to null', () => {
    const row = rowOf(newGame());
    expect(playerNumber(row, A)).toBe(1);
    expect(playerNumber(row, B)).toBe(2);
    expect(playerNumber(row, 'someone-else')).toBeNull();
  });
});

describe('planWrite: plays', () => {
  it('writes a mark through make_move, names the next mover and logs it', () => {
    const p = plan(rowOf(newGame()), 1, { type: 'place', cell: cell(5, 5) });
    expect(p.rpc).toBe('make_move');
    expect(p.args.p_expected_step).toBe(7);
    expect(p.args.p_next_mover).toBe(B);
    expect(p.args.p_end_reason).toBeUndefined();
    expect(p.entry).toMatchObject({ actor: 1, kind: 'place' });
    expect(p.args.p_entry).toEqual(p.entry);
    expect(p.state.step).toBe(1);
  });

  it('refuses a play when it is the other player\'s step', () => {
    expect(errorOf(rowOf(newGame()), 2, { type: 'place', cell: cell(5, 5) })).toBe('not_your_turn');
  });

  it('hands over to the same player when the schedule says so (choose then move)', () => {
    // Steps 0-6 are marks X O X O X O X, then O chooses a layer and X moves it.
    const marks: Parameters<typeof reduce>[1][] = [];
    for (let i = 0; i < 7; i++) marks.push({ type: 'place', player: (i % 2 === 0 ? 1 : 2) as Player, cell: cell(i, 0) });
    const s = after(...marks);
    const p = plan(rowOf(s), 2, { type: 'choose', layer: 0 });
    expect(p.args.p_next_mover).toBe(A); // X moves the chosen layer
    expect(p.entry).toMatchObject({ actor: 2, kind: 'choose', ref: '1' });
  });

  it('passes the engine\'s own refusals through (occupied cell)', () => {
    const s = after({ type: 'place', player: 1, cell: cell(5, 5) });
    expect(errorOf(rowOf(s), 2, { type: 'place', cell: cell(5, 5) })).toBe('occupied');
  });

  it('refuses everything once the game is not active', () => {
    expect(errorOf(rowOf(newGame(), { status: 'finished' }), 1, { type: 'place', cell: cell(5, 5) })).toBe('not_active');
    expect(errorOf(rowOf(newGame(), { status: 'finished' }), 1, { type: 'declare' })).toBe('not_active');
  });
});

describe('planWrite: declarations', () => {
  it('a wrong declaration is a strike through submit_declaration and does not end the game', () => {
    const s = after({ type: 'place', player: 1, cell: cell(5, 5) });
    const p = plan(rowOf(s, { to_move_id: B }), 2, { type: 'declare' }); // off-turn is fine
    expect(p.rpc).toBe('submit_declaration');
    expect(p.state.strikes[2]).toBe(1);
    expect(p.args.p_end_reason).toBeUndefined();
    expect(p.entry).toBeNull();
  });

  it('a third strike ends the game as strikes, the other player winning', () => {
    let s = newGame();
    for (let i = 0; i < 2; i++) {
      // Each strike locks Declare until that player's next play, so play a mark in between.
      s = (reduce(s, { type: 'declare', player: 2 }) as { state: GameState }).state;
      s = { ...s, locked: { ...s.locked, 2: false } };
    }
    expect(s.strikes[2]).toBe(2);
    const p = plan(rowOf(s), 2, { type: 'declare' });
    expect(p.args.p_end_reason).toBe('strikes');
    expect(p.args.p_winner).toBe(A);
  });

  it('refuses a locked declarer', () => {
    const s = (reduce(newGame(), { type: 'declare', player: 2 }) as { state: GameState }).state;
    expect(errorOf(rowOf(s), 2, { type: 'declare' })).toBe('locked');
  });
});

describe('planWrite: cube', () => {
  it('spends a use through submit_declaration, either player, any time', () => {
    const p = plan(rowOf(newGame()), 2, { type: 'cube' });
    expect(p.rpc).toBe('submit_declaration');
    expect(p.state.cubeUses[2]).toBe(newGame().cubeUses[2] - 1);
    expect(p.entry).toBeNull();
    expect(p.args.p_end_reason).toBeUndefined();
  });

  it('refuses when no uses are left', () => {
    const s = { ...newGame(), cubeUses: { 1: 0, 2: 3 } } as GameState;
    expect(errorOf(rowOf(s), 1, { type: 'cube' })).toBe('no-cube-uses');
  });
});

describe('planWrite: draw', () => {
  const drawn = { ...newGame(), result: { type: 'draw' } } as GameState;

  it('agreeing a draw ends the game with no winner', () => {
    const p = plan(rowOf(drawn), 1, { type: 'agreeDraw' });
    expect(p.rpc).toBe('submit_declaration');
    expect(p.args.p_end_reason).toBe('draw');
    expect(p.args.p_winner).toBeNull();
  });

  it('cannot be agreed unless the board is full', () => {
    expect(errorOf(rowOf(newGame()), 1, { type: 'agreeDraw' })).toBe('not_a_draw');
  });

  it('refuses plays on a drawn board', () => {
    expect(errorOf(rowOf(drawn), 1, { type: 'place', cell: cell(0, 0) })).toBe('game-over');
  });
});

describe('applyPlan', () => {
  it('shows a play at once: new step, log entry, next mover', () => {
    const row = rowOf(newGame());
    const p = plan(row, 1, { type: 'place', cell: cell(5, 5) });
    const next = applyPlan(row, p);
    expect(next.step).toBe(8);
    expect(next.moves).toHaveLength(1);
    expect(next.to_move_id).toBe(B);
    expect(next.status).toBe('active');
  });

  it('shows a game-ending write as finished with its winner', () => {
    const row = rowOf({ ...newGame(), strikes: { 1: 0, 2: 2 } } as GameState);
    const next = applyPlan(row, plan(row, 2, { type: 'declare' }));
    expect(next.status).toBe('finished');
    expect(next.end_reason).toBe('strikes');
    expect(next.winner_id).toBe(A);
    expect(next.to_move_id).toBeNull();
  });
});
