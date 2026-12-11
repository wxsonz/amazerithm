# 014 How a method works, step by step, lit as it runs

Status: accepted
Date: 2026-12-11

## Context
A visitor could watch a maze being drawn and a bot searching, and read two
sentences about the method. What was missing was the middle: what the
method sets up, what it repeats, and which of those it is doing now.

## Choice
- Every card lists its method as numbered lines in words (rule 1: no
  code): the setup, the steps of its loop, the end. They are a table in
  `catalog/catalog_steps.ts`.
- The card shown beside the screen lights the line being done on the
  picked screen. With the step keys a visitor walks the loop one step at
  a time and sees which line each step is.
- What is lit is read off the recorded steps by `core/trace`, never
  guessed from the method's name: a wall came down or went up, the pen
  only moved, it went next door or jumped, which side, the mending pass;
  for a bot: a look, next to the last or not, the turn a walker took, a
  new cell or an old one, walking the route, done or lost.
- A line names the one moment it belongs to; a line that is always true
  (a rule of the method that leaves no step behind) is never lit.
- A drawing now says where its mending pass begins, and a desk says which
  steps the map made and which each chip made.

## Why
- The lit line and the picture are the same data, so they cannot
  disagree.
- Reading the steps works without loading the card: the "?" shows them.

## Cost
- A step of the show is one turn of the loop. Where a method does two
  things in one turn (take a cell out, look at its neighbours), both are
  one line here.
- A method's rejections leave no step: Kruskal's "same group, the wall
  stays" is written but never lit.
- The card with its steps is tall. It scrolls inside its panel and keeps
  its keys in reach; the race panel above it keeps room for two bots.
- Only one card is followed at a time. To follow a bot, its card has to
  be the one shown.
