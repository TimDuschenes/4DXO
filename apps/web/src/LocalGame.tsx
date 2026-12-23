import { useEffect, useReducer, useRef, useState } from 'react';
import {
  MAX_STRIKES, cellRef, currentStep, lineGridCells, markOf, newGame, reduce,
  type GameState, type GridCell, type LayerMove, type Player,
} from '@4dxo/engine';
import { Board } from './components/Board';
import { CubeView } from './components/CubeView';
import { Modal as Dialog } from './components/Modal';
import { RestartModal } from './components/RestartModal';
import { Link, navigate } from './router';
import { RulesModal } from './components/RulesModal';
import { SidePanel, type End } from './components/SidePanel';
import { ScrollTextIcon, QuestionIcon, RotateCcwIcon, SkullIcon } from './components/Icons';
import { ThemeToggle } from './components/ThemeToggle';
import { TurnStrip, type HistoryEntry } from './components/TurnStrip';
import { TurnStatus } from './components/TurnStatus';

/** Wrong-challenge pop-up, shown on the challenger's side. */
interface Notice {
  id: number;
  player: Player;
  text: string;
}

interface UiState {
  game: GameState;
  history: HistoryEntry[];
  /** Transient strike message. Win / loss / draw labels come from game.result. */
  notice: Notice | null;
}

type UiAction =
  | { type: 'place'; cell: GridCell }
  | { type: 'choose'; layer: number }
  | { type: 'move'; dir: LayerMove }
  | { type: 'setHard'; hard: boolean }
  | { type: 'cube'; player: Player }
  | { type: 'declare'; player: Player; at: number }
  | { type: 'clearNotice'; id: number }
  | { type: 'restart' };

// \uFE0E keeps the two-way arrows as text glyphs rather than emoji.
const ARROW: Record<LayerMove, string> = {
  up: '↑', down: '↓', left: '←', right: '→',
  rotcw: '↻', rotccw: '↺', flipx: '↔\uFE0E', flipy: '↕\uFE0E',
};

function uiReduce(s: UiState, a: UiAction): UiState {
  if (a.type === 'restart') return { game: newGame(s.game.hard), history: [], notice: null };
  if (a.type === 'setHard') {
    const out = reduce(s.game, { type: 'setHard', hard: a.hard });
    return out.ok ? { ...s, game: out.state } : s;
  }
  if (a.type === 'cube') {
    const out = reduce(s.game, { type: 'cube', player: a.player });
    return out.ok ? { ...s, game: out.state } : s;
  }
  if (a.type === 'clearNotice') return s.notice?.id === a.id ? { ...s, notice: null } : s;

  if (a.type === 'declare') {
    const out = reduce(s.game, { type: 'declare', player: a.player });
    if (!out.ok) return s; // locked or game over: ignored
    const g = out.state;
    const struck = g.strikes[a.player] > s.game.strikes[a.player];
    const left = MAX_STRIKES - g.strikes[a.player];
    const notice = struck
      ? { id: a.at, player: a.player, text: `Not a win. ${left} declaration${left === 1 ? '' : 's'} remaining.` }
      : null;
    return { ...s, game: g, notice };
  }

  if (s.game.result) return s;
  const step = currentStep(s.game);
  if (a.type !== step.kind) return s;
  const player = step.actor;
  let entry: HistoryEntry;
  let out;
  if (a.type === 'place') {
    out = reduce(s.game, { type: 'place', player, cell: a.cell });
    entry = { actor: player, kind: 'place', ref: cellRef(a.cell), desc: cellRef(a.cell) };
  } else if (a.type === 'choose') {
    out = reduce(s.game, { type: 'choose', player, layer: a.layer });
    entry = { actor: player, kind: 'choose', ref: String(a.layer + 1), desc: `L${a.layer + 1}` };
  } else {
    out = reduce(s.game, { type: 'move', player, dir: a.dir });
    entry = {
      actor: player, kind: 'move', ref: ARROW[a.dir],
      desc: `L${(s.game.chosen ?? 0) + 1} ${ARROW[a.dir]}`,
    };
  }
  if (!out.ok) return s; // rejected (occupied, blocked...): state unchanged, nothing shifts
  return { ...s, game: out.state, history: [...s.history, entry], notice: null };
}

