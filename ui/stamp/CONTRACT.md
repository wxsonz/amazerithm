# CONTRACT: ui/stamp/

## Job
Write on the screen how the maze on it stands against the subject.

Kind: ui

## Owns
`ui/stamp/*.ts`, `tests/ui/stamp/`.

## Publishes
- `stamp_rows(maze, path) -> t_stamp_row[]`: one row for `PERFECT=True`, one
  for `PERFECT=False`, and one for the path line when the maze came from a
  file (`path` not null)
- `stamp_html(rows) -> string`: `ui/screen` puts it beside the map

## Uses
- `shared/`: `t_maze`
- `core/judge/`: `judge_maze`, `judge_perfect`, `judge_board`
- `core/output/`: `output_path_check`
- `core/solve/`: `solve_shortest_steps`

## Behaviours (one test each)
- **B1** When a perfect maze with the 42 is on the screen, then the first row
  says it fits and the second says it fails and why.
- **B2** When the maze came from a file, then a third row judges its path
  line; a maze drawn here has two rows.
- **B3** When the rows are shown, then each carries its label, "Fits" or
  "Fails" and the reason, and says which of the two in an attribute a style
  can read.

## Rules here
- The words come from `core/judge` and `core/output`; this folder adds none
  but "Fits" and "Fails".

## Done when
`node --test "tests/ui/stamp/**/*.test.ts"` and `npm run check` pass.
