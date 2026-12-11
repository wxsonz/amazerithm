# CONTRACT: shared/

## Job
Hold the types and limits that more than one folder reads.

Kind: core

## Owns
`shared/*.ts`.

## Publishes
- types: `t_maze`, `t_maze_request`, `t_carve_step`, `t_carving`,
  `t_solving`, `t_carve_fn`, `t_solve_fn`, `t_card`, `t_card_kind`,
  `t_card_mark`, `t_card_step`
- limits: `MAZE_WIDTH`, `MAZE_HEIGHT`, `ENGRAVING_MIN_WIDTH`,
  `ENGRAVING_MIN_HEIGHT`, `BOTS_MAX`, `FILE_SIDE_MAX`,
  `SIDE_NORTH` .. `SIDE_WEST`

## Uses
Nothing.

## Fields
| Field | Type | Unit | Writer | Readers | Meaning |
|---|---|---|---|---|---|
| `t_maze.walls` | Uint8Array | bits | core/carve, core/finish, core/output | all | closed walls of a cell: N 1, E 2, S 4, W 8 |
| `t_maze.blocked` | Uint8Array | 0 or 1 | core/maze, core/output | all | 1 = a closed cell of the 42 |
| `t_maze.entry`, `.exit` | number | cell index | ui/desk | all | `y * width + x` |
| `t_carve_step.wall` | number | wall id | core/carve, core/finish | ui/scene | `cell * 4 + side`, -1 = none; the wall changes: closed comes down, open goes up |
| `t_carving.starts_open` | boolean | | core/carve | ui/scene | true = the drawing starts with every inner wall open |
| `t_carving.mended_from` | number | step index | core/carve | core/trace | first step of the pass that joins cut-off cells; the number of steps = no such pass |
| `t_card.steps` | t_card_step[] | | catalog | ui/reader, core/trace | how the method works, line by line; `on` = the moment a line is lit at, "" = never |
| `t_solving.looks` | number[] | cell index | core/solve | ui/desk, ui/scene | cells in the order looked at |
| `t_solving.route` | number[] | cell index | core/solve | ui/desk, ui/scene | entry to exit; empty = no way |
| `t_solving.walks` | boolean | | core/solve | ui/desk, ui/scene, ui/board | true = the looks are the bot's own steps |
| `t_card.symbol` | string | SVG path | catalog | ui/drawer, ui/board | the sign of a bot or a chip on a 24 x 24 grid; "" = none |

## Rules here
- Types and constants only: no functions, no logic.
- Changing a type here is a change to the top (SHAPE-4): do it first.

## Done when
`npm run check` passes.
