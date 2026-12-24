# Guide

## What it does
- A dark screen shows a maze in 3D on a grid floor. Drag it to turn it,
  scroll to zoom, or look straight down from the top.
- Up to four maps in the same picture, each with its own chips and bots.
  A map card dropped on a map replaces it; dropped beside the maps it is
  drawn as one more. A bot dropped beside them, or on "Every map", goes to
  every one. One clock runs them all, so the races start together.
- Each map's name, verdict and race are written on the screen beside it.
- The wheel, or two fingers, zoom in on the map that is pointed at. Cards
  can be dragged and the picture turned by finger as well. "Hide the
  words" gives the maps the whole picture.
- A card that is on the screen is greyed out on the rack.
- A rack of cards under the screen, in one row or unfolded to show all of
  them. Click a card or drag it onto the screen; press a loaded card again
  and it comes out.
  - **Maps** (11) draw a maze, each its own way: recursive backtracker,
    Prim, Kruskal, hunt-and-kill, growing tree, Wilson, Aldous-Broder,
    Eller, sidewinder, binary tree, recursive division.
  - **Bots** (12) solve it and leave a trail: breadth-first, bidirectional,
    distance map, Dijkstra, A*, greedy best-first, depth-first, Tremaux,
    left hand, right hand, dead-end filling, random mouse.
  - **Chips** (3) change the map: the 42, the braid (no dead ends), random
    holes.
- Every card carries a mark (fits the subject, in part, or fails) and a "?"
  that shows it in full beside the screen without loading it.
- The card beside the screen lists how its method works, step by step.
  The step being done is lit; the step keys walk through it one at a time.
- A dragged card is carried in the hand; cards fly into the screen and
  back to the rack.
- Up to four bots race from a common start, each in the colour of its place
  and known by its own sign. The readout ranks them by moves.
- The screen says how its maze stands against both modes of the subject,
  `PERFECT=True` and `PERFECT=False`, and why.
- Keys under the screen run the show: play, pause, one step either way, a
  slider over the whole of it, and the speed.
- The entry and the exit can be dragged to another cell.
- **Output file** shows the file the subject asks for, for the maze on the
  screen; any digit can be read out as walls.
- **Your maze** takes the output file of your own program, shows it, judges
  it and checks its path line.
- **Your code** reads your Python files in the browser and names the method
  each part looks like, with the evidence in words. No code is shown and
  nothing is sent anywhere.
- A first visit is welcomed once; the hints can be switched off there.
- Settings: five screen palettes, four casing colours, scan lines and
  hints on or off.

## Where it is
- `shared/`: the types and limits every folder reads
- `lib/`: generic code (the seeded random generator)
- `catalog/`: every card of the rack, with its words
- `core/maze/`: the grid, its walls, the place of the 42
- `core/carve/`: one file per way to draw a maze
- `core/solve/`: one file per bot that solves one
- `core/finish/`: the chips that change a drawn maze (braid, holes)
- `core/judge/`: a maze held against both modes of the subject
- `core/output/`: the output file, written and read
- `core/detect/`: names the approach of a visitor's Python files
- `core/trace/`: what kind of step is being done at a moment
- `ui/desk/`: one map on the screen, with its chips and its bots
- `ui/stage/`: the maps on the screen (up to four), and their one clock
- `ui/screen/`: the one screen: the picture, and what is written on it
- `ui/scene/`: the picture, drawn in 3D (WebGL 2)
- `ui/drawer/`, `ui/board/`, `ui/tutorial/`: the rack of cards, the scoreboard,
  the hints
- `ui/reader/`: one card in full, beside the screen
- `ui/transport/`: the keys that run the show
- `ui/stamp/`: the verdict written on the screen
- `ui/hexview/`: the output file over the screen
- `ui/report/`: what was found in a visitor's code
- `ui/settings/`: the look the visitor chose, and the box to choose it in
- `ui/main.ts`: the wiring file
- `tools/`: build the page into `dist/`, serve it, show it in a window
- `amazerithm`: the launcher, one command from a fresh copy to the page
- `decisions/`: why things are the way they are

Every folder of code has a `CONTRACT.md`: what it does, what it may use, and the
behaviours its tests name.

## Tests
`npm run check` runs the types, the build and every test. One folder alone:
`node --test "tests/core/solve/**/*.test.ts"`.

The browser tests need `chromium`; without it they are skipped. They draw in
software by default. To run them on this machine's graphics card:
`AMAZE_ANGLE=gl-egl npm test` (or `vulkan`). `AMAZE_SHOTS=<dir>` saves a
picture per test.

## Add a map or a bot
1. One file in `core/carve/` or `core/solve/`, listed in that folder's
   `index.ts`.
2. Its card, with its words, in `catalog/catalog_cards.ts`, and its steps in
   `catalog/catalog_steps.ts`.
3. `npm run check`.
