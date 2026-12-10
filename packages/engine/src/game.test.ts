import { describe, expect, it } from 'vitest';
import {
  MAX_STRIKES, SCHEDULE, currentStep, newGame, reduce,
  type Action, type GameState,
} from './game';
import { initialLayers } from './geometry';
import { emptyBoard, lineGridCells } from './win';
import { LINES } from './geometry';
import type { Board, GridCell, Layers, Player } from './types';

function run(s: GameState, a: Action): GameState {
  const r = reduce(s, a);
  if (!r.ok) throw new Error(`rejected ${a.type}: ${r.reason}`);
  return r.state;
}

/** rules.md §5 table, written out independently of SCHEDULE. */
const TABLE: [Player, string][] = [
  [1, 'place'], [2, 'place'], [1, 'place'], [2, 'place'], [1, 'place'], [2, 'place'], [1, 'place'],
  [2, 'choose'], [1, 'move'],
  [2, 'place'], [1, 'place'], [2, 'place'], [1, 'place'], [2, 'place'], [1, 'place'], [2, 'place'],
  [1, 'choose'], [2, 'move'],
];

describe('turn cycle', () => {
  it('SCHEDULE matches the rules.md table', () => {
    expect(SCHEDULE.map((s) => [s.actor, s.kind])).toEqual(TABLE);
  });

  it('scripted two-cycle game follows the table, then repeats', () => {
    let s = newGame();
    let cell = 0;
    const layersSeen: Layers[] = [];
    for (let i = 0; i < TABLE.length * 2; i++) {
      const [actor, kind] = TABLE[i % TABLE.length]!;
      expect(currentStep(s)).toEqual({ actor, kind });
      if (kind === 'place') {
        // spread marks out; X/O alternation means no accidental line within this script
        s = run(s, { type: 'place', player: actor, cell: { col: cell % 11, row: Math.floor(cell / 11) } });
        cell += 3;
        if (cell >= 121) cell -= 120;
      } else if (kind === 'choose') {
        s = run(s, { type: 'choose', player: actor, layer: 0 });
      } else {
        s = run(s, { type: 'move', player: actor, dir: s.layers[0]!.col === 1 ? 'left' : 'right' });
        layersSeen.push(s.layers);
      }
    }
    expect(s.step).toBe(0);
    expect(s.result).toBeNull();
    expect(layersSeen).toHaveLength(4);
    expect(layersSeen[0]).not.toEqual(initialLayers());
  });

  it('rejects wrong player and wrong step', () => {
    const s = newGame();
    expect(reduce(s, { type: 'place', player: 2, cell: { col: 0, row: 0 } })).toEqual({ ok: false, reason: 'wrong-player' });
    expect(reduce(s, { type: 'choose', player: 1, layer: 0 })).toEqual({ ok: false, reason: 'wrong-step' });
  });

  it('rejects occupied and out-of-bounds cells', () => {
    const s = run(newGame(), { type: 'place', player: 1, cell: { col: 5, row: 5 } });
    expect(reduce(s, { type: 'place', player: 2, cell: { col: 5, row: 5 } })).toEqual({ ok: false, reason: 'occupied' });
    expect(reduce(s, { type: 'place', player: 2, cell: { col: 11, row: 0 } })).toEqual({ ok: false, reason: 'out-of-bounds' });
  });
});

describe('choose / move', () => {
  const atMove = (layers: Layers): GameState => ({ ...newGame(), step: 8, chosen: 0, layers });

  it('chooser (P2) and mover (P1) swap in the second pair', () => {
    expect(SCHEDULE[7]).toEqual({ actor: 2, kind: 'choose' });
    expect(SCHEDULE[8]).toEqual({ actor: 1, kind: 'move' });
    expect(SCHEDULE[16]).toEqual({ actor: 1, kind: 'choose' });
    expect(SCHEDULE[17]).toEqual({ actor: 2, kind: 'move' });
  });

  it('rejects moves that leave the grid, accepts legal ones', () => {
    const edge = atMove([{ col: 0, row: 0 }, ...initialLayers().slice(1)] as unknown as Layers);
    expect(reduce(edge, { type: 'move', player: 1, dir: 'left' })).toEqual({ ok: false, reason: 'blocked' });
    expect(reduce(edge, { type: 'move', player: 1, dir: 'up' })).toEqual({ ok: false, reason: 'blocked' });
    const moved = run(edge, { type: 'move', player: 1, dir: 'right' });
    expect(moved.layers[0]).toEqual({ col: 1, row: 0 });
    expect(moved.chosen).toBeNull();
  });

  it('rejects an invalid layer index', () => {
    const s: GameState = { ...newGame(), step: 7 };
    expect(reduce(s, { type: 'choose', player: 2, layer: 4 })).toEqual({ ok: false, reason: 'bad-layer' });
  });
});

