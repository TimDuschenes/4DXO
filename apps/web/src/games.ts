import { newGame, type GameState } from '@4dxo/engine';
import { CodeCollisionError, createWithUniqueCode } from './gameCode';
import { getSupabase } from './supabase';

export type GameStatus = 'awaiting' | 'active' | 'finished' | 'cancelled';

/** A row of the `games` table (snake_case, as the database returns it). */
export interface GameRow {
  id: string;
  code: string;
  creator_id: string;
  opponent_id: string | null;
  status: GameStatus;
  state: GameState;
  step: number;
  to_move_id: string | null;
  winner_id: string | null;
  end_reason: 'win' | 'draw' | 'forfeit' | 'strikes' | null;
  creator_seen: boolean;
  opponent_seen: boolean;
}

/** A refusal from the database; `reason` is the plain word the SQL function raised (e.g. 'full'). */
export class GameError extends Error {
  constructor(readonly reason: string) {
    super(reason);
    this.name = 'GameError';
  }
}

interface DbError { message: string; code?: string }

const fail = (e: DbError): never => {
  throw new GameError(e.message);
};

/** Create an online game under a fresh code (retrying on a code clash). The creator is player 1 (X) and moves first. */
export async function createOnlineGame(hard: boolean): Promise<{ id: string; code: string }> {
  const db = getSupabase();
  const { code, result } = await createWithUniqueCode(async (c) => {
    const { data, error } = await db.rpc('create_game', { p_code: c, p_state: newGame(hard) });
    if (error) {
      if (error.code === '23505') throw new CodeCollisionError();
      fail(error);
    }
    return data as string;
  });
  return { id: result, code };
}

export interface CodeInfo {
  status: GameStatus;
  creatorName: string;
  isMember: boolean;
}

/** Status of a code without reading the game. null = no such code. */
export async function lookupGame(code: string): Promise<CodeInfo | null> {
  const { data, error } = await getSupabase().rpc('lookup_game', { p_code: code });
  if (error) fail(error);
  const row = (data as { status: GameStatus; creator_name: string; is_member: boolean }[] | null)?.[0];
  return row ? { status: row.status, creatorName: row.creator_name, isMember: row.is_member } : null;
}

export async function joinGame(code: string): Promise<void> {
  const { error } = await getSupabase().rpc('join_game', { p_code: code });
  if (error) fail(error);
}

export async function cancelGame(id: string): Promise<void> {
  const { error } = await getSupabase().rpc('cancel_game', { p_game: id });
  if (error) fail(error);
}

/** A game you are in, by code. null if it doesn't exist or isn't yours. */
export async function fetchGame(code: string): Promise<GameRow | null> {
  const { data, error } = await getSupabase().from('games').select('*').eq('code', code).maybeSingle();
  if (error) fail(error);
  return (data as GameRow | null) ?? null;
}

/** Screen names of the players you share a game with, keyed by player id (includes you). */
export async function fetchNames(ids: string[]): Promise<Record<string, string>> {
  const { data, error } = await getSupabase().from('players').select('id,name').in('id', ids);
  if (error) fail(error);
  return Object.fromEntries(((data ?? []) as { id: string; name: string }[]).map((p) => [p.id, p.name]));
}

/** Call `onChange` whenever this game's row changes. Returns an unsubscribe function. */
export function watchGame(id: string, onChange: () => void): () => void {
  const db = getSupabase();
  const channel = db
    .channel(`game-${id}`)
    .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'games', filter: `id=eq.${id}` }, onChange)
    .subscribe();
  return () => void db.removeChannel(channel);
}
