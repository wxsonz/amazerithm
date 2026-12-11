# CONTRACT: core/output/

## Job
Write a maze as the output file of the A-Maze-ing subject, and read such a
file back into a maze.

Kind: core

## Owns
`core/output/*.ts`, `tests/core/output/`.

## Publishes
- `output_lines(maze, route) -> string[]`, `output_text(maze, route)`: the
  rows in hex, an empty line, the entry, the exit, the path as N, E, S, W
- `output_digit_words(digit) -> string`: one hex digit read out as walls
- `output_read(text) -> t_output_reading { maze | null, path, refused }`
- `output_path_check(maze, path, shortest) -> t_path_check { fits, why }`

## Uses
- `shared/`: `t_maze`, `FILE_SIDE_MAX`
- `core/maze/`: `maze_step`, `maze_is_open`

## Behaviours (one test each)
- **B1** When a maze is written, then each cell is one hex digit with bit 0
  north, 1 east, 2 south, 3 west set for a closed wall, a row per line, and
  every line ends with a line feed.
- **B2** When a maze is written and read back, then the same maze comes out,
  the cells of the 42 included, and the path line too.
- **B3** When a file has a row of another length, a character that is no hex
  digit, no entry or exit, a place outside the maze, or is too big, then it
  is refused with words that name the fault.
- **B4** When a path is checked, then one that is shortest fits, and one
  that walks through a wall, stops short, holds another letter or is longer
  than the shortest is failed with words that say which.
- **B5** When a digit is read out, then the words name its closed walls.

## Rules here
- Reading never throws: every fault is a refusal in words.
- Files with `\r\n` line ends are read; lower-case hex digits are read.

## Done when
`node --test "tests/core/output/**/*.test.ts"` and `npm run check` pass.