describe('declarations', () => {
  const line = LINES[0]!;
  const cells = lineGridCells(initialLayers(), line);
  const withX = (n: number): Board =>
    cells.slice(0, n).reduce<Board>((b, c) => b.map((r, y) => r.map((v, x) => (x === c.col && y === c.row ? 'X' : v))), emptyBoard());
  const free: GridCell = { col: 10, row: 10 };

  it('a mark win can be declared after the opponent replies; the opponent mark stays', () => {
    const s1 = run({ ...newGame(), board: withX(3) }, { type: 'place', player: 1, cell: cells[3]! });
    const s2 = run(s1, { type: 'place', player: 2, cell: free });
    const s3 = run(s2, { type: 'declare', player: 1 });
    expect(s3.result).toMatchObject({ type: 'win', winner: 1 });
    expect(s3.board[10]![10]).toBe('O');
    expect(reduce(s3, { type: 'place', player: 2, cell: { col: 9, row: 9 } })).toEqual({ ok: false, reason: 'game-over' });
  });

  it('declaring is possible at any time, even with nothing played (a strike)', () => {
    const s = run(newGame(), { type: 'declare', player: 2 });
    expect(s.strikes[2]).toBe(1);
  });

  it('own next mark replaces the claim: an older line becomes an expired win, not a strike', () => {
    const s1 = run({ ...newGame(), board: withX(3) }, { type: 'place', player: 1, cell: cells[3]! });
    const s2 = run(s1, { type: 'place', player: 2, cell: free });
    const s3 = run(s2, { type: 'place', player: 1, cell: { col: 0, row: 0 } });
    const s4 = run(s3, { type: 'declare', player: 1 });
    expect(s4.result).toBeNull();
    expect(s4.strikes[1]).toBe(0);
    expect(s4.expired).toMatchObject({ player: 1 });
    expect(s4.locked[1]).toBe(true);
  });

  it('the opponent cannot declare on my mark', () => {
    const s = run({ ...newGame(), board: withX(3) }, { type: 'place', player: 1, cell: cells[3]! });
    const d = run(s, { type: 'declare', player: 2 });
    expect(d.result).toBeNull();
    expect(d.strikes[2]).toBe(1);
  });

  it('a layer choice also cancels the mark claim', () => {
    // P1 completes the line with mark 7; P2 has chosen, so P2 has no claim; P1 has not moved yet.
    const s0: GameState = { ...newGame(), step: 6, board: withX(3) };
    const s1 = run(s0, { type: 'place', player: 1, cell: cells[3]! });
    const s2 = run(s1, { type: 'choose', player: 2, layer: 0 });
    expect(s2.claims[2]).toBeNull();
    expect(s2.claims[1]).toMatchObject({ kind: 'mark' }); // P1 has not played since: still valid
    expect(run(s2, { type: 'declare', player: 1 }).result).toMatchObject({ type: 'win', winner: 1 });
  });

  it('after an expired win the button is locked until that player plays; the note clears on any play', () => {
    const board = withX(4);
    let s = run({ ...newGame(), board, step: 1 }, { type: 'place', player: 2, cell: free });
    s = run(s, { type: 'declare', player: 1 }); // X line exists but was not just made
    expect(s.expired).toMatchObject({ player: 1 });
    expect(reduce(s, { type: 'declare', player: 1 })).toEqual({ ok: false, reason: 'locked' });
    s = run(s, { type: 'place', player: 1, cell: { col: 0, row: 10 } });
    expect(s.expired).toBeNull();
    expect(s.locked[1]).toBe(false);
  });

  it('a strike locks the button until the next play; third strike forfeits', () => {
    let s = run(newGame(), { type: 'place', player: 1, cell: { col: 0, row: 0 } });
    s = run(s, { type: 'declare', player: 1 });
    expect(s.strikes[1]).toBe(1);
    expect(reduce(s, { type: 'declare', player: 1 })).toEqual({ ok: false, reason: 'locked' });
    for (let i = 2; i <= MAX_STRIKES; i++) {
      s = run(s, { type: 'place', player: 2, cell: { col: i, row: 0 } });
      s = run(s, { type: 'place', player: 1, cell: { col: i, row: 5 } });
      s = run(s, { type: 'declare', player: 1 });
    }
    expect(s.result).toEqual({ type: 'forfeit', loser: 1, winner: 2 });
  });

  it('after a layer move either player may declare a newly formed line, until their own next play', () => {
    const before = initialLayers();
    const after: Layers = [before[0], { col: 6, row: 2 }, before[2], before[3]];
    const board = [before[0], after[1], before[2], before[3]].reduce<Board>(
      (b, c) => b.map((r, y) => r.map((v, x) => (x === c.col && y === c.row ? 'O' : v))), emptyBoard());
    const s0: GameState = { ...newGame(), step: 8, chosen: 1, board };
    const s1 = run(s0, { type: 'move', player: 1, dir: 'down' });
    expect(s1.layers).toEqual(after);
    expect(s1.claims[1]).toMatchObject({ kind: 'move' });
    expect(s1.claims[2]).toMatchObject({ kind: 'move' });
    // P2 plays a mark: that replaces P2's claim, so P2 can no longer win on the move.
    const s2 = run(s1, { type: 'place', player: 2, cell: free });
    const d = run(s2, { type: 'declare', player: 2 });
    expect(d.result).toBeNull();
    expect(d.expired).toMatchObject({ player: 2 });
    // Without playing, P2 wins.
    expect(run(s1, { type: 'declare', player: 2 }).result).toMatchObject({ type: 'win', winner: 2 });
  });

  it('the mover cannot reuse the move claim for a line that already existed', () => {
    const s0: GameState = { ...newGame(), step: 8, chosen: 0, board: withX(4) };
    const s1 = run(s0, { type: 'move', player: 1, dir: 'right' });
    expect(s1.result).toBeNull();
  });
});

