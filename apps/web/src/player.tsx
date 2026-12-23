import { createContext, useCallback, useContext, useEffect, useState, type FormEvent, type ReactNode } from 'react';
import { ensureSession, getSupabase, configError } from './supabase';
import { ThemeToggle } from './components/ThemeToggle';

export const NAME_MAX = 30;

interface PlayerValue {
  id: string;
  name: string;
  /** Save a new screen name. Throws a readable Error on failure. */
  rename: (name: string) => Promise<void>;
}

type State =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'needs-name'; id: string }
  | { status: 'ready'; id: string; name: string };

const PlayerContext = createContext<PlayerValue | null>(null);

export function usePlayer(): PlayerValue {
  const v = useContext(PlayerContext);
  if (!v) throw new Error('usePlayer must be used inside PlayerGate');
  return v;
}

/** Trimmed name, or a message saying what is wrong with it. */
export function checkName(raw: string): { name: string } | { problem: string } {
  const name = raw.trim().replace(/\s+/g, ' ');
  if (!name) return { problem: 'Enter a name.' };
  if (name.length > NAME_MAX) return { problem: `Use ${NAME_MAX} characters or fewer.` };
  return { name };
}

async function savePlayerName(id: string, name: string, exists: boolean): Promise<void> {
  const db = getSupabase();
  const { error } = exists
    ? await db.from('players').update({ name }).eq('id', id)
    : await db.from('players').insert({ id, name });
  if (error) {
    console.error('Saving screen name failed:', error);
    throw new Error('Could not save your name. Check your connection and try again.');
  }
}

/** Signs the browser in anonymously and blocks everything until the player has a screen name. */
export function PlayerGate({ children }: { children: ReactNode }) {
  const [state, setState] = useState<State>({ status: 'loading' });
  // Whether a players row exists yet (decides insert vs update when saving).
  const [exists, setExists] = useState(false);

  const load = useCallback(async () => {
    setState({ status: 'loading' });
    try {
      const id = await ensureSession();
      const { data, error } = await getSupabase().from('players').select('name').eq('id', id).maybeSingle();
      if (error) throw error;
      setExists(Boolean(data));
      setState(data ? { status: 'ready', id, name: data.name as string } : { status: 'needs-name', id });
    } catch {
      setState({ status: 'error', message: 'Could not reach the game server. Check your connection and try again.' });
    }
  }, []);

  useEffect(() => {
    if (configError) setState({ status: 'error', message: configError });
    else void load();
  }, [load]);

  const rename = useCallback(
    async (name: string) => {
      if (state.status === 'loading' || state.status === 'error') return;
      await savePlayerName(state.id, name, exists);
      setExists(true);
      setState({ status: 'ready', id: state.id, name });
    },
    [state, exists],
  );

  if (state.status === 'loading') {
    return <Shell><p>Loading…</p></Shell>;
  }
  if (state.status === 'error') {
    return (
      <Shell>
        <p role="alert">{state.message}</p>
        {!configError && <button type="button" className="page-btn" onClick={() => void load()}>Try again</button>}
      </Shell>
    );
  }
  if (state.status === 'needs-name') {
    return (
      <Shell title="Choose a screen name">
        <p>This is the name your opponent sees. You can change it later from Home.</p>
        <NameForm initial="" submitLabel="Continue" onSubmit={rename} />
      </Shell>
    );
  }
  return <PlayerContext.Provider value={{ id: state.id, name: state.name, rename }}>{children}</PlayerContext.Provider>;
}

function Shell({ title, children }: { title?: string; children: ReactNode }) {
  return (
    <main className="page">
      <header className="page-head">
        <span className="page-logo">4DXO</span>
        <ThemeToggle onChange={() => {}} />
      </header>
      {title && <h2>{title}</h2>}
      {children}
    </main>
  );
}

/** Name field with validation and a save button. Used by the first-visit prompt and the Home rename dialog. */
export function NameForm({
  initial,
  submitLabel,
  onSubmit,
  onCancel,
}: {
  initial: string;
  submitLabel: string;
  onSubmit: (name: string) => Promise<void>;
  onCancel?: () => void;
}) {
  const [value, setValue] = useState(initial);
  const [problem, setProblem] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const checked = checkName(value);
    if ('problem' in checked) return setProblem(checked.problem);
    setBusy(true);
    setProblem('');
    try {
      await onSubmit(checked.name);
    } catch (err) {
      setProblem(err instanceof Error ? err.message : 'Could not save your name.');
      setBusy(false);
    }
  };

  return (
    <form className="name-form" onSubmit={submit} noValidate>
      <label htmlFor="screen-name">Screen name</label>
      <input
        id="screen-name"
        className="name-input"
        value={value}
        maxLength={NAME_MAX}
        autoFocus
        autoComplete="nickname"
        aria-invalid={problem ? true : undefined}
        aria-describedby={problem ? 'screen-name-problem' : undefined}
        onChange={(e) => setValue(e.target.value)}
      />
      {problem && <p id="screen-name-problem" role="alert" className="name-problem">{problem}</p>}
      <div className="modal-actions">
        {onCancel && <button type="button" className="modal-btn" onClick={onCancel}>Cancel</button>}
        <button type="submit" className="modal-btn primary" disabled={busy}>{submitLabel}</button>
      </div>
    </form>
  );
}
