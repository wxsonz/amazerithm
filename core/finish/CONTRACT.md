# CONTRACT: core/finish/

## Job
Change a drawn maze the way one chip does, and report every wall it opens.

Kind: core

## Owns
`core/finish/*.ts`, `tests/core/finish/`.

## Publishes
- `finish_apply(chip_id, carving, seed) -> t_carving | null`: a new carving,
  the old steps followed by the chip's; null when `chip_id` names no pass
- `finish_ids() -> string[]`: the chips that change a maze, in the order
  they are to be applied

## Uses
- `shared/`: `t_carving`, `t_carve_step`, `t_maze`
- `lib/`: `lib_rng_create`, `lib_rng_shuffle`
- `core/maze/`: reading walls, `maze_open`, `maze_shut`, `maze_dead_ends`,
  `maze_open_areas`

## Behaviours (one test each)
- **B1** When the braid is applied to a perfect maze, then no dead end is
  left except a cell with no closed wall to a free cell, and the maze has
  loops.
- **B2** When random holes are applied, then the maze has at least two loops
  more than before.
- **B3** When any pass is applied, then the maze has no open area of three
  cells by three, the 42 keeps its walls, and every free cell can still be
  reached.
- **B4** When a pass is applied, then the carving given to it is unchanged,
  and the same seed gives the same result.
- **B5** When the new steps are replayed on the old maze, then the result is
  the new maze.
- **B6** When `chip_id` is unknown, then the result is null.

## Rules here
- A pass writes only the copy it was given.
- Every random pick comes from one generator started from `seed`.

## Done when
`node --test "tests/core/finish/**/*.test.ts"` and `npm run check` pass.
