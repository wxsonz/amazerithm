# 009 Both modes of the subject, and a verdict on the screen

Status: accepted
Date: 2026-12-11

## Context
The subject has two modes. `PERFECT=True` wants a perfect maze.
`PERFECT=False`, the default, wants a board with loops: everything
connected, at least two independent routes, dead ends rare (none is the
bonus), the corners and the centre open, no open area of 3 x 3. Every map
method here draws a perfect maze, so half the subject was missing.

## Choice
- Two chips make the second mode from the first: the **braid** gives every
  dead end a second way out; **random holes** take down a handful of walls.
  Neither ever opens an area of 3 x 3. They are applied after the map, in
  one fixed order (holes, then braid).
- `core/judge` measures any maze against the subject and says, in words,
  whether it fits each mode and why not.
- The verdict is written on the screen, bottom left, once the map is drawn:
  one line for each mode.
- The entry and the exit can be moved: drag one, or click it and then click
  a cell.
- The output file of the maze on the screen can be shown over the screen;
  any digit can be read out as walls.

## Numbers taken from the subject
- At least two loops.
- "A couple" of dead ends tolerated: taken as two.
- The dead ends the 42 closes in on three sides are not counted (the
  subject: "no dead-ends besides the 42 pattern"). The 42 of the subject's
  example always leaves two.
- A maze of 9 x 7 or more without the 42 fails both modes.

## Why
- A verdict a visitor can see change when a chip goes in teaches the two
  modes faster than a paragraph.
- The verdict is on the screen, not in the side panel, because it is about
  what is on the screen, and the panel is full.

## Cost
- "A couple" as two is a reading of the subject, not a number it gives. The
  analysis script the subject mentions was not at hand to check against.
- The 42 is recognised by the shape of the subject's example, wherever it
  sits. Another way of writing 42 in closed cells is reported as "closed
  cells that don't spell the subject's 42", which may be too strict.
- The verdict can cover a corner of the maze in some views.
