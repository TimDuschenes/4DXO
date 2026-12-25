import { useEffect, useRef, useState } from 'react';
import { MAX_STRIKES, currentStep, lineGridCells, markOf, type LayerMove, type Player } from '@4dxo/engine';
import { Board } from './components/Board';
import { CubeView } from './components/CubeView';
import { ArrowLeftIcon, FlagIcon, QuestionIcon } from './components/Icons';
import { LayerPicks } from './components/LayerPicks';
import { Modal } from './components/Modal';
import { RulesModal } from './components/RulesModal';
import { SidePanel, type End } from './components/SidePanel';
import { ThemeToggle } from './components/ThemeToggle';
import { Timeline } from './components/Timeline';
import { forfeitGame, GameError, makeMove, markSeen, submitDeclaration, type GameRow } from './games';
import { applyPlan, planWrite, playerNumber, type OnlineAction } from './onlineMove';
import { usePlayer } from './player';
import { Link } from './router';
import { useNoHover } from './useNoHover';

interface Props {
  game: GameRow;
  names: Record<string, string>;
  /** Show this row now (our own write, before the database has answered). */
  onRow: (row: GameRow) => void;
  /** Reload the game from the database (after a refused write). */
  onRefetch: () => void;
}

interface Notice { id: number; player: Player; text: string }
type ModalName = 'cube' | 'rules' | 'forfeit' | null;

