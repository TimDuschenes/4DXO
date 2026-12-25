# Phases & sub-phases

## Project phases
1. **Phase 1** – local two-player, in-browser, static hosting.
2. **Phase 2** – two remote players, join code, names, cheap secure hosting, possibly expandable grid.
3. **Phase 3** – lobby / matchmaking, play vs computer.

## Phase 1 sub-phases
Each sub-phase is done only when its acceptance test passes.
- **1a–1c:** automated Vitest unit tests (no browser). Claude runs these.
- **1d–1i:** manual checklists, run by the user in the browser via the live link. Claude does not screenshot, automate a browser or start servers; it ends each UI sub-phase by listing the checks to do.

| # | Sub-phase | Acceptance test |
|---|-----------|-----------------|
| 1a ✅ | **Geometry & layers** – coordinates (A–K/1–11), layer start positions, cube↔grid mapping, 76 lines | Unit tests: exactly 76 lines; each has 4 distinct cube cells; initial layer origins correct; mapping round-trips after moving a layer |
| 1b ✅ | **Win detection** – complete-line check, "includes this move", "newly formed after layer move" | Unit tests: hand-built boards for a row, pillar, face diagonal, space diagonal each win; line not including the move is rejected; pre-existing line not counted after a move; overlap case: a line counts even when two of its cells read the same grid cell |
| 1c ✅ | **Game state machine** – turn sequence (alternating marks; a layer choose/move after every 7th mark), blocked directions, strikes, declaration claims, draw, restart | Unit tests: scripted 28-mark game follows rules.md §5; chooser/mover alternate; edge-blocked moves rejected; 3rd strike forfeits; claims replaced by the player's own next play; expired win is not a strike; strike locks the button; full board = draw |
| 1d ✅ | **Static UI shell** – app scaffold, tokens, dark/light, grid + labels + layer outlines rendered from state | Manual: page loads; 121 cells with A–K / 1–11 labels; 4 coloured layers at the correct cells (L1 top-left, L2 top-right, L3 bottom-left, L4 bottom-right); theme toggle works and persists on reload; dark is default; no horizontal scroll at desktop width or a ~390 px window |
| 1e ✅ | **Placement & turn strip** – click to place, ghost hover, turn strip with history and upcoming steps | Manual: 7 alternating clicks place X/O correctly; ghost mark shows on hover; occupied cell rejects; strip shows refs and highlights the current player; grid and buttons never shift position |
| 1f ✅ | **Layer choose/move UI** – prompt, layer hover, direction arrows, mobile confirm | Manual: after mark 7 the right player is prompted; clicking a layer then an arrow moves it; edge layers show only legal arrows; narrow/mobile window asks for confirmation; grid does not shift; chooser and mover swap on the next layer move |
| 1g ✅ | **Declaration & end states** – declare any time, claims, expired wins, strikes, keys, WIN/LOSS/FORFEIT panels | Manual: declare at any time; a valid win ends the game with the line reversed, other marks dimmed and WIN/LOSS on the panels; an old line gets a soft highlight and a note, no strike, and clears on the next play; a wrong declare adds one strike and shows "Not a win. N declarations remaining." in that player's panel (nothing shifts) and the button goes inactive until that player's next play; no double strikes from multi-clicking; `1`–`4` and arrows work for either player; placing a mark does not remove the opponent's mark; toggling light/dark mid-game never hides a mark |
| 1h ✅ | **Modals & cube view** – isometric cube (3 uses/player, own turn only), rules (from `content/rules.md`), restart confirm | Manual: each player's cube button works only on their own turn, opens 3× then disables and shows "N left"; cube closes by X, Esc and outside click; layer tags sit on each diamond's top corner and marks match the grid (check after a layer move and with overlapping layers); rules modal shows `content/rules.md` text; restart resets board and cube uses only after confirming; while any modal is open, clicks and keys (1–4, arrows) do nothing to the game |
| 1i ✅ | **Mobile layout & polish** – phone-on-table layout exploration, GitHub Pages deploy (steps 1–2 of [deploy.md](deploy.md): personal repo, default `github.io` URL) | Manual: two people playtest on a real phone; Pages URL loads and a full game completes |

1a–1c need no browser and can be built and tested first, which keeps the rules honest before any UI exists.



## Phase 2 plan (MVP: online play)
Backend: Supabase free tier (anonymous auth, Postgres, realtime). Decisions in [decisions.md](decisions.md) (2026-12-08); original thoughts in [archive/phase2-initial-thoughts.md](archive/phase2-initial-thoughts.md). Start after 1i's `github.io` deploy; the phone-layout pass can follow, since Phase 2 reshapes the screens.

