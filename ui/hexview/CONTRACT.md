# CONTRACT: ui/hexview/

## Job
Show the output file of the maze on the screen and read any digit of it out
as walls.

Kind: ui

## Owns
`ui/hexview/*.ts`, `tests/ui/hexview/`.

## Publishes
- `hexview_html(lines, rows) -> string`: the rows digit by digit, then the
  entry, the exit and the path, each named, then one line of help
- `hexview_show(root, lines, rows)`: on the page, only when changed
- `hexview_decode(digit, at) -> string`: the line for one digit
- `hexview_listen(root)`: a digit pointed at or touched is read out

## Uses
- `core/output/`: `output_digit_words`

## Behaviours (one test each)
- **B1** When a file is shown, then every cell is one element that carries
  its digit and its place, row by row.
- **B2** When a file is shown, then the three lines after the rows are named
  Entry, Exit and Path.
- **B3** When a digit is read out, then the line names its place and its
  closed walls.

## Rules here
- The file shown is the file the subject asks for, character for character;
  the names beside the last three lines are not part of it.

## Done when
`node --test "tests/ui/hexview/**/*.test.ts"` and `npm run check` pass.
