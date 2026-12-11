# 010 A visitor's own maze and own code

Status: accepted
Date: 2026-12-11

## Context
The page was to name a visitor's own approach from their files, the way
the rush tool does for C. There are two things a visitor has: the output
file their program wrote, and the Python that wrote it.

## Choice
- **Your maze**: the output file is pasted or picked. It is read into a
  maze, shown on the screen, and judged like any other; a third verdict
  holds its path line against the shortest path. Bots can race on it.
  A file that cannot be read is refused with words that name the fault.
- **Your code**: Python files are picked. `core/detect` reads them and
  names, for each part of the subject, the method it looks like, with the
  evidence as file, line and words. A button loads the matching card.
- Both are read in the browser. Nothing is sent anywhere.
- Detection looks at shapes of code (a stack, a queue, a heap, a random
  item off a list, groups of joined cells, a wall taken down) and uses
  names as a second, weaker witness. Every finding says which of the two it
  rests on.

## Why
- The output file is exact: the judge needs no guessing. It is the stronger
  half and comes first in the top row.
- Evidence in words keeps rule 1: no code is shown, not even the
  visitor's own.
- A function that calls another to open a wall is followed two calls deep,
  so a generator is not taken for a solver.

## Cost
- Detection is a guess. It was built from the shapes of the methods, with
  small fragments as tests, and not measured on real projects. The page
  says so under every report.
- Wilson, the growing tree, greedy, bidirectional, flood fill, dead-end
  filling and Tremaux are known by name only.
- The test fragments are Python. They carry one shape each and none is a
  working solution.
