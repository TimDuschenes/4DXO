-- 4DXO database checks (Phase 2c). Run AFTER 001_setup.sql and 003_moves.sql.
-- Paste all into the SQL Editor and Run. It will report an "error" -- that is
-- intentional: the report is the error message, and raising an error also
-- rolls back every test row, so nothing is left behind and you can re-run freely.
--
-- Expected result: every line starts with PASS and the last line says 0 FAIL.
-- If anything says FAIL, paste back just those lines.
--
-- How it works: it creates three fake people (A, B, C), then "becomes" each in
-- turn (set role authenticated + a fake sign-in token) and tries things.

do $$
declare
  a uuid := 'a0000000-0000-0000-0000-00000000000a';
  b uuid := 'b0000000-0000-0000-0000-00000000000b';
  c uuid := 'c0000000-0000-0000-0000-00000000000c';
  g1 uuid; g2 uuid; n integer; s text; fails integer; ok boolean;
  out text := '';
begin
  -- setup (as the database owner)
  insert into auth.users (id, aud, role, is_anonymous)
  values (a, 'authenticated', 'authenticated', true),
         (b, 'authenticated', 'authenticated', true),
         (c, 'authenticated', 'authenticated', true);

  -- ===== A and B create their player rows =====
  perform set_config('request.jwt.claims', format('{"sub":"%s","role":"authenticated"}', a), true);
  set local role authenticated;
  insert into public.players (id, name) values (a, 'Alice');
  out := out || E'PASS  A creates own player row\n';

  reset role;
  perform set_config('request.jwt.claims', format('{"sub":"%s","role":"authenticated"}', b), true);
  set local role authenticated;
  insert into public.players (id, name) values (b, 'Bob');

  -- B cannot create a player row for A's ID
  begin
    insert into public.players (id, name) values ('d0000000-0000-0000-0000-00000000000d', 'Fake');
    out := out || E'FAIL  B creates a player row with someone else''s ID (no error)\n';
  exception when others then
    out := out || case when sqlerrm ilike '%row-level security%' then 'PASS ' else 'FAIL ' end
                  || E' B cannot create a player row for another ID [' || sqlerrm || E']\n';
  end;

  -- ===== A creates a game =====
  reset role;
  perform set_config('request.jwt.claims', format('{"sub":"%s","role":"authenticated"}', a), true);
  set local role authenticated;
  g1 := public.create_game('zz-test-one', '{"n":0}'::jsonb);
  select count(*) into n from public.games;
  out := out || case when n = 1 then 'PASS ' else 'FAIL ' end || E' creator sees own game (rows: ' || n || E')\n';

  -- a duplicate code is refused (so the app can retry)
  begin
    perform public.create_game('zz-test-one', '{}'::jsonb);
    out := out || E'FAIL  duplicate code accepted\n';
  exception when unique_violation then
    out := out || E'PASS  duplicate code raises unique_violation (app retries)\n';
  end;

  -- A cannot write directly to the table (only via functions)
  begin
    update public.games set state = '{"hack":1}'::jsonb where id = g1;
    out := out || E'FAIL  direct UPDATE on games allowed\n';
  exception when others then
    out := out || case when sqlerrm ilike '%permission denied%' then 'PASS ' else 'FAIL ' end
                  || E' direct UPDATE on games blocked [' || sqlerrm || E']\n';
  end;
  begin
    insert into public.games (code, creator_id, state) values ('zz-hack', a, '{}'::jsonb);
    out := out || E'FAIL  direct INSERT on games allowed\n';
  exception when others then
    out := out || case when sqlerrm ilike '%permission denied%' then 'PASS ' else 'FAIL ' end
                  || E' direct INSERT on games blocked [' || sqlerrm || E']\n';
  end;
  begin
    delete from public.games where id = g1;
    out := out || E'FAIL  direct DELETE on games allowed\n';
  exception when others then
    out := out || case when sqlerrm ilike '%permission denied%' then 'PASS ' else 'FAIL ' end
                  || E' direct DELETE on games blocked [' || sqlerrm || E']\n';
  end;

  -- ===== C (a stranger, with no name yet) =====
  reset role;
  perform set_config('request.jwt.claims', format('{"sub":"%s","role":"authenticated"}', c), true);
  set local role authenticated;
  select count(*) into n from public.games;
  out := out || case when n = 0 then 'PASS ' else 'FAIL ' end || E' stranger cannot read a waiting game (rows: ' || n || E')\n';
  select status into s from public.lookup_game('zz-test-one');
  out := out || case when s = 'awaiting' then 'PASS ' else 'FAIL ' end || E' stranger can look up code status only [' || coalesce(s,'null') || E']\n';
  select count(*) into n from public.lookup_game('no-such-code-here');
  out := out || case when n = 0 then 'PASS ' else 'FAIL ' end || E' unknown code gives no rows (404)\n';
  begin
    perform public.join_game('zz-test-one');
    out := out || E'FAIL  nameless player joined\n';
  exception when others then
    out := out || case when sqlerrm like '%no_name%' then 'PASS ' else 'FAIL ' end || E' nameless joiner refused [' || sqlerrm || E']\n';
  end;

  -- ===== B joins =====
  reset role;
  perform set_config('request.jwt.claims', format('{"sub":"%s","role":"authenticated"}', b), true);
  set local role authenticated;
  perform public.join_game('zz-test-one');
  select count(*) into n from public.games;
  out := out || case when n = 1 then 'PASS ' else 'FAIL ' end || E' B joins and sees the game (rows: ' || n || E')\n';
  select count(*) into n from public.players where id = a;
  out := out || case when n = 1 then 'PASS ' else 'FAIL ' end || E' B can read A''s name (rows: ' || n || E')\n';

  -- B cannot rename A, but can rename self
  update public.players set name = 'hacked' where id = a;
  get diagnostics n = row_count;
  out := out || case when n = 0 then 'PASS ' else 'FAIL ' end || E' B cannot rename A (rows changed: ' || n || E')\n';
  update public.players set name = 'Bobby' where id = b;
  get diagnostics n = row_count;
  out := out || case when n = 1 then 'PASS ' else 'FAIL ' end || E' B can rename self (rows changed: ' || n || E')\n';

  -- ===== C again: game is now full =====
  reset role;
  perform set_config('request.jwt.claims', format('{"sub":"%s","role":"authenticated"}', c), true);
  set local role authenticated;
  insert into public.players (id, name) values (c, 'Cara');
  begin
    perform public.join_game('zz-test-one');
    out := out || E'FAIL  third player joined a full game\n';
  exception when others then
    out := out || case when sqlerrm like '%full%' then 'PASS ' else 'FAIL ' end || E' third player refused: full [' || sqlerrm || E']\n';
  end;
  select count(*) into n from public.games;
  out := out || case when n = 0 then 'PASS ' else 'FAIL ' end || E' non-player cannot read an active game (rows: ' || n || E')\n';
  select count(*) into n from public.players where id = a;
  out := out || case when n = 0 then 'PASS ' else 'FAIL ' end || E' non-player cannot read A''s name (rows: ' || n || E')\n';
  begin
    perform public.make_move(g1, 0, '{"hack":1}'::jsonb, c);
    out := out || E'FAIL  non-player moved\n';
  exception when others then
    out := out || case when sqlerrm like '%not_found%' then 'PASS ' else 'FAIL ' end || E' non-player cannot write [' || sqlerrm || E']\n';
  end;

  -- ===== turn order and step checks (A moves first) =====
  reset role;
  perform set_config('request.jwt.claims', format('{"sub":"%s","role":"authenticated"}', b), true);
  set local role authenticated;
  begin
    perform public.make_move(g1, 0, '{"by":"B"}'::jsonb, a);
    out := out || E'FAIL  B moved out of turn\n';
  exception when others then
    out := out || case when sqlerrm like '%not_your_turn%' then 'PASS ' else 'FAIL ' end || E' B cannot move on A''s turn [' || sqlerrm || E']\n';
  end;

  reset role;
  perform set_config('request.jwt.claims', format('{"sub":"%s","role":"authenticated"}', a), true);
  set local role authenticated;
  n := public.make_move(g1, 0, '{"n":1}'::jsonb, b);
  out := out || case when n = 1 then 'PASS ' else 'FAIL ' end || E' A moves (new step: ' || n || E')\n';
  begin
    perform public.make_move(g1, 1, '{"n":2}'::jsonb, a);
    out := out || E'FAIL  A moved twice in a row\n';
  exception when others then
    out := out || case when sqlerrm like '%not_your_turn%' then 'PASS ' else 'FAIL ' end || E' A cannot move again on B''s turn [' || sqlerrm || E']\n';
  end;

  reset role;
  perform set_config('request.jwt.claims', format('{"sub":"%s","role":"authenticated"}', b), true);
  set local role authenticated;
  begin
    perform public.make_move(g1, 0, '{"n":2}'::jsonb, a);   -- B's turn, but step 0 is old
    out := out || E'FAIL  stale step accepted\n';
  exception when others then
    out := out || case when sqlerrm like '%stale_step%' then 'PASS ' else 'FAIL ' end || E' stale step number refused [' || sqlerrm || E']\n';
  end;
  n := public.make_move(g1, 1, '{"n":2}'::jsonb, a, null, null, '{"ref":"E8"}'::jsonb);   -- needs 003_moves.sql
  out := out || case when n = 2 then 'PASS ' else 'FAIL ' end || E' B moves with the right step (new step: ' || n || E')\n';

  -- ===== declarations: not the mover (A's turn), still allowed =====
  n := public.submit_declaration(g1, 2, '{"n":2,"strike":1}'::jsonb);
  out := out || case when n = 3 then 'PASS ' else 'FAIL ' end || E' B can declare on A''s turn (new step: ' || n || E')\n';
  begin
    perform public.submit_declaration(g1, 2, '{}'::jsonb);
    out := out || E'FAIL  stale declaration accepted\n';
  exception when others then
    out := out || case when sqlerrm like '%stale_step%' then 'PASS ' else 'FAIL ' end || E' stale declaration refused [' || sqlerrm || E']\n';
  end;
  reset role;
  select to_move_id = a into strict ok from public.games where id = g1;  -- as owner, bypasses RLS
  out := out || case when ok then 'PASS ' else 'FAIL ' end || E' declaring did not change whose turn it is\n';
  -- (needs 003_moves.sql) only the move that carried an entry is logged; the entry-less move and declaration add nothing
  select jsonb_array_length(moves) = 1 and moves->0->>'ref' = 'E8' into strict ok from public.games where id = g1;
  out := out || case when ok then 'PASS ' else 'FAIL ' end || E' move log holds exactly the one logged move\n';

  -- ===== cancel =====
  perform set_config('request.jwt.claims', format('{"sub":"%s","role":"authenticated"}', b), true);
  set local role authenticated;
  begin
    perform public.cancel_game(g1);
    out := out || E'FAIL  non-creator cancelled\n';
  exception when others then
    out := out || case when sqlerrm like '%not_creator%' then 'PASS ' else 'FAIL ' end || E' only the creator can cancel [' || sqlerrm || E']\n';
  end;
  reset role;
  perform set_config('request.jwt.claims', format('{"sub":"%s","role":"authenticated"}', a), true);
  set local role authenticated;
  begin
    perform public.cancel_game(g1);
    out := out || E'FAIL  active game cancelled\n';
  exception when others then
    out := out || case when sqlerrm like '%not_cancellable%' then 'PASS ' else 'FAIL ' end || E' cannot cancel once joined [' || sqlerrm || E']\n';
  end;
  g2 := public.create_game('zz-test-two', '{}'::jsonb);
  perform public.cancel_game(g2);
  out := out || E'PASS  creator cancels a waiting game\n';
  reset role;
  perform set_config('request.jwt.claims', format('{"sub":"%s","role":"authenticated"}', c), true);
  set local role authenticated;
  begin
    perform public.join_game('zz-test-two');
    out := out || E'FAIL  joined a cancelled game\n';
  exception when others then
    out := out || case when sqlerrm like '%cancelled%' then 'PASS ' else 'FAIL ' end || E' late joiner told: cancelled [' || sqlerrm || E']\n';
  end;

  -- ===== forfeit and seen flags =====
  begin
    perform public.forfeit_game(g1);
    out := out || E'FAIL  non-player forfeited a game\n';
  exception when others then
    out := out || case when sqlerrm like '%not_found%' then 'PASS ' else 'FAIL ' end || E' non-player cannot forfeit [' || sqlerrm || E']\n';
  end;
  reset role;
  perform set_config('request.jwt.claims', format('{"sub":"%s","role":"authenticated"}', a), true);
  set local role authenticated;
  perform public.forfeit_game(g1);
  select (status = 'finished' and winner_id = b and not creator_seen and not opponent_seen) into strict ok
    from public.games where id = g1;
  out := out || case when ok then 'PASS ' else 'FAIL ' end || E' A forfeits: finished, B wins, both notices unseen\n';
  begin
    perform public.make_move(g1, 3, '{}'::jsonb, b);
    out := out || E'FAIL  moved in a finished game\n';
  exception when others then
    out := out || case when sqlerrm like '%not_active%' then 'PASS ' else 'FAIL ' end || E' no moves after the game ends [' || sqlerrm || E']\n';
  end;
  reset role;
  perform set_config('request.jwt.claims', format('{"sub":"%s","role":"authenticated"}', b), true);
  set local role authenticated;
  perform public.mark_seen(g1);
  select (opponent_seen and not creator_seen) into strict ok from public.games where id = g1;
  out := out || case when ok then 'PASS ' else 'FAIL ' end || E' mark_seen clears only the caller''s flag\n';

  -- ===== signed-out visitors =====
  reset role;
  set local role anon;
  begin
    perform count(*) from public.games;
    out := out || E'FAIL  signed-out visitor can read games\n';
  exception when others then
    out := out || case when sqlerrm ilike '%permission denied%' then 'PASS ' else 'FAIL ' end || E' signed-out visitor blocked [' || sqlerrm || E']\n';
  end;

  -- ===== report =====
  reset role;
  fails := (length(out) - length(replace(out, 'FAIL', ''))) / 4;
  raise exception E'\n\n%\n== % FAIL ==  (this "error" is just the report; everything was rolled back)\n', out, fails;
end $$;