/** An active or finished online game: the board, your own controls only, and your opponent's moves as they arrive. */
export function OnlineBoard({ game, names, onRow, onRefetch }: Props) {
  const user = usePlayer();
  const me = playerNumber(game, user.id) ?? 1;
  const opp: Player = me === 1 ? 2 : 1;
  const oppId = opp === 1 ? game.creator_id : game.opponent_id;
  const oppName = names[oppId ?? ''] ?? 'your opponent';

  const [hovered, setHovered] = useState<number | null>(null);
  const [pending, setPending] = useState<number | null>(null);
  const [modal, setModal] = useState<ModalName>(null);
  const [themeKey, setThemeKey] = useState('');
  const [notice, setNotice] = useState<Notice | null>(null);
  const [problem, setProblem] = useState('');
  const busy = useRef(false);
  const touch = useNoHover();

  const state = game.state;
  const r = state.result;
  const active = game.status === 'active';
  const live = active && !r; // plays are possible
  const drawPending = active && r?.type === 'draw';
  const step = currentStep(state);
  const myStep = live && step.actor === me;
  const choosing = myStep && step.kind === 'choose';
  const moving = myStep && step.kind === 'move' && state.chosen !== null;

  // ---- writing ----
  const send = async (action: OnlineAction): Promise<boolean> => {
    if (busy.current) return false;
    const plan = planWrite(game, me, action);
    if ('error' in plan) return false;
    busy.current = true;
    setProblem('');
    onRow(applyPlan(game, plan));
    try {
      await (plan.rpc === 'make_move' ? makeMove(plan.args) : submitDeclaration(plan.args));
      return true;
    } catch (e) {
      const reason = e instanceof GameError ? e.reason : '';
      setProblem(
        ['stale_step', 'not_your_turn', 'not_active'].includes(reason)
          ? 'The game had moved on, so that did not go through. It has been refreshed.'
          : 'Could not save that. Check your connection and try again.',
      );
      onRefetch();
      return false;
    } finally {
      busy.current = false;
    }
  };

  const forfeit = async () => {
    setModal(null);
    try {
      await forfeitGame(game.id);
    } catch {
      setProblem('Could not forfeit. Check your connection and try again.');
    }
    onRefetch();
  };

  // ---- strike pop-ups: any rise in a player's strikes shows on their side, whoever's screen it is ----
  const strikes = useRef(state.strikes);
  useEffect(() => {
    for (const p of [1, 2] as const) {
      if (state.strikes[p] > strikes.current[p]) {
        const left = MAX_STRIKES - state.strikes[p];
        setNotice({ id: Date.now(), player: p, text: `Not a win. ${left} declaration${left === 1 ? '' : 's'} remaining.` });
      }
    }
    strikes.current = state.strikes;
  }, [state.strikes]);
  const noticeId = notice?.id;
  useEffect(() => {
    if (noticeId === undefined) return;
    const t = setTimeout(() => setNotice((n) => (n?.id === noticeId ? null : n)), 3500);
    return () => clearTimeout(t);
  }, [noticeId]);
  useEffect(() => {
    if (!problem) return;
    const t = setTimeout(() => setProblem(''), 6000);
    return () => clearTimeout(t);
  }, [problem]);

  // ---- opening a finished game clears its notice (Home's list uses this) ----
  const unseen = game.status === 'finished' && !(me === 1 ? game.creator_seen : game.opponent_seen);
  useEffect(() => {
    if (unseen) markSeen(game.id).catch(() => {}); // a missed call only leaves the notice on Home
  }, [unseen, game.id]);

  // ---- what is shown ----
  const winCells = r?.type === 'win' ? lineGridCells(r.layers, r.line) : [];
  const oldCells = state.expired ? lineGridCells(state.layers, state.expired.line) : [];
  const winnerNo: Player | null =
    game.winner_id === null ? null : game.winner_id === game.creator_id ? 1 : 2;
  const endLabel = (p: Player): End | null => {
    if (game.status !== 'finished') return null;
    if (game.end_reason === 'draw' || winnerNo === null) return { label: 'DRAW', forfeit: false };
    return { label: winnerNo === p ? 'WIN' : 'LOSS', forfeit: game.end_reason === 'forfeit' || game.end_reason === 'strikes' };
  };
  const messageFor = (p: Player): string =>
    notice?.player === p ? notice.text
    : state.expired?.player === p ? "The line was not created on your most recent play. The win doesn't count. Continue playing."
    : '';

  const myMark = markOf(me);
  let prompt: string;
  if (game.status === 'finished') {
    prompt =
      game.end_reason === 'draw' ? 'Game over: draw'
      : game.end_reason === 'forfeit' ? (winnerNo === me ? `${oppName} forfeited. You win` : 'You forfeited')
      : winnerNo === me ? 'Game over: you won' : 'Game over: you lost';
  } else if (drawPending) {
    prompt = 'Board full. A draw, unless someone can declare a win';
  } else if (myStep) {
    prompt =
      step.kind === 'place' ? `Your turn (${myMark}): place a mark`
      : step.kind === 'choose' ? `Your turn (${myMark}): select a layer:`
      : `Your turn (${myMark}): move layer ${(state.chosen ?? 0) + 1}`;
  } else {
    prompt =
      step.kind === 'place' ? `Waiting for ${oppName} to place a mark`
      : step.kind === 'choose' ? `Waiting for ${oppName} to select a layer`
      : `Waiting for ${oppName} to move layer ${(state.chosen ?? 0) + 1}`;
  }

  // ---- controls (own turn only) ----
  const choose = (layer: number) => {
    if (!choosing) return;
    setPending(null);
    setHovered(null);
    void send({ type: 'choose', layer });
  };
  // Touch has no hover preview, so a tap on the board opens a "Select layer N?" confirm first.
  const pickOnBoard = (layer: number) => {
    if (!choosing) return;
    if (touch) setPending(layer);
    else choose(layer);
  };
  const highlight = state.chosen !== null && step.kind === 'move' && live ? state.chosen : (choosing ? (hovered ?? pending) : null);

  const keyHandler = useRef<(e: KeyboardEvent) => void>(() => {});
  keyHandler.current = (e) => {
    if (modal || e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
    const k = e.key.toLowerCase();
    if (choosing && k >= '1' && k <= '4') choose(Number(k) - 1);
    else if (moving && k.startsWith('arrow')) {
      e.preventDefault();
      void send({ type: 'move', dir: k.slice(5) as LayerMove });
    }
  };
  useEffect(() => {
    const on = (e: KeyboardEvent) => keyHandler.current(e);
    window.addEventListener('keydown', on);
    return () => window.removeEventListener('keydown', on);
  }, []);

  const openCube = async () => {
    setHovered(null);
    if (await send({ type: 'cube' })) setModal('cube');
  };

  const side = (p: Player) => {
    const mine = p === me;
    return (
      <SidePanel
        player={p}
        mark={markOf(p)}
        active={live && step.actor === p}
        canDeclare={mine && active && !state.locked[p]}
        declareLeft={MAX_STRIKES - state.strikes[p]}
        onDeclare={() => void send({ type: 'declare' })}
        message={messageFor(p)}
        cubeLeft={state.cubeUses[p]}
        canCube={mine && live && state.cubeUses[p] > 0}
        onCube={() => void openCube()}
        end={endLabel(p)}
      />
    );
  };

  return (
    <div className="app">
      <header className="corner">
        <h1>
          <Link to="/" className="corner-logo">
            <ArrowLeftIcon />
            4DXO
          </Link>
        </h1>
        <div className="corner-actions">
          <button type="button" className="corner-btn" aria-label="Rules" title="Rules" onClick={() => setModal('rules')}>
            <QuestionIcon />
          </button>
          <ThemeToggle onChange={setThemeKey} />
          {active && (
            <button type="button" className="corner-btn" aria-label="Forfeit" title="Forfeit" onClick={() => setModal('forfeit')}>
              <FlagIcon />
            </button>
          )}
        </div>
      </header>
      <p className="online-who">
        You are <strong>{myMark}</strong> · playing <strong>{oppName}</strong> ({markOf(opp)})
      </p>
      <div className="stage">
        {/* Left side is Player 1 (X, the creator), right side is Player 2 (O). */}
        {side(1)}
        <main className="stage-board">
          <Board
            key={themeKey}
            board={state.board}
            layers={state.layers}
            ghost={myStep && step.kind === 'place' ? myMark : null}
            onPlace={(cell) => void send({ type: 'place', cell })}
            selectable={choosing}
            highlight={highlight}
            arrowsFor={moving ? state.chosen : null}
            onLayerClick={pickOnBoard}
            onLayerHover={setHovered}
            pending={choosing ? pending : null}
            onConfirm={() => pending !== null && choose(pending)}
            onCancel={() => {
              setPending(null);
              setHovered(null);
            }}
            hard={state.hard}
            onMove={(dir) => void send({ type: 'move', dir })}
            winCells={winCells}
            oldCells={oldCells}
            ended={r?.type === 'win'}
          />
          <Timeline history={game.moves} stepIndex={state.step} live={live}>
            {prompt}
            {choosing && <LayerPicks onHover={setHovered} onPick={choose} />}
          </Timeline>
          {drawPending && (
            <div className="draw-agree">
              <button type="button" className="modal-btn primary" onClick={() => void send({ type: 'agreeDraw' })}>
                Agree a draw
              </button>
            </div>
          )}
          {problem && <p className="online-problem" role="alert">{problem}</p>}
        </main>
        {side(2)}
      </div>
      {modal === 'cube' && <CubeView board={state.board} layers={state.layers} onClose={() => setModal(null)} />}
      {modal === 'rules' && <RulesModal onClose={() => setModal(null)} />}
      {modal === 'forfeit' && (
        <Modal title="Forfeit this game?" onClose={() => setModal(null)}>
          <p>{oppName} will win and the game ends for both of you.</p>
          <div className="modal-actions">
            <button type="button" className="modal-btn" onClick={() => setModal(null)}>Keep playing</button>
            <button type="button" className="modal-btn primary" onClick={() => void forfeit()}>Forfeit</button>
          </div>
        </Modal>
      )}
    </div>
  );
}