/** Touch devices (no hover): nothing previews the layer under the finger, so picking needs a confirm. */
const NO_HOVER = '(hover: none)';
function useNoHover(): boolean {
  const [noHover, setNoHover] = useState(() => window.matchMedia(NO_HOVER).matches);
  useEffect(() => {
    const mq = window.matchMedia(NO_HOVER);
    const on = () => setNoHover(mq.matches);
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, []);
  return noHover;
}

type Modal = 'cube' | 'rules' | 'history' | 'restart' | 'home' | null;

export function LocalGame() {
  const [ui, dispatch] = useReducer(uiReduce, undefined, () => ({ game: newGame(), history: [], notice: null }));
  const [hovered, setHovered] = useState<number | null>(null);
  const [pending, setPending] = useState<number | null>(null); // touch: tapped on the board, popover awaiting confirm
  const [modal, setModal] = useState<Modal>(null);
  const touch = useNoHover();
  // Bumped on every theme switch to remount the board, so no mark keeps a stale paint.
  const [themeKey, setThemeKey] = useState('');

  const { game } = ui;
  const step = currentStep(game);
  const actor: Player = step.actor;
  const live = !game.result;
  const choosing = live && step.kind === 'choose';
  const moving = live && step.kind === 'move' && game.chosen !== null;

  const declare = (player: Player) => dispatch({ type: 'declare', player, at: Date.now() });

  // Strike pop-ups fade after a moment.
  const noticeId = ui.notice?.id;
  useEffect(() => {
    if (noticeId === undefined) return;
    const t = setTimeout(() => dispatch({ type: 'clearNotice', id: noticeId }), 3500);
    return () => clearTimeout(t);
  }, [noticeId]);

  const r = game.result;
  const winCells = r?.type === 'win' ? lineGridCells(r.layers, r.line) : [];
  const oldCells = game.expired ? lineGridCells(game.layers, game.expired.line) : [];
  const endLabel = (p: Player): End | null =>
    !r ? null
    : r.type === 'draw' ? { label: 'DRAW', forfeit: false }
    : { label: r.winner === p ? 'WIN' : 'LOSS', forfeit: r.type === 'forfeit' };
  const messageFor = (p: Player): string =>
    ui.notice?.player === p ? ui.notice.text
    : game.expired?.player === p ? "The line was not created on your most recent play. The win doesn't count. Continue playing."
    : '';

  const prompt = !live
    ? 'Game over'
    : step.kind === 'place' ? `${markOf(actor)} to place a mark`
    : step.kind === 'choose' ? `${markOf(actor)} to choose a layer`
    : `${markOf(actor)} to move layer ${(game.chosen ?? 0) + 1}`;

  const choose = (layer: number) => {
    if (!choosing) return;
    dispatch({ type: 'choose', layer });
    setPending(null);
    setHovered(null);
  };
  // Tapping a layer on the board: with a mouse it chooses; on touch (no hover preview)
  // it opens a "Select layer N?" popover first. The side-panel buttons always choose.
  const pickOnBoard = (layer: number) => {
    if (!choosing) return;
    if (touch) setPending(layer);
    else choose(layer);
  };
  const cancelPending = () => {
    setPending(null);
    setHovered(null);
  };

  const highlight = moving ? game.chosen : (choosing ? (hovered ?? pending) : null);

  // Keys (either player): 1-4 pick a layer; arrows move it.
  // The listener is registered once and always calls the latest handler.
  const keyHandler = useRef<(e: KeyboardEvent) => void>(() => {});
  keyHandler.current = (e) => {
    if (modal || e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
    const k = e.key.toLowerCase();
    if (choosing && k >= '1' && k <= '4') choose(Number(k) - 1);
    else if (moving && k.startsWith('arrow')) {
      e.preventDefault();
      dispatch({ type: 'move', dir: k.slice(5) as LayerMove });
    }
  };
  useEffect(() => {
    const on = (e: KeyboardEvent) => keyHandler.current(e);
    window.addEventListener('keydown', on);
    return () => window.removeEventListener('keydown', on);
  }, []);

  const openCube = (p: Player) => {
    dispatch({ type: 'cube', player: p });
    setHovered(null);
    setModal('cube');
  };
  const closeModal = () => setModal(null);
  const restart = () => {
    dispatch({ type: 'restart' });
    setPending(null);
    setHovered(null);
    setModal(null);
  };

  const side = (p: Player) => (
    <SidePanel
      player={p}
      mark={markOf(p)}
      active={actor === p}
      layerPick={choosing && actor === p ? { onHover: setHovered, onPick: choose } : undefined}
      canDeclare={live && !game.locked[p]}
      declareLeft={MAX_STRIKES - game.strikes[p]}
      onDeclare={() => declare(p)}
      message={messageFor(p)}
      cubeLeft={game.cubeUses[p]}
      canCube={live && actor === p && game.cubeUses[p] > 0}
      onCube={() => openCube(p)}
      end={endLabel(p)}
    />
  );

  return (
    <div className="app">
      <header className="corner">
        <h1>
          <Link
            to="/"
            className="corner-logo"
            onClick={(e) => {
              // Mid-game: ask first. A finished or untouched game has nothing to lose.
              if (ui.history.length > 0 && !game.result) {
                e.preventDefault();
                setModal('home');
              }
            }}
          >
            4DXO
          </Link>
        </h1>
        <div className="corner-actions">
          <button type="button" className="corner-btn" aria-label="Game history" title="Game history" onClick={() => setModal('history')}>
            <ScrollTextIcon />
          </button>
          <button type="button" className="corner-btn" aria-label="Rules" title="Rules" onClick={() => setModal('rules')}>
            <QuestionIcon />
          </button>
          <button type="button" className="corner-btn" aria-label="Restart" title="Restart" onClick={() => setModal('restart')}>
            <RotateCcwIcon />
          </button>
          <ThemeToggle onChange={setThemeKey} />
          <button
            type="button"
            className={`corner-btn${game.hard ? ' on' : ''}`}
            aria-pressed={game.hard}
            aria-label="Hard mode"
            title={game.hard ? 'Hard mode: on' : 'Hard mode: off'}
            onClick={() => dispatch({ type: 'setHard', hard: !game.hard })}
          >
            <SkullIcon />
          </button>
        </div>
      </header>
      <div className="stage">
        <TurnStatus prompt={prompt} last={ui.history.at(-1) ?? null} live={live} stepIndex={game.step} />
        {/* Left side is Player 1, right side is Player 2. */}
        {side(1)}
        <main className="stage-board">
          <Board
            key={themeKey}
            board={game.board}
            layers={game.layers}
            ghost={live && step.kind === 'place' ? markOf(actor) : null}
            onPlace={(cell) => dispatch({ type: 'place', cell })}
            selectable={choosing}
            highlight={highlight}
            arrowsFor={moving ? game.chosen : null}
            onLayerClick={pickOnBoard}
            onLayerHover={setHovered}
            pending={choosing ? pending : null}
            onConfirm={() => pending !== null && choose(pending)}
            onCancel={cancelPending}
            hard={game.hard}
            onMove={(dir) => dispatch({ type: 'move', dir })}
            winCells={winCells}
            oldCells={oldCells}
            ended={r?.type === 'win'}
          />
        </main>
        {side(2)}
      </div>
      {modal === 'cube' && (
        <CubeView board={game.board} layers={game.layers} onClose={closeModal} />
      )}
      {modal === 'history' && (
        <Dialog title="Game history" onClose={closeModal}>
          <div className="history-modal">
            <TurnStrip history={ui.history} stepIndex={game.step} />
          </div>
        </Dialog>
      )}
      {modal === 'rules' && <RulesModal onClose={closeModal} />}
      {modal === 'restart' && <RestartModal onConfirm={restart} onClose={closeModal} />}
      {modal === 'home' && (
        <Dialog title="Return to home?" onClose={closeModal}>
          <p>This will end your local game.</p>
          <div className="modal-actions">
            <button type="button" className="modal-btn" onClick={closeModal}>Cancel</button>
            <button type="button" className="modal-btn primary" onClick={() => navigate('/')}>Return home</button>
          </div>
        </Dialog>
      )}
    </div>
  );
}