describe('end states', () => {
  it('a full board is a draw', () => {
    const board: Board = Array.from({ length: 11 }, (_, r) =>
      Array.from({ length: 11 }, (_, c) => (r === 10 && c === 10 ? null : (r + c) % 2 ? 'X' : 'O')));
    const s = run({ ...newGame(), board }, { type: 'place', player: 1, cell: { col: 10, row: 10 } });
    expect(s.result).toEqual({ type: 'draw' });
    expect(reduce(s, { type: 'place', player: 2, cell: { col: 0, row: 0 } })).toEqual({ ok: false, reason: 'game-over' });
  });

  it('restart returns a fresh game with P1 to move', () => {
    const s = run(newGame(), { type: 'place', player: 1, cell: { col: 0, row: 0 } });
    const r = run(s, { type: 'restart' });
    expect(r).toEqual(newGame());
    expect(currentStep(r)).toEqual({ actor: 1, kind: 'place' });
  });
});

describe('Hard mode', () => {
  /** Plays 7 marks (no wins possible) and the pick, leaving P1 to move layer 0. */
  function toMove(hard: boolean): GameState {
    let s = run(newGame(), { type: 'setHard', hard });
    const cells: [number, number][] = [[0, 0], [10, 0], [0, 10], [10, 10], [5, 0], [5, 10], [0, 5]];
    cells.forEach(([col, row], i) => {
      s = run(s, { type: 'place', player: i % 2 === 0 ? 1 : 2, cell: { col, row } });
    });
    return run(s, { type: 'choose', player: 2, layer: 0 });
  }

  it('rejects turns and flips when Hard is off', () => {
    const r = reduce(toMove(false), { type: 'move', player: 1, dir: 'rotcw' });
    expect(r).toEqual({ ok: false, reason: 'not-hard' });
  });

  it('a turn is a move: layer rotates in place, claims set for both, step advances', () => {
    const s = run(toMove(true), { type: 'move', player: 1, dir: 'rotcw' });
    expect(s.layers[0]).toMatchObject({ col: 1, row: 1, orient: [0, -1, 1, 0] });
    expect(s.claims[1]?.kind).toBe('move');
    expect(s.claims[2]?.kind).toBe('move');
    expect(currentStep(s).kind).toBe('place');
  });

  it('keeps Hard on restart', () => {
    expect(run(toMove(true), { type: 'restart' }).hard).toBe(true);
  });
});
