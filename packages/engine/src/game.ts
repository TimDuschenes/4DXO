import { GRID_SIZE, initialLayers, isTransform, legalDirections, moveLayer, transformLayer, LAYER_COUNT } from './geometry';
import { completeLines, emptyBoard, winningLinesAfterMark, winningLinesAfterMove, withMark } from './win';
import type { Board, GridCell, LayerMove, Layers, Line, Mark, Player } from './types';

export const MAX_STRIKES = 3;
/** Cube-view uses per player per game. */
export const CUBE_USES = 3;

export type StepKind = 'place' | 'choose' | 'move';
export interface Step {
  kind: StepKind;
  actor: Player;
}

const S = (actor: Player, kind: StepKind): Step => ({ actor, kind });

/** One full cycle (rules.md §5): 14 marks plus two choose/move pairs = 18 steps. */
export const SCHEDULE: readonly Step[] = [
  S(1, 'place'), S(2, 'place'), S(1, 'place'), S(2, 'place'), S(1, 'place'), S(2, 'place'),
  S(1, 'place'),
  S(2, 'choose'), S(1, 'move'),
  S(2, 'place'), S(1, 'place'), S(2, 'place'), S(1, 'place'), S(2, 'place'), S(1, 'place'),
  S(2, 'place'),
  S(1, 'choose'), S(2, 'move'),
];

export const markOf = (p: Player): Mark => (p === 1 ? 'X' : 'O');
export const other = (p: Player): Player => (p === 1 ? 2 : 1);

/**
 * A player's claim: the most recent play they may declare on (rules.md §6).
 * Replaced by that player's own next play; the opponent's plays never touch it.
 */
export type Claim =
  /** Their last mark: a winning line must include this cell. */
  | { kind: 'mark'; cell: GridCell }
  /** A layer move: a winning line must not have existed in `before`. */
  | { kind: 'move'; before: Layers };

/** A declaration that was not a win under the claim but whose symbol has a line anyway. */
export interface Expired {
  player: Player;
  line: Line;
}

export type Result =
  | { type: 'win'; winner: Player; line: Line; layers: Layers }
  | { type: 'forfeit'; loser: Player; winner: Player }
  | { type: 'draw' };

export interface GameState {
  /** Hard mode: movers may also turn or flip the chosen layer. A table setting, kept on restart. */
  hard: boolean;
  board: Board;
  layers: Layers;
  /** Index into SCHEDULE. */
  step: number;
  /** Layer chosen in the current choose/move pair. */
  chosen: number | null;
  strikes: Record<Player, number>;
  /** Cube-view uses left per player. */
  cubeUses: Record<Player, number>;
  claims: Record<Player, Claim | null>;
  /** Declare is inactive after a strike or expired win, until that player's next play. */
  locked: Record<Player, boolean>;
  /** Last expired declaration; cleared by the next play of any kind. */
  expired: Expired | null;
  result: Result | null;
}

export type Action =
  | { type: 'place'; player: Player; cell: GridCell }
  | { type: 'choose'; player: Player; layer: number }
  | { type: 'move'; player: Player; dir: LayerMove }
  | { type: 'declare'; player: Player }
  | { type: 'cube'; player: Player }
  | { type: 'setHard'; hard: boolean }
  | { type: 'restart' };

export type Reject =
  | 'game-over'
  | 'wrong-step'
  | 'wrong-player'
  | 'out-of-bounds'
  | 'occupied'
  | 'bad-layer'
  | 'blocked'
  | 'not-hard'
  | 'no-cube-uses'
  | 'locked';

export type Outcome = { ok: true; state: GameState } | { ok: false; reason: Reject };

export function newGame(hard = false): GameState {
  return {
    hard,
    board: emptyBoard(),
    layers: initialLayers(),
    step: 0,
    chosen: null,
    strikes: { 1: 0, 2: 0 },
    cubeUses: { 1: CUBE_USES, 2: CUBE_USES },
    claims: { 1: null, 2: null },
    locked: { 1: false, 2: false },
    expired: null,
    result: null,
  };
}

export const currentStep = (s: GameState): Step => SCHEDULE[s.step % SCHEDULE.length]!;

const ok = (state: GameState): Outcome => ({ ok: true, state });
const no = (reason: Reject): Outcome => ({ ok: false, reason });

function isFull(board: Board): boolean {
  return board.every((row) => row.every((c) => c !== null));
}

