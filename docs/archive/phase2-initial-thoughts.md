# Phase 2 initial thoughts (archived 2026-12-08)

Original write-up, before the planning interview. Superseded by the Phase 2 plan in [../phases.md](../phases.md) and the 2026-12-08 entries in [../decisions.md](../decisions.md).

Note: Phase 1i has not been completed: the phone layout, including phone on table, has not been tested. The game is not deployed on GitHub. It has not been Lighthouse a11y tested. I'm keen to have a good plan for phase 2 before I sweat the mobile layout.

____

Phase 2: Online play

Current assumption for hosting (open to change):
* Static hosting plus a backend-as-a-service, using either Firebase or Supabase
* Game will be on Github, but served at 4DXO.com

Assumptions:
* Async play is possible at indefinite time gap
* Each player has a screen name that persists between games. It doesn't have to be unique and can be changed at any time.
* If you text a link to a player who doesn't have a name, they'll be asked to enter a name when they join the game, and cannot proceed to the game without one.

Home Screen:
* View active games (started games that have not been won or forfeited) and open any of them to view the board. These should be sorted by the most recent play of either opponent. The list should show up to 7 games, with further games hidden behind a 'see more' button. Each game should only show:
    * Opponent name
    * Are you playing X or O
    * Is it your turn or their turn? (Your turn should be a bright highlight, to prod you)
* If you're a new player with no games, it should show that you have no game history yet and encourage you to start a game.
* Button to start new game. This should be the single key call to action. Opens a modal with the following options:
    * Play local game or online
        * For online: select regular or hard mode
        * The modal then generates a URL: 4DXO.com/[gamecode] with a copy button next to it for easy copy-paste to a friend
            * Game codes should be four distinct words linked by dashes to promote ease of reading it aloud or typing it (this will need a simple system behind it)
* A reminder of your screen name, with the ability to edit it
* About page, that includes the How to play content, the 'about' content, and the license.
* Lower in hierarchy, maybe not on the homepage, and not essential for MVP:
    * View W-L record
        * Summary W-L total
        * Dates of games, opponent, and result, with most recent games at the top
* Note that Light/Dark mode should carry across the whole site. Defaults to dark.

On game screen
* For online games, you only see your controls, not the opponents as well (as in local games).
* It must be immediately clear whether you are playing X or O, if it's your turn, and what action you need to take (place an X, choose a layer, or move layer 4). It's less important whether you are player 1 or 2.
* Note that it needs a 'forfeit' button if you just want to give up
* Possible to add 'other player is away from game' marker if they don't have the link open?
* Exit back to Home Screen to see/start other games at any time by clicking the logo at top left (which should have a back arrow to the left of it.
* No 'spectating' games—if you join a game already has two players, you just get a 'game is full' screen with an option to start your own game
* If you open a game and the other person hasn't joined yet, it should say 'Awaiting player 2'. You should still be able to cancel the game from this screen (not a forfeit, just a deletion). If the other person tries to join a deleted game, it should say "this game has been cancelled. Create a new game"
* If a player visits a URL that doesn't have a game (e.g., by mistyping a URL), they just get a 404 and a back-to-homepage button


Open questions:

* Will players need to 'download' anything to play? I want it to just run in the browser. What does this mean for storing active games and W-L records? What does this mean for storing player's names, especially players joining games who are first-timers? I don't want to gate this behind an email login: the players will be my friends and parents, and I want to keep this simple. Rejoining the game from a different device will currently be impossible—maybe I just have to accept this?
* Might the changing screen names be confusing? Potentially makes it hard to see your W-L record against a particular player in future?
    * The alternate possibility is that players have to set a name for each game. This doesn't solve the W-L problem, but makes it more likely that players will clearly differentiate their names.


If storage isn't possible at all without email login, could do a really simple version, which might be the MVP:
* No revisiting games or WL record.
* The new game button still generates a link but it's up to you to hold onto that link/revisit it to play
* Set your name per game, in the link creation screen
