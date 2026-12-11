# CONTRACT: core/judge/

## Job
Measure a maze against the rules of the A-Maze-ing subject and say, in
words, whether it fits each of the subject's two modes.

Kind: core

## Owns
`core/judge/*.ts`, `tests/core/judge/`.

## Publishes
- `judge_maze(maze) -> t_judging`: the facts (cells cut off, dead ends,
  loops, open areas, the 42, border, walls that agree, entry and exit,
  corners and centre)
- `judge_perfect(judging) -> t_verdict`: as an answer to `PERFECT=True`
- `judge_board(judging) -> t_verdict`: as an answer to `PERFECT=False`
- `t_verdict { fits, why }`: `why` is the good of it, or every fault
- `JUDGE_DEAD_ENDS_MAX`, `JUDGE_LOOPS_MIN`

## Uses
- `shared/`: `t_maze`
- `core/maze/`: reading walls, `maze_dead_ends`, `maze_open_areas`,
  `maze_engraving_cells`, `maze_engraving_fits`

## Behaviours (one test each)
- **B1** When a perfect maze with the 42 is judged, then it fits PERFECT=True
  and fails PERFECT=False for having no loop and too many dead ends.
- **B2** When a maze of 9 x 7 or more has no 42, then both verdicts name it;
  a smaller maze is not asked for one.
- **B3** When a maze has loops and at most two dead ends, then it fits
  PERFECT=False, and with no dead end the verdict names the bonus; it fails
  PERFECT=True for its loops.
- **B4** When a cell is cut off, an area of 3 x 3 is open, the border has a
  gap, two neighbours disagree about a wall, or entry and exit are the same
  cell, then both verdicts name that fault.
- **B6** When the 42 closes a cell in on three sides, then that dead end is
  counted apart and fails nothing (the subject: "no dead-ends besides the
  42 pattern").
- **B5** When loops are counted, then a perfect maze has none and each wall
  opened after that adds one.

## Rules here
- The judge only reads the maze.
- The numbers come from the subject: at least two loops, "a couple" of dead
  ends let through (taken as two), no open area of 3 x 3.

## Done when
`node --test "tests/core/judge/**/*.test.ts"` and `npm run check` pass.
