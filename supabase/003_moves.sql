-- 4DXO Phase 2f: a move log. Run AFTER 001_setup.sql (and 002 if you like).
-- Paste all into the SQL Editor and Run. Safe to run once; to undo, drop the
-- column and re-run the three functions from 001.
--
-- Adds games.moves (what the Timeline shows) and lets make_move /
-- submit_declaration append one entry per write. Cube uses and declarations
-- pass no entry, so the log holds only the plays.

alter table public.games add column if not exists moves jsonb not null default '[]'::jsonb;

-- The old versions have different argument lists: remove them, or both would exist.
drop function if exists public.make_move(uuid, integer, jsonb, uuid, text, uuid);
drop function if exists public.submit_declaration(uuid, integer, jsonb, text, uuid);
drop function if exists public._write_game(uuid, integer, jsonb, uuid, text, uuid, boolean);

create function public._write_game(
  p_game uuid, p_expected_step integer, p_state jsonb,
  p_next_mover uuid, p_end_reason text, p_winner uuid, p_is_declaration boolean,
  p_entry jsonb)
returns integer
language plpgsql security definer set search_path = '' as $$
declare g public.games; me uuid := auth.uid(); nxt uuid; log jsonb;
begin
  select * into g from public.games where id = p_game for update;
  if not found or (me is distinct from g.creator_id and me is distinct from g.opponent_id) then
    raise exception 'not_found';          -- same answer for "no such game" and "not yours"
  end if;
  if g.status <> 'active' then raise exception 'not_active'; end if;
  if not p_is_declaration and g.to_move_id is distinct from me then
    raise exception 'not_your_turn';
  end if;
  if g.step <> p_expected_step then raise exception 'stale_step'; end if;

  log := case when p_entry is null then g.moves else g.moves || jsonb_build_array(p_entry) end;

  if p_end_reason is not null then        -- the game ends with this write
    if p_winner is not null
       and p_winner is distinct from g.creator_id and p_winner is distinct from g.opponent_id then
      raise exception 'bad_winner';
    end if;
    update public.games
       set state = p_state, moves = log, step = step + 1, status = 'finished', to_move_id = null,
           winner_id = p_winner, end_reason = p_end_reason,
           creator_seen = false, opponent_seen = false, updated_at = now()
     where id = g.id;
  else
    nxt := case when p_is_declaration then g.to_move_id else p_next_mover end;
    if nxt is distinct from g.creator_id and nxt is distinct from g.opponent_id then
      raise exception 'bad_next_mover';
    end if;
    update public.games
       set state = p_state, moves = log, step = step + 1, to_move_id = nxt, updated_at = now()
     where id = g.id;
  end if;
  return g.step + 1;
end $$;

create function public.make_move(
  p_game uuid, p_expected_step integer, p_state jsonb, p_next_mover uuid,
  p_end_reason text default null, p_winner uuid default null, p_entry jsonb default null)
returns integer
language sql security definer set search_path = '' as $$
  select public._write_game(p_game, p_expected_step, p_state, p_next_mover, p_end_reason, p_winner, false, p_entry);
$$;

create function public.submit_declaration(
  p_game uuid, p_expected_step integer, p_state jsonb,
  p_end_reason text default null, p_winner uuid default null, p_entry jsonb default null)
returns integer
language sql security definer set search_path = '' as $$
  select public._write_game(p_game, p_expected_step, p_state, null, p_end_reason, p_winner, true, p_entry);
$$;

-- Same lock-down as 001: signed-in users only; the helper is for nobody.
do $$
declare f regprocedure;
begin
  for f in
    select p.oid::regprocedure from pg_proc p
    join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public'
      and p.proname in ('make_move','submit_declaration','_write_game')
  loop
    execute format('revoke all on function %s from public, anon, authenticated', f);
    if f::text not like 'public._write_game%' then
      execute format('grant execute on function %s to authenticated', f);
    end if;
  end loop;
end $$;
