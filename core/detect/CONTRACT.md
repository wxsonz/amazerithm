# CONTRACT: core/detect/

## Job
Read a visitor's Python files and name the approach of each part of the
subject (drawing the maze, solving it, making loops, the 42, the output
file, the seed), with the evidence in words.

Kind: core

## Owns
`core/detect/*.ts`, `tests/core/detect/`.

## Publishes
- `detect_files(files) -> t_detecting { findings, refused }`: one finding per
  part, always in the same order; `refused` says in words why nothing could
  be read
- `t_finding { part, card_id, grade, evidence }`: `card_id` is the card of
  the catalog the code looks like ("" for none); `grade` is `both` (shape
  and name agree), `shape`, `name`, `there` or `none`
- `t_evidence { file, line, words }`

## Uses
Nothing outside the folder.

## Behaviours (one test each; the tests use small fragments written in the
test, never a whole solution)
- **B1** When a function takes walls down with a stack and a memory of
  visited cells, then drawing is named the recursive backtracker; with a
  random item off a list, Prim; with groups of joined cells, Kruskal; when
  it calls itself, builds walls and cuts in halves, recursive division.
- **B2** When a function searches with a queue, then solving is named
  breadth-first; with a heap, Dijkstra; with a heap and a straight-line
  guess, A*; with a stack and no wall taken down, depth-first; by turning
  left and right with no memory, a hand on the wall.
- **B3** When the functions are renamed `f1`, `f2`, then the findings are the
  same, with the grade `shape`.
- **B4** When only the name tells (a function named for Wilson), then the
  finding has the grade `name`; when shape and name agree, `both`.
- **B5** When a function that draws calls another to take the wall down,
  then it is still seen as drawing, and is not named as a solver.
- **B6** When a signal stands only in a comment or a string, then it is not
  seen.
- **B7** When the code writes hex digits, seeds its random numbers, or has a
  function named for the 42, then those parts are `there`; else `none`.
- **B8** When a pass takes walls down at dead ends, then making loops is
  named the braid.
- **B9** When the input is empty, has no function, or is garbage, then it is
  refused in words or gives findings of grade `none`; it never throws.
- **B10** When any finding has a grade other than `none`, then it has
  evidence, each with a file, a line and words that hold no code.

## Rules here
- Signals are shapes of code. A name is a second, weaker witness and is
  reported as such.
- Evidence says what the code does and where; it never quotes the code.
- Nothing is run; nothing leaves the function that was called.
- This is a guess from shapes, and says so through its grades. It was built
  without a set of real projects to measure it on.

## Done when
`node --test "tests/core/detect/**/*.test.ts"` and `npm run check` pass.
