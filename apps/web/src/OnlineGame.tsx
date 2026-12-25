import { useCallback, useEffect, useRef, useState } from 'react';
import { Modal } from './components/Modal';
import { cancelGame, fetchGame, fetchNames, GameError, joinGame, lookupGame, watchGame, type GameRow } from './games';
import { OnlineBoard } from './OnlineBoard';
import { Page } from './pages';
import { usePlayer } from './player';
import { Link, navigate } from './router';

type View =
  | { kind: 'loading' }
  | { kind: 'error' }
  | { kind: 'notfound' }
  | { kind: 'join'; creatorName: string }
  | { kind: 'full' }
  | { kind: 'cancelled' }
  | { kind: 'member'; game: GameRow; names: Record<string, string> };

/** /[code]: works out whether you are in the game, can join it, or should see full / cancelled / 404. */
export function OnlineGame({ code }: { code: string }) {
  const [view, setView] = useState<View>({ kind: 'loading' });
  const [joinProblem, setJoinProblem] = useState('');
  const [joining, setJoining] = useState(false);

  // silent = refresh in the background without flashing "Loading".
  const load = useCallback(
    async (silent = false) => {
      if (!silent) setView({ kind: 'loading' });
      try {
        const info = await lookupGame(code);
        if (!info) return setView({ kind: 'notfound' });
        if (!info.isMember) {
          if (info.status === 'awaiting') return setView({ kind: 'join', creatorName: info.creatorName });
          return setView({ kind: info.status === 'cancelled' ? 'cancelled' : 'full' });
        }
        const game = await fetchGame(code);
        if (!game) return setView({ kind: 'notfound' });
        const ids = [game.creator_id, ...(game.opponent_id ? [game.opponent_id] : [])];
        setView({ kind: 'member', game, names: await fetchNames(ids) });
      } catch {
        // A failed background refresh keeps what is on screen.
        if (!silent) setView({ kind: 'error' });
      }
    },
    [code],
  );

  useEffect(() => {
    void load();
  }, [load]);

  // A phone that slept may have missed live updates: refresh when the tab is shown again.
  useEffect(() => {
    const on = () => document.visibilityState === 'visible' && void load(true);
    document.addEventListener('visibilitychange', on);
    return () => document.removeEventListener('visibilitychange', on);
  }, [load]);

  // Live updates while the game is open: the creator sees the join, either player sees a cancel,
  // and every move arrives as the new row itself (no refetch).
  const gameId = view.kind === 'member' ? view.game.id : null;
  const live = view.kind === 'member' && view.game.status !== 'cancelled';
  const names = view.kind === 'member' ? view.names : null;
  const namesRef = useRef(names);
  namesRef.current = names;
  useEffect(() => {
    if (!gameId || !live) return;
    return watchGame(
      gameId,
      (row) =>
        setView((v) => {
          if (v.kind !== 'member') return v;
          // Someone joined (we do not have their name yet) or an update was missed: refetch everything.
          if ((row.opponent_id && !namesRef.current?.[row.opponent_id]) || row.step > v.game.step + 1) {
            void load(true);
            return v;
          }
          // The payload leaves out big unchanged columns, so lay it over what we have.
          const merged = { ...v.game, ...row };
          return row.step > v.game.step || row.status !== v.game.status ? { ...v, game: merged } : v;
        }),
      // After the connection (re)opens, catch up on anything missed.
      (s) => s === 'live' && void load(true),
    );
  }, [gameId, live, load]);

  // Show a row now (our own write, before the database answers).
  const showRow = useCallback(
    (game: GameRow) => setView((v) => (v.kind === 'member' ? { ...v, game } : v)),
    [],
  );

  const join = async () => {
    setJoining(true);
    setJoinProblem('');
    try {
      await joinGame(code);
      await load();
    } catch (e) {
      const reason = e instanceof GameError ? e.reason : '';
      if (reason === 'full') setView({ kind: 'full' });
      else if (reason === 'cancelled') setView({ kind: 'cancelled' });
      else setJoinProblem('Could not join the game. Check your connection and try again.');
      setJoining(false);
    }
  };

  switch (view.kind) {
    case 'loading':
      return <Page title="Game"><p>Loading…</p></Page>;
    case 'error':
      return (
        <Page title="Game">
          <p role="alert">Could not load this game. Check your connection and try again.</p>
          <button type="button" className="page-btn" onClick={() => void load()}>Try again</button>
        </Page>
      );
    case 'notfound':
      return (
        <Page title="Game not found">
          <p>There is no game with this code. Check the link for typos.</p>
          <Link to="/" className="page-btn">Back to Home</Link>
        </Page>
      );
    case 'full':
      return (
        <Page title="This game is full">
          <p>Two players are already in this game.</p>
          <Link to="/" className="page-btn">Start your own game</Link>
        </Page>
      );
    case 'cancelled':
      return (
        <Page title="This game has been cancelled">
          <p>The person who made it cancelled before you joined.</p>
          <Link to="/" className="page-btn">Create a new game</Link>
        </Page>
      );
    case 'join':
      return (
        <Page title="Join this game?">
          <p><strong>{view.creatorName}</strong> has invited you to a game of 4DXO. They will play X and move first.</p>
          {joinProblem && <p role="alert" className="name-problem">{joinProblem}</p>}
          <button type="button" className="page-btn" disabled={joining} onClick={() => void join()}>Join game</button>
        </Page>
      );
    case 'member':
      return <MemberView game={view.game} names={view.names} onRow={showRow} onRefetch={() => void load(true)} />;
  }
}

