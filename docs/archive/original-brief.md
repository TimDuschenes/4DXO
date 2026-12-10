# 4DXO

A minimalist web app for two players to play a four-dimensional game of noughts and crosses on a flat grid. Playable on desktop or mobile. 

Stack: tbd.

## Setup and rules 
The main game board is an 11x11 grid, into which players can place their Xs and Os. 
There are 4 layer outlines superimposed on the grid, each 4x4, labeled layer 1-4, each with a colour. 
Layers start in a 2x2 pattern, each positioned one cell in from nearest edges, leaving one cell dividing the layers from each other. Layers go 1-4 in the following order: top left, top right, bottom left, bottom right. 
Layers can move around the grid (see turn order below). Layers cannot rotate.
Layers ‘read’ what cells are contained within them, including Xs and Os. Note that if layers have overlapped, the same X or O can be read by multiple layers. When a layer moves, the Xs and Os it was reading DO NOT move with it: the layer moves relative to the grid into which the Xs and Os are placed.
The layers should be understood as slices of a cube. Layer 1 is the top. Layer 4 is the bottom. Layers cannot change order. When layers move on the grid, it is as if space is flowing through the cube, changing the position of the Xs and Os within it. 

The goal of the game is to get 4 Xs or Os in a line in any orientation within the cube. Winning lines can be within one layer or run through all the layers. This includes verticals and diagonals, and even includes diagonals between far opposite corners of the cube. 

On their turn, a player can place their mark anywhere in the grid, regardless of where the layers are. This includes playing outside of layers. Like in the classic 2D game, players cannot move Xs and Os or place into an occupied square. 

Every 7 turns, one player chooses a layer to move and the other player chooses the direction (up, down, left, or right) in which it moves. Note that this means the players alternate who is choosing and who is moving the layers. Layers cannot leave the grid (at least in Phase 1, see note below). 

The turn order is therefore:
1. Player 1 X (1st)
2. Player 2 O (1st)
3. Player 1 X (2nd)
4. Player 2 O (2nd)
5. Player 1 X (3rd)
6. Player 2 O (3rd)
7. Player 1 X (4th)
8. Player 2 chose layer
9. Player 1 move layer
10. Player 2 O (4th)
11. Player 1 X (5th)
12. Player 2 O (5th)
13. Player 1 X (6th)
14. Player 2 O (6th)
15. Player 1 X (7th)
16. Player 2 O (7th)
17. Player 1 choose layer
18. Player 2 move layer
19. (Continue, repeating from 1.)

After playing, a player may declare victory by clicking their victory button within 5 seconds (even if the other player plays within this time). The winning condition is then checked. If they do not declare victory within the time, the victory button becomes inactive and the game continues. Note that if victory is declared and the player has won, the opponent’s move doesn’t count even if they played it within the 5 seconds—you can’t block or steal a victory with a quick move! 
After a layer moves, either player may declare victory within the next 5 seconds. If both players declare victory correctly after a layer moves, first to declare wins. 
Incorrect declaration of victory earns a strike. After the 3rd strike, the declarer forfeits and the other player is the winner. 


## Phases of app construction
### Phase 1 (now)
Simple app, running entirely locally in the browser. Works on both web and mobile. Could be hosted on GitHub pages. All gameplay is fully functional for two local players (sitting side by side looking at the same screen). They see the same grid, and would be sharing a single mouse/ trackpad. Keyboard buttons should be assigned for victory declaration (except on mobile, where you just tap). Grid is finite—players cannot move the layers sideways indefinitely. 

### Phase 2 (near future)
Enable two players to sign in to the same game: basic hosting with a matching code. Players should be able to set a name when they join. Prioritize cheap hosting with absolutely no security vulnerabilities (needs exploration). Grid might be expandable as players move layers. 

### Phase 3 (far future, hypothetical)
Online matching with a lobby




## Elements on screen (phase 1):
- Grid: Players click grid squares to place X and Os. Cells have a hover state with a ghost X or O
- Turn counter: tracks past moves (showing what was placed, with a grid reference code), highlighting whose move it is currently, and shows the order of moves to come including layer nomination and movement. 
- ‘Declare victory’ buttons for each player, that become active and show a countdown timer after each turn, with a strike tracker. 
- On relevant turns, a clear prompt should appear for the player to select a layer by clicking on it. The layers should then have a hover state (thicker line, brighter, etc). The following player should then see arrows appear in all 4 directions, with a prompt and a hover state: they click one to select. On mobile, layer selection should have a confirmation to avoid misclicks. 
- Each player gets a button to open ‘cube view’. This opens a modal (which can overlay the grid) where the layers of the cube appear correctly stacked in 3D isometric view. They are spread out so that layers do not overlap. The purpose of this is to enable newer players to more easily visualize how the layers are stacking up. The labels should appear in the same place relative to the layer as they do in the grid view, to help with orientation. To close the modal, the player clicks X or clicks outside. The button may be clicked 3 times per game, and shows a counter of how many clicks are remaining. 
- A button to restart the game, with a confirmation modal.
- A button to open a ‘rules’ modal. 
- When the game ends, a victory message should appear that doesn’t block the grid, so that both players can see the winning move. 
- A button to toggle dark vs light mode (default dark)


## Design
The vibe of the game should be clean, elegant, and minimal. Think New York Times games. The screen should appear uncluttered.
Default to dark mode. Light mode should not be glaringly light, with a warm tonal background. 
Grid: Faint, thin lines with lower contrast to background. Very small text showing grid references (A-K, 1-11, like a bigger chessboard)
Layers: thicker outline, small labels/tags on outline edge, one distinct colour per layer with good contrast (but refined, not garish)
Winning moves should be clearly highlighted after a successful declaration. 
Turn counter: could be a horizontal strip? Make sure it’s compact— the grid will fill much of the screen on mobile. 
On mobile, it might be cool if the grid was in the middle of the screen, with victory buttons on either side—imagine the phone lying on a table between two players. This should be explored. 


## General notes
- It should always be obvious whose turn it is and what action they need to perform. 
- Messages and other elements that load in and are not overlays (prompts to move a layer, victory messages, strikes, etc) should not bump the grid or buttons around by loading new elements inline. The grid and all buttons should remain static and not jump around. 

### What to do
1. Review this document and interview me to clear up any ambiguities. 
2. Suggest a stack for phase 1 (bearing in mind what’s coming in phase 2)
3. Create a sensible repo architecture for managing this project, especially how to organize the content in this document into design documentation, rules and gameplay documentation, etc. Consider if any additional markdown files need to be created, like a file for easy editing of the rules dialog content. 
4. Suggest any sub-phases of Phase 1 construction that might be needed. If sub-phases are necessary, create a table describing the sub-phase and listing a test that will check the sub-phase has been successfully completed. 
