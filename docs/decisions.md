# Decision log

| Date | Decision | Notes |
|------|----------|-------|
| 2026-11-19 | Valid win after a mark = line of declarer's symbol that includes the mark just placed | Interview |
| 2026-11-19 | Valid win after a layer move = declarer's-symbol line not present before the move | Compared by grid-cell set |
| 2026-11-19 | Layer choose + move are an uninterrupted pair; step 8 typo corrected to "choose layer" | Interview |
| 2026-11-19 | Full grid = draw; blocked move arrows are hidden | Interview |
| 2026-11-19 | P1 = X, always starts, including after restart | Interview |
| 2026-11-19 | Cube view: 3 uses per player | Interview |
| 2026-11-19 | Stack: TypeScript + Vite + React, pure-TS engine package, npm workspaces | Engine reusable server-side in Phase 2 |
| 2026-11-19 | OQ-1 resolved: overlapping layers can create lines, even if two cells of a line read the same grid cell | Confirmed by user |
| 2026-11-19 | ~~Declare-victory keys A / L~~ — removed 2026-11-29, no longer required; declare by clicking the button | User |
| 2026-11-19 | Layer colour palette: starter set lives in design.md; tune in sub-phase 1d | |
| 2026-11-21 | Engine models declaration windows as concurrent snapshots (`windows[]`), not a single `awaitingDeclaration` phase | Opponent may play inside the placer's window; see rules.md §8 |
| 2026-11-21 | Full board is a draw, but the last mark's window stays declarable | Otherwise a win on the 121st mark would be lost |
| 2026-11-21 | No "cycle"/"round" concept: marks alternate, and after every 7th mark the non-placer chooses a layer and the placer moves it | Earlier two-cycle table was only an illustration; chooser/mover swap follows from alternation |
| 2026-11-24 | Engine `win` result carries `layers` | Originally the window snapshot; now the current layers (see 2026-11-28) |
| 2026-11-28 | Declaration timer removed: a player may declare any time; it wins only if it matches their claim (latest mark, or the latest layer move) | Supersedes the 5 s windows and the 2026-11-21 `windows[]` model |
| 2026-11-28 | A claim lasts until that player's own next play; plays are marks, layer choices and the mover's layer move | Choosing a layer cancels the chooser's claim. Opponent's plays never affect it |
| 2026-11-28 | After a layer move both players hold a move claim (new line vs before the move) | Keeps "either player may claim a move" |
| 2026-11-28 | Voiding removed entirely (rules, UI, engine); marks are never removed | Declare-any-time made it redundant |
| 2026-11-28 | Expired win = declarer has a complete line that isn't their claim: no strike, game continues, soft highlight + note until the next play | |
| 2026-11-28 | Strike or expired win locks that player's Declare button until their next play | Stops multi-click strikes. Declaring with no line at all (even before any play) is a strike |
| 2026-11-28 | Engine has no clock: `declare(player)` takes no timestamp; `win` result keeps `layers` (always the current layers) | Claims are judged on current layers: a player's layers can't change between their mark and their next play |
| 2026-11-28 | Win/loss/draw and wrong-challenge messages live in each player's panel; the top banner is removed | |
| 2026-11-29 | Strike counter removed; remaining declarations are part of the wrong-challenge message ("Not a win. N declarations remaining.") | Cleaner, sits next to the button. Declare button restyled to a gentle fill, no heavy outline |
| 2026-11-29 | Win-highlight cells sit behind the grid lines and layer outlines | |
| 2026-11-29 | Cube view button lives in each player's panel and works only on that player's own turn; uses are per player (3), charged on open, not refunded on close | Interview |
| 2026-11-29 | Cube view shows marks, layer colours and tags; no grid labels, and no winning-line highlight (unreachable once the game ends) | Interview |
| 2026-11-29 | Rules / Restart / theme toggle sit together in the header; modals close on X, Esc or outside click and block the game while open | Interview |
| 2026-11-29 | Cube view is an SVG isometric projection (2:1), not CSS 3D | Settles the choice left open in architecture.md |
| 2026-12-06 | Hard mode: top-bar toggle, any time, shared; adds turn ×2 and flip ×2 to the mover's options; a turn or flip counts as a layer move for claims | Interview. Spec in rules.md §5a. Player-facing rules text deliberately not updated |
| 2026-12-06 | Layer orientation is a 2×2 matrix on `LayerPos`; layer tags are drawn through it (number turns and mirrors with the layer) and sit on the corner where the layer's own top-left cell lands | Interview |
| 2026-12-06 | Hard mode is shared game state (`GameState.hard`), not a per-device setting, so it is not saved in localStorage (unlike the theme) | Needed for non-local two-player: both players must see the same mode |
| 2026-12-08 | Phase 2 backend: Supabase (Postgres, anonymous auth, realtime, row-level security), free tier | Interview. Low cost and functionality first; Postgres teaches more than Firebase |
| 2026-12-08 | Identity = Supabase anonymous auth (persistent browser ID); no email login. Losing access on device switch or cleared browser data is accepted | Interview |
| 2026-12-08 | One persistent screen name per player, stored on the player record (not per game); renamable; non-unique. Opponent stats and W-L are keyed by ID, so renames don't break them | Interview |
| 2026-12-08 | Trust the client for move legality; the UI already blocks illegal moves. Server-side guards limited to: only the two players may write, only the player to move may write, writes carry the expected step number (stale write fails), only the creator may cancel | Interview. Friends-and-family audience |
| 2026-12-08 | Engine stays shared and unchanged in role: the game stores `GameState` plus an action log; the client runs `reduce`. `cubeUses` moves from UI state into stored game state | Engine is pure TS (see architecture.md) |
| 2026-12-08 | Local play stays fully client-side: no account, no storage | Interview |
| 2026-12-08 | Opponent's moves appear live (Supabase realtime); no refresh needed | Interview |
| 2026-12-08 | No notification system in MVP; players text each other | Interview |
| 2026-12-08 | Finished games (won, lost, forfeit) stay on Home until each player has opened them once (board viewable, so the winning move can be seen), then drop off. A per-player seen flag tracks this | Interview |
| 2026-12-08 | Cancelled games (before player 2 joins) vanish immediately for the creator. Joiners see "this game has been cancelled" | Interview |
| 2026-12-08 | Cleanup of finished/abandoned games after 30 days is wanted but deferred past MVP | Interview. Data is tiny; low urgency |
| 2026-12-08 | MVP excludes: W-L record, "opponent away" marker, 7-game cap and "see more", notifications, cleanup job | Interview. Keep MVP small |
| 2026-12-08 | Game codes: four hyphenated words from an off-the-shelf word-ID library (candidate: `human-id`; verify word list and licence before adopting), not a hand-built list; stored in a unique-key column with retry on collision; URL is 4DXO.com/[code]. Lives in the web app, not the engine | Original brief wanted four distinct words. Library words come from different word types, so they are distinct and read well aloud. Random so codes can't be guessed |
| 2026-12-15 | Game codes use `human-id` (MIT; 200 adjectives, 300 nouns, 250 verbs, all a–z): two adjectives + noun + verb, ~3 billion codes, lists skimmed for offensive words (none) | 2b. Collisions handled by retrying on a unique-key error (`createWithUniqueCode`) |
| 2026-12-23 | Creating an online game takes you straight to its page, which shows the link and Copy button while awaiting player 2 (the New game modal doesn't show the link). Opening a link as a non-member shows a "Join this game?" screen with a button rather than joining automatically. Creator is player 1 (X) and moves first | 2e. Link previews or an accidental open can't consume the second seat; the creator's view of the link is the same screen they return to later |
| 2026-12-25 | Online play (2f): the whole engine state is saved on every write with the expected step; the database checks turn, status and step (`make_move`, `submit_declaration`). A full board is not an end: the game stays active so the last placer can still declare a win, and ends on a win declaration, strikes, forfeit or an **Agree a draw** button either player can press. Cube uses are saved in the state (any time, step-checked); plays are logged in a `moves` column (`003_moves.sql`) so the Timeline survives a reload. Moves show at once on the player's own screen and are corrected by a refetch if refused | 2f. Matches the engine (a draw stays declarable) and keeps a reload from resetting cube uses or history |

## Open questions
None.