interface MemberProps {
  game: GameRow;
  names: Record<string, string>;
  onRow: (row: GameRow) => void;
  onRefetch: () => void;
}

function MemberView({ game, names, onRow, onRefetch }: MemberProps) {
  // A cancelled game vanishes for its creator at once.
  useEffect(() => {
    if (game.status === 'cancelled') navigate('/');
  }, [game.status]);

  if (game.status === 'cancelled') return null;
  if (game.status === 'awaiting') return <Awaiting game={game} />;
  return <OnlineBoard game={game} names={names} onRow={onRow} onRefetch={onRefetch} />;
}

function Awaiting({ game }: { game: GameRow }) {
  const url = `${window.location.origin}/${game.code}`;
  const [copied, setCopied] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [problem, setProblem] = useState('');

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setProblem('Copying was blocked. Select the link and copy it by hand.');
    }
  };

  const cancel = async () => {
    try {
      await cancelGame(game.id);
      navigate('/');
    } catch (e) {
      setConfirming(false);
      // 'not_cancellable' = someone joined a moment ago; the live update will move us on.
      setProblem(
        e instanceof GameError && e.reason === 'not_cancellable'
          ? 'Someone has just joined, so the game can no longer be cancelled.'
          : 'Could not cancel the game. Check your connection and try again.',
      );
    }
  };

  return (
    <Page title="Awaiting player 2">
      <p>Send this link to your opponent. The game starts when they open it and join.</p>
      <div className="share">
        <input className="name-input share-link" readOnly value={url} aria-label="Game link" onFocus={(e) => e.currentTarget.select()} />
        <button type="button" className="modal-btn primary" onClick={() => void copy()}>{copied ? 'Copied' : 'Copy'}</button>
      </div>
      {problem && <p role="alert" className="name-problem">{problem}</p>}
      <nav className="page-links">
        <Link to="/" className="page-btn">Back to Home</Link>
        <button type="button" className="page-btn" onClick={() => setConfirming(true)}>Cancel game</button>
      </nav>
      {confirming && (
        <Modal title="Cancel this game?" onClose={() => setConfirming(false)}>
          <p>Nobody has joined yet. If they open the link later, they will see that it was cancelled.</p>
          <div className="modal-actions">
            <button type="button" className="modal-btn" onClick={() => setConfirming(false)}>Keep it</button>
            <button type="button" className="modal-btn primary" onClick={() => void cancel()}>Cancel game</button>
          </div>
        </Modal>
      )}
    </Page>
  );
}
