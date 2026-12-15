import { describe, expect, it } from 'vitest';
import { CUBE_USES, newGame, reduce, replay, type Action, type GameState } from './game';

function run(s: GameState, a: Action): GameState {
  const r = reduce(s, a);
  if (!r.ok) throw new Error(`rejected ${a.type}: ${r.reason}`);
  return r.state;
}

/** 7 marks, then player 2 chooses layer 1 (index 0) and player 1 moves it right. */
const LOG: Action[] = [
  { type: 'place', player: 1, cell: { col: 0, row: 0 } },
  { type: 'place', player: 2, cell: { col: 1, row: 0 } },
  { type: 'place', player: 1, cell: { col: 2, row: 0 } },
  { type: 'place', player: 2, cell: { col: 3, row: 0 } },
  { type: 'place', player: 1, cell: { col: 4, row: 0 } },
  { type: 'place', player: 2, cell: { col: 5, row: 0 } },
  { type: 'place', player: 1, cell: { col: 6, row: 0 } },
  { type: 'choose', player: 2, layer: 1 },
  { type: 'move', player: 1, dir: 'down' },
];

const json = <T,>(v: T): T => JSON.parse(JSON.stringify(v)) as T;

describe('serialisation', () => {
  it('a mid-game state round-trips through JSON unchanged and keeps playing', () => {
    const { state, failedAt } = replay(LOG);
    expect(failedAt).toBeNull();
    const back = json(state);
    expect(back).toEqual(state);
    const next = run(back, { type: 'place', player: 2, cell: { col: 0, row: 5 } });
    const same = run(state, { type: 'place', player: 2, cell: { col: 0, row: 5 } });
    expect(next).toEqual(same);
  });

  it('a Hard-mode state with an orientation round-trips', () => {
    let s = newGame(true);
    for (const a of LOG.slice(0, 8)) s = run(s, a);
    s = run(s, { type: 'move', player: 1, dir: 'rotcw' });
    expect(json(s)).toEqual(s);
  });

  it('the action log round-trips and replays to the same state', () => {
    const direct = replay(LOG).state;
    const viaJson = replay(json(LOG)).state;
    expect(viaJson).toEqual(direct);
  });

  it('replay reports the index of the first rejected action', () => {
    const bad: Action[] = [...LOG.slice(0, 2), { type: 'place', player: 1, cell: { col: 0, row: 0 } }];
    expect(replay(bad).failedAt).toBe(2);
  });
});

describe('cube uses in game state', () => {
  it('starts with CUBE_USES each', () => {
    expect(newGame().cubeUses).toEqual({ 1: CUBE_USES, 2: CUBE_USES });
  });

  it('spends a use on the player\'s own turn without advancing the game', () => {
    const s = newGame();
    const r = run(s, { type: 'cube', player: 1 });
    expect(r.cubeUses).toEqual({ 1: CUBE_USES - 1, 2: CUBE_USES });
    expect(r.step).toBe(s.step);
    expect(r.board).toEqual(s.board);
  });

  it('is rejected out of turn and when uses run out', () => {
    let s = newGame();
    expect(reduce(s, { type: 'cube', player: 2 })).toEqual({ ok: false, reason: 'wrong-player' });
    for (let i = 0; i < CUBE_USES; i++) s = run(s, { type: 'cube', player: 1 });
    expect(reduce(s, { type: 'cube', player: 1 })).toEqual({ ok: false, reason: 'no-cube-uses' });
  });

  it('is available during choose and move steps, and restart refills it', () => {
    let s = newGame();
    for (const a of LOG.slice(0, 7)) s = run(s, a);
    s = run(s, { type: 'cube', player: 2 }); // choose step: player 2
    s = run(s, LOG[7]!);
    s = run(s, { type: 'cube', player: 1 }); // move step: player 1
    expect(s.cubeUses).toEqual({ 1: CUBE_USES - 1, 2: CUBE_USES - 1 });
    expect(run(s, { type: 'restart' }).cubeUses).toEqual({ 1: CUBE_USES, 2: CUBE_USES });
  });

  it('survives the JSON round-trip', () => {
    const s = run(newGame(), { type: 'cube', player: 1 });
    expect(json(s).cubeUses).toEqual({ 1: CUBE_USES - 1, 2: CUBE_USES });
  });
});
