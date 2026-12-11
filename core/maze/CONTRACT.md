# CONTRACT: core/maze/

## Job
Keep the grid of cells, the walls between them and the place of the 42.

Kind: core

## Owns
`core/maze/*.ts`, `tests/core/maze/`.

## Publishes
- `maze_closed(request) -> t_maze`: every wall closed, the 42 marked if asked
- `maze_step(maze, cell, side) -> cell | -1`: the neighbour on one side
- `maze_is_free(maze, cell)`: on the grid and not a cell of the 42
- `maze_is_open(maze, cell, side)`, `maze_exits(maze, cell)`,
  `maze_ways(maze, cell) -> cells`: read the walls
- `maze_open_grid(request) -> t_maze`: every wall between free cells open
- `maze_open(maze, cell, side)`, `maze_shut(maze, cell, side)`: take a wall
  down, or put it back up, on both sides
- `maze_dead_ends(maze) -> cells`, `maze_open_areas(maze) -> number`: the
  cells with one open side; the open areas of three cells by three
- `maze_wall_id(cell, side) -> number`: `cell * 4 + side`
- `maze_engraving_cells(width, height) -> cells`, `maze_engraving_fits`

## Uses
- `shared/`: `t_maze`, `t_maze_request`, the limits

## Behaviours (one test each)
- **B1** When a maze is made, then every cell has its four walls closed.
- **B2** When a wall is opened, then both cells that share it show it open.
- **B3** When a step would leave the grid, then the result is -1.
- **B4** When the grid is 25 x 20, then the 42 has 18 cells, the same ones as
  the subject's example file, and the centre cell is not one of them.
- **B5** When the grid is smaller than 9 x 7, then the 42 has no cells.
- **B6** When a wall is shut again, then both cells show it closed; an open
  grid has every wall between free cells open and the border closed.
- **B7** When a block of three cells by three has no wall inside, then it is
  counted as one open area; with one wall back, as none. A cell with one
  open side is a dead end.

## Rules here
- Only the code that is making a maze calls `maze_open` and `maze_shut`. A
  finished maze is never written again (FLOW-1).
- Sides are 0 north, 1 east, 2 south, 3 west; their bits are 1, 2, 4, 8.

## Done when
`node --test "tests/core/maze/**/*.test.ts"` and `npm run check` pass.
