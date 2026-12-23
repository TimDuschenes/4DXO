-- 4DXO database setup (Phase 2c).
-- Run once: Supabase dashboard > SQL Editor > New query > paste all > Run.
-- Never edit this file after it has run. Changes go in a new file (003_..., 004_...).
--
-- Plan: two tables. Nobody can write to them directly. All writes go through
-- small functions that check the rules (who you are, whose turn, which step).
-- Reads are limited by row-level security (RLS).

-- ============================================================
-- 1. TABLES
-- A table is a spreadsheet tab: columns have types, rows are records.
-- A "primary key" is a column whose value is unique per row.
-- A "references" column (foreign key) must match a row in another table.
-- ============================================================

-- One row per person. id is the hidden anonymous ID Supabase gives each browser
-- (it lives in auth.users, a table Supabase manages for us).
create table public.players (
  id         uuid primary key references auth.users (id) on delete cascade,
  name       text not null check (char_length(btrim(name)) between 1 and 30),
  created_at timestamptz not null default now()
);

-- One row per game.
create table public.games (
  id            uuid primary key default gen_random_uuid(),
  code          text not null unique,      -- the four-word code; unique, so a clash raises an error
  creator_id    uuid not null references public.players (id) on delete cascade,
  opponent_id   uuid references public.players (id) on delete cascade,  -- empty until someone joins
  status        text not null default 'awaiting'
                  check (status in ('awaiting', 'active', 'finished', 'cancelled')),
  state         jsonb not null,            -- the engine's GameState as JSON (includes hard mode, cubeUses, X/O)
  step          integer not null default 0,-- goes up by 1 on every write; used to reject stale writes
  to_move_id    uuid references public.players (id),  -- whose turn; empty before joining and after the end
  winner_id     uuid references public.players (id),
  end_reason    text check (end_reason in ('win', 'draw', 'forfeit', 'strikes')),
  creator_seen  boolean not null default true,   -- finished-game notice flags (false = still to open)
  opponent_seen boolean not null default true,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  check (opponent_id is distinct from creator_id)
);

-- Indexes make "find my games" fast. Not needed for correctness.
create index games_creator_idx  on public.games (creator_id);
create index games_opponent_idx on public.games (opponent_id);

-- ============================================================
-- 2. PERMISSIONS
-- Two layers: GRANTs say which operations a role may attempt at all;
-- RLS policies then say which rows. Supabase grants everything by default,
-- so we take it all away first and add back only what we need.
-- auth.uid() = the ID of whoever is making the request.
-- ============================================================
revoke all on public.players from anon, authenticated;
revoke all on public.games   from anon, authenticated;

alter table public.players enable row level security;
alter table public.games   enable row level security;