function declare(s: GameState, player: Player): Outcome {
  // A draw stays declarable: the 121st mark's placer may still have a win.
  const draw = s.result?.type === 'draw';
  if (s.result && !draw) return no('game-over');
  if (s.locked[player]) return no('locked');

  const mark = markOf(player);
  const claim = s.claims[player];
  const lines = !claim
    ? []
    : claim.kind === 'mark'
      ? winningLinesAfterMark(s.board, s.layers, mark, claim.cell)
      : winningLinesAfterMove(s.board, claim.before, s.layers, mark);
  if (lines.length > 0) {
    return ok({ ...s, expired: null, result: { type: 'win', winner: player, line: lines[0]!, layers: s.layers } });
  }
  if (draw) return no('game-over'); // an invalid declaration cannot strike a finished (drawn) game

  const old = completeLines(s.board, s.layers, mark);
  const locked = { ...s.locked, [player]: true };
  if (old.length > 0) return ok({ ...s, locked, expired: { player, line: old[0]! } });

  const strikes = { ...s.strikes, [player]: s.strikes[player] + 1 };
  if (strikes[player] >= MAX_STRIKES) {
    return ok({ ...s, strikes, locked, result: { type: 'forfeit', loser: player, winner: other(player) } });
  }
  return ok({ ...s, strikes, locked });
}

export function reduce(s: GameState, a: Action): Outcome {
  if (a.type === 'restart') return ok(newGame(s.hard));
  if (a.type === 'setHard') return ok({ ...s, hard: a.hard });
  if (a.type === 'declare') return declare(s, a.player);
  if (s.result) return no('game-over');

  // Cube view: spends a use on the player's own turn, whatever the step. Does not advance the game.
  if (a.type === 'cube') {
    if (a.player !== currentStep(s).actor) return no('wrong-player');
    if (s.cubeUses[a.player] <= 0) return no('no-cube-uses');
    return ok({ ...s, cubeUses: { ...s.cubeUses, [a.player]: s.cubeUses[a.player] - 1 } });
  }

  const step = currentStep(s);
  if (a.type !== step.kind) return no('wrong-step');
  if (a.player !== step.actor) return no('wrong-player');
  const p = a.player;
  /** Common to every play: advance, clear the expired note, free this player's Declare button. */
  const played = (st: GameState, claim: Claim | null): GameState => ({
    ...st,
    step: (s.step + 1) % SCHEDULE.length,
    expired: null,
    locked: { ...st.locked, [p]: false },
    claims: { ...st.claims, [p]: claim },
  });

  if (a.type === 'place') {
    const { col, row } = a.cell;
    if (!Number.isInteger(col) || !Number.isInteger(row) || col < 0 || row < 0 || col >= GRID_SIZE || row >= GRID_SIZE)
      return no('out-of-bounds');
    if (s.board[row]![col] !== null) return no('occupied');
    const board = withMark(s.board, a.cell, markOf(p));
    return ok(played({ ...s, board, result: isFull(board) ? { type: 'draw' } : null }, { kind: 'mark', cell: a.cell }));
  }

  if (a.type === 'choose') {
    if (!Number.isInteger(a.layer) || a.layer < 0 || a.layer >= LAYER_COUNT) return no('bad-layer');
    return ok(played({ ...s, chosen: a.layer }, null));
  }

  // move: both players get a move claim; the mover's own play also unlocks them.
  const layer = s.chosen!;
  let layers: Layers;
  if (isTransform(a.dir)) {
    if (!s.hard) return no('not-hard');
    layers = transformLayer(s.layers, layer, a.dir);
  } else {
    if (!legalDirections(s.layers, layer).includes(a.dir)) return no('blocked');
    layers = moveLayer(s.layers, layer, a.dir)!;
  }
  const claim: Claim = { kind: 'move', before: s.layers };
  return ok(played({ ...s, layers, chosen: null, claims: { ...s.claims, [other(p)]: claim } }, claim));
}

/**
 * Rebuild a game from its action log. Stops at the first rejected action and reports its index,
 * so a stored log that no longer replays is detectable. Both state and log are plain JSON.
 */
export function replay(actions: readonly Action[], hard = false): { state: GameState; failedAt: number | null } {
  let state = newGame(hard);
  for (let i = 0; i < actions.length; i++) {
    const out = reduce(state, actions[i]!);
    if (!out.ok) return { state, failedAt: i };
    state = out.state;
  }
  return { state, failedAt: null };
}