**MVP scope:** names, create/join by code, live online play, forfeit/cancel, Home with active games and one-time finished notices, About, theme everywhere. **Deferred:** W-L record, "opponent away" marker, 7-game cap, notifications, 30-day cleanup.

Each step is done when its acceptance test passes. 2b is Vitest (Claude runs it); the rest are manual checks by the user, with no screenshots or browser automation.

| # | Step | Acceptance test |
|---|------|-----------------|
| 2a ✅ | **Domain and routes** – 4DXO.com on the existing Pages deploy ([deploy.md](deploy.md) steps 3–4: DNS, `CNAME`, Vite `base` `/`, HTTPS, `404.html` fallback so `/[code]` paths load), simple router: Home, Game, About, local game, 404 | Manual: `https://4DXO.com` loads with HTTPS; each route loads on a fresh visit and on refresh; unknown URL shows 404 with a back-to-Home button; local game still plays as before |
| 2b ✅ | **Engine and game codes** – `cubeUses` moved into `GameState`; state and action log serialise to JSON and round-trip; game-code helper in the web app wraps a word-ID library (e.g. `human-id`, check word list and licence first) with retry on unique-key collision | Unit tests: a state round-trips through JSON and keeps playing; existing tests pass; a code is four hyphenated words; a simulated collision triggers a retry with a new code |
| 2c ✅ | **Supabase setup** – project, anonymous auth, tables (`players`, `games`), row-level security, finished-game seen flags | Manual (dashboard SQL editor): a player can read and write only their own games; only the player to move can write; a write with a stale step number fails; only the creator can cancel; non-players cannot read a full game's moves |
| 2d ✅ | **Screen name** – prerequisites: `@supabase/supabase-js` installed, client module in `apps/web` (reads `VITE_SUPABASE_URL` / `VITE_SUPABASE_ANON_KEY`, fails loudly if missing, persistent anonymous sign-in), `.env*.local` in `.gitignore`, keys in `apps/web/.env.local` (user pastes them); then prompt on first visit (blocking), edit from Home, stored on the player record | Manual: new browser asks for a name before anything else; name persists on reload; rename shows on an existing game |
| 2e ✅ | **Create and join** – New game modal (local or online, regular or hard), code + copy button, Awaiting player 2 screen with cancel, join via link, full / cancelled / 404 screens | Manual: create in one browser, join in another; creator sees the join live; cancel removes the game and a late joiner sees "cancelled"; a third browser sees "game is full"; a nameless joiner must enter a name first |
| 2f ✅ | **Online game screen** – play through the engine with step-checked writes, live opponent moves, own controls only, clear X/O + "your turn" + required action, forfeit with confirm, logo with back arrow to Home | Manual: two browsers play a full game with no refresh; a move out of turn is blocked; both players always see whether they are X or O and what to do; forfeit ends the game for both; closing and reopening the link resumes the game |
| 2g | **Home** – active games list (opponent, X/O, your-turn highlight, newest first), empty state, finished-game notice shown until opened once, About page (how to play, about, licence), theme across all pages | Manual: list order follows the latest move by either player; your-turn rows stand out; a finished game appears for each player until opened, then drops off; a new player sees the no-games message; theme toggle persists across Home, game and About |
| 2h | **Design pass** – resolve all remaining layout issues once the Phase 2 screens exist: mobile layout on small screens (cube and declare buttons reachable without scrolling, header collapse with room for the opponent's name), clearer turn and layer-selection hints, timeline replacement (see [bugs.md](bugs.md)), Lighthouse a11y | Manual: no scrolling needed to reach any game control on a small phone; both players can tell whose turn it is and what to do at a glance; Lighthouse a11y ≥ 90 (run by user) |
| 2i | **Two-person playtest** – real devices, full game start to finish | Manual: two people play an async game across a day on separate devices; no stuck states |

**Risks to watch**
- Free Supabase projects pause after about a week without activity. Fine for regular play, but the first visit after a break may be slow.
- A lost browser identity means lost games (accepted).
- Realtime reconnects after a phone sleeps: 2f should refetch on tab focus.

**To do in 2g/2h (content and polish):**
- **About page (2g):** `content/about.md` is the text from 2a. Review and finalise it. `robots.txt` and the `noindex` meta tag block search engines; reconsider if the game should ever be discoverable.
- **Privacy section (2g):** what's stored once Supabase exists (screen name, anonymous ID, game moves), no analytics or ads, and how to ask for data to be deleted (hello@4DXO.com). Needs the user's wording.
- **404 page design (2g or 2h):** the 404 is a plain placeholder from 2a. Design it properly.
- **Create the hello@4DXO.com mailbox or forwarding address** before the About page goes public with it (by 2g).
- **Sort out alignments and layout on Home page** especially those when a new user is entering a name