-- players: you may create and rename yourself, and read yourself plus anyone
-- you share a game with (so you can show the opponent's name). No deleting.
grant select, insert on public.players to authenticated;
grant update (name)  on public.players to authenticated;

create policy players_select on public.players for select to authenticated
  using (
    id = (select auth.uid())
    or exists (
      select 1 from public.games g
      where (g.creator_id = players.id and g.opponent_id = (select auth.uid()))
         or (g.opponent_id = players.id and g.creator_id = (select auth.uid()))
    )
  );
create policy players_insert on public.players for insert to authenticated
  with check (id = (select auth.uid()));
create policy players_update on public.players for update to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

-- games: read-only for the two players. There is no insert/update/delete
-- grant, so direct writes fail; only the functions below can write.
grant select on public.games to authenticated;

create policy games_select on public.games for select to authenticated
  using (creator_id = (select auth.uid()) or opponent_id = (select auth.uid()));

-- ============================================================
-- 3. FUNCTIONS (the only way to change a game)
-- "security definer" = runs with the database owner's powers, so it can write
-- even though you cannot. That is safe because each function checks the caller
-- itself. "set search_path = ''" is a safety habit: always write public.games.
-- Errors are plain words (e.g. 'stale_step') that the web app can recognise.
-- ============================================================

-- Create a game. The web app supplies the code; a clash raises error 23505
-- (unique violation) and the app retries with a new code.
create function public.create_game(p_code text, p_state jsonb)
returns uuid
language plpgsql security definer set search_path = '' as $$
declare gid uuid;
begin
  if auth.uid() is null then raise exception 'not_signed_in'; end if;
  insert into public.games (code, creator_id, state)
  values (p_code, auth.uid(), p_state)
  returning id into gid;     -- fails if you have no player row yet (name first)
  return gid;
end $$;

-- Look up a code without being able to read the game. Gives only what the
-- join screens need: awaiting / active (= full) / cancelled / finished.
-- No rows = unknown code (show the 404).
create function public.lookup_game(p_code text)
returns table (status text, creator_name text, is_member boolean)
language sql stable security definer set search_path = '' as $$
  select g.status, p.name,
         coalesce(auth.uid() in (g.creator_id, g.opponent_id), false)
  from public.games g
  join public.players p on p.id = g.creator_id
  where g.code = p_code;
$$;

-- Join by code. The creator goes first. Returns the game id.
create function public.join_game(p_code text)
returns uuid
language plpgsql security definer set search_path = '' as $$
declare g public.games; me uuid := auth.uid();
begin
  select * into g from public.games where code = p_code for update;  -- "for update" locks the row
  if not found then raise exception 'not_found'; end if;
  if me is null then raise exception 'not_signed_in'; end if;
  if me = g.creator_id or me = g.opponent_id then return g.id; end if;  -- already in: just open it
  if g.status = 'cancelled' then raise exception 'cancelled'; end if;
  if g.status <> 'awaiting' then raise exception 'full'; end if;
  if not exists (select 1 from public.players where id = me) then raise exception 'no_name'; end if;
  update public.games
     set opponent_id = me, status = 'active', to_move_id = creator_id, updated_at = now()
   where id = g.id;
  return g.id;
end $$;

-- Cancel before anyone has joined. Creator only. The row stays (status
-- 'cancelled') so a late joiner can be told.
create function public.cancel_game(p_game uuid)
returns void
language plpgsql security definer set search_path = '' as $$
declare g public.games; me uuid := auth.uid();
begin
  select * into g from public.games where id = p_game for update;
  if not found or (me is distinct from g.creator_id and me is distinct from g.opponent_id) then
    raise exception 'not_found';
  end if;
  if me <> g.creator_id then raise exception 'not_creator'; end if;
  if g.status <> 'awaiting' then raise exception 'not_cancellable'; end if;
  update public.games set status = 'cancelled', updated_at = now() where id = g.id;
end $$;

-- Shared checker used by make_move and submit_declaration. Not callable from the app.
create function public._write_game(
  p_game uuid, p_expected_step integer, p_state jsonb,
  p_next_mover uuid, p_end_reason text, p_winner uuid, p_is_declaration boolean)
returns integer
language plpgsql security definer set search_path = '' as $$
declare g public.games; me uuid := auth.uid(); nxt uuid;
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

  if p_end_reason is not null then        -- the game ends with this write
    if p_winner is not null
       and p_winner is distinct from g.creator_id and p_winner is distinct from g.opponent_id then
      raise exception 'bad_winner';
    end if;
    update public.games
       set state = p_state, step = step + 1, status = 'finished', to_move_id = null,
           winner_id = p_winner, end_reason = p_end_reason,
           creator_seen = false, opponent_seen = false, updated_at = now()
     where id = g.id;
  else
    nxt := case when p_is_declaration then g.to_move_id else p_next_mover end;
    if nxt is distinct from g.creator_id and nxt is distinct from g.opponent_id then
      raise exception 'bad_next_mover';
    end if;
    update public.games
       set state = p_state, step = step + 1, to_move_id = nxt, updated_at = now()
     where id = g.id;
  end if;
  return g.step + 1;
end $$;

-- A move: mover only, expected step must match. Says who moves next.
-- To end the game (win/draw/strikes) pass p_end_reason and p_winner.
create function public.make_move(
  p_game uuid, p_expected_step integer, p_state jsonb, p_next_mover uuid,
  p_end_reason text default null, p_winner uuid default null)
returns integer
language sql security definer set search_path = '' as $$
  select public._write_game(p_game, p_expected_step, p_state, p_next_mover, p_end_reason, p_winner, false);
$$;

-- A declaration (rules.md section 6: allowed any time, even on the opponent's
-- turn). Either player, step-checked, never changes whose turn it is.
create function public.submit_declaration(
  p_game uuid, p_expected_step integer, p_state jsonb,
  p_end_reason text default null, p_winner uuid default null)
returns integer
language sql security definer set search_path = '' as $$
  select public._write_game(p_game, p_expected_step, p_state, null, p_end_reason, p_winner, true);
$$;

-- Forfeit: either player, any time while active. The other player wins.
create function public.forfeit_game(p_game uuid)
returns void
language plpgsql security definer set search_path = '' as $$
declare g public.games; me uuid := auth.uid();
begin
  select * into g from public.games where id = p_game for update;
  if not found or (me is distinct from g.creator_id and me is distinct from g.opponent_id) then
    raise exception 'not_found';
  end if;
  if g.status <> 'active' then raise exception 'not_active'; end if;
  update public.games
     set status = 'finished', to_move_id = null, step = step + 1,
         winner_id = case when me = g.creator_id then g.opponent_id else g.creator_id end,
         end_reason = 'forfeit', creator_seen = false, opponent_seen = false, updated_at = now()
   where id = g.id;
end $$;

-- "I've opened this finished game": clears your notice flag.
create function public.mark_seen(p_game uuid)
returns void
language plpgsql security definer set search_path = '' as $$
declare g public.games; me uuid := auth.uid();
begin
  select * into g from public.games where id = p_game for update;
  if not found or (me is distinct from g.creator_id and me is distinct from g.opponent_id) then
    raise exception 'not_found';
  end if;
  if g.status <> 'finished' then raise exception 'not_finished'; end if;
  if me = g.creator_id then
    update public.games set creator_seen = true where id = g.id;
  else
    update public.games set opponent_seen = true where id = g.id;
  end if;
end $$;

-- Function permissions: by default anyone may call a new function. Lock them
-- to signed-in users, and lock the internal helper to nobody.
do $$
declare f regprocedure;
begin
  for f in
    select p.oid::regprocedure from pg_proc p
    join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public'
      and p.proname in ('create_game','lookup_game','join_game','cancel_game',
                        'make_move','submit_declaration','forfeit_game','mark_seen','_write_game')
  loop
    execute format('revoke all on function %s from public, anon, authenticated', f);
    if f::text not like 'public._write_game%' then
      execute format('grant execute on function %s to authenticated', f);
    end if;
  end loop;
end $$;

-- ============================================================
-- 4. REALTIME
-- Lets the app subscribe to game changes. Realtime obeys the read rules above,
-- so you only receive changes to your own games.
-- ============================================================
alter publication supabase_realtime add table public.games;
