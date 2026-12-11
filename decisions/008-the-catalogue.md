# 008 The catalogue: eleven maps, twelve bots, three chips

Status: accepted
Date: 2026-12-11

## Context
The page exists so a peer sees what ways there are. Two maps and two bots
did not show that.

## Choice
- **Maps**: recursive backtracker, Prim, Kruskal, hunt-and-kill, growing
  tree, Wilson, Aldous-Broder, Eller, sidewinder, binary tree, recursive
  division. Each is its own file and its own row; each passes the same
  tests (a perfect maze, with and without the 42, same seed same maze).
- **Bots**: breadth-first, bidirectional, distance map, Dijkstra, A*,
  greedy best-first, depth-first, Tremaux, left hand, right hand, dead-end
  filling, random mouse.
- **Chips** change a map: the 42, the braid, random holes (see 009).
- A drawing step no longer says "a wall came down" but "a wall changed":
  recursive division starts open and builds walls, so its carving says
  `starts_open` and the scene raises walls for it.
- A bot that walks to search (the two hands, Tremaux, the mouse) is marked
  `walks`. Its ball follows its own steps, and its race is that walk: it
  has arrived when the walk ends. The other bots look first and then walk
  the route they found. Both are counted in moves.
- Four methods can leave cells cut off when the 42 is in their way (Eller,
  sidewinder, binary tree, recursive division). They end with one shared
  pass that opens one wall for each such pocket, and their cards say so.
- The mark of a bot is tied to a test: "fits" exactly when its route is a
  shortest one on any maze.

## Why
- Truth first: the 42 really does break the methods that only look one way.
  Hiding the repair would teach something false.
- One race clock for searchers and walkers keeps the scoreboard one list.
  Counting a walker's steps as its moves is fair: it does both jobs at once.
- The random mouse gives up after 2500 steps so a race ends. Its card says
  so.

## Cost
- The scoreboard has two wordings ("looks", "walked ... steps").
- Kruskal has no pen; the pen is shown at the wall it last opened and jumps.
- Greedy and A* cannot be told apart on a perfect maze: every route there
  is the same one. The difference shows on a board with loops.
