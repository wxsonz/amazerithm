# CONTRACT: core/trace/

## Job
Say what kind of step is being done at one moment of a drawing or of a
search, as tags, so the line of a card that describes it can be lit.

Kind: core

## Owns
`core/trace/*.ts`, `tests/core/trace/`.

## Publishes
- `trace_carve(carving, { from, to, time }) -> string[]`: the tags of a
  moment of a drawing, for the part of it between two steps
- `trace_solve(solving, maze, { looking, walked, over }) -> string[]`
- `trace_lit(steps, tags) -> boolean[]`: which lines are being done
- `TRACE_CARVE_TAGS`, `TRACE_SOLVE_TAGS`: every tag there is
- `TRACE_SETUP`, `TRACE_DONE`, `TRACE_LOST`, `TRACE_ROUTE`, `TRACE_MEND`

## Uses
- `core/maze/`: `maze_is_open`

## Behaviours (one test each)
- **B1** When a drawing is at its start, then the tag is `setup`; after its
  last step, `done`; before the part asked about has begun, none.
- **B2** When a step takes a wall down, then the tags hold `open` and the
  side of that wall; when the pen only moves, `move`; when a wall goes up,
  `build`.
- **B3** When the pen goes to a cell beside the last one, then `near`;
  anywhere else, `jump`.
- **B4** When a step belongs to the mending pass, then the tag is `mend`
  alone.
- **B5** When a bot is looking, then `look`, with `near` when the cell is
  joined to the one before and `jump` when it is not; walking its route,
  `route`; the race over, `done` or `lost`.
- **B6** When a bot that walks turns, then the tag names the turn as the
  walker sees it; a cell it steps to for the first time is `new`, else
  `again`.
- **B7** When lines are lit, then exactly those whose tag is among the
  moment's tags; a line with no tag never is.

## Rules here
- A tag is read off the recorded steps. Nothing is inferred from the name
  of a method.

## Done when
`node --test "tests/core/trace/**/*.test.ts"` and `npm run check` pass.
