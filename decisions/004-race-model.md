# 004 How a race is counted and shown

Status: accepted
Date: 2026-12-11

## Context
Bots that solve a maze do two different things: they look at cells to find a
way, and then there is the way itself. A breadth-first search cannot "walk":
it looks at cells far apart from each other, in waves.

## Choice
- A bot's run is its **looks** (cells, in the order it looked at them) and
  then its **route**. Its score is looks + route steps, called moves.
- On the desk a bot stays on the entry while it looks; its dots spread over
  the sheet in its colour. Then its ball walks the route.
- Placing a bot starts the race again for every bot on the desk, so they
  always start together. The desk holds four bots.
- The clock counts whole steps scaled by a million, never fractions of a
  second (the book's FLOW-5), so a race replays the same on any machine.

## Why
- The dots are the honest picture: they show how much of the maze each bot
  had to see, which is the real difference between the methods.
- A common start is what makes two bots comparable.

## Cost
- A bot that really walks while it searches (a wall follower, Trémaux) will
  need a third kind of mark: its looks are its walk. To settle with the first
  such card.
