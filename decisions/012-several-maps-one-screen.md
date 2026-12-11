# 012 Several maps on one screen, one clock

Status: accepted
Date: 2026-12-11
Replaces: the "second screen" entry of 011

## Context
The screen showed one map. To see two methods side by side a visitor had
to load one after the other and remember the first. The owner asked for
several maps at once: a map dropped on a map replaces it, a map dropped
beside it is loaded as well, and there has to be a place that means "every
map".

A first build gave each map a screen of its own, up to four in a grid.
The owner said that was not what was meant: the maps belong in the same
picture, the name and the race of a map belong on the screen with it, and
a card that is on the screen should show greyed out on the rack.

## Choice
- **One screen, up to four maps.** `ui/scene` draws one floor with a board
  for each map on it; the camera steps back as maps are added. The boards
  stand in one column or two, whichever makes the whole shorter from
  corner to corner: two stand one behind the other, three or four make a
  square. Each map is a desk of its own (a map, its chips, up to four
  bots, its entry and exit, its verdict).
- `ui/stage` holds the desks and is the only one that sends them requests.
  `ui/screen` is the one screen: the picture, and what is written on it.
- **What is written is on the screen.** Down its left side each map has
  its name, how it stands against the subject, and its race. The maps keep
  clear of it: the lens is shifted, so they sit in the part that is free.
  With several maps each has a number, over its far corner in the picture
  and before its name. The panel beside the screen is the card alone.
- **Where a card goes.** Dropped on a map (or on what is written about
  it): that map. A map card dropped on the floor beside the maps: one more
  map (an empty place is used first; a fifth is refused in words). A bot
  or a chip dropped on the floor: every map. Dropped off the screen:
  nowhere, it glides home. Clicked: the picked map. A map is picked by
  clicking it, or by a card being dropped on it; the line round it is lit.
- **Said while it is carried.** A few words follow a carried card and say
  what letting go here would do ("Replace Prim", "Add as another map",
  "Load on every map"), and the maps it would go to are lit.
- **Every map at once.** The key "Every map" picks all of them, and is a
  place to drop a card on. The rule for a card stays the one rule: on
  every picked map means "in", so a click takes it out of all; else it
  goes in where it is missing. A bot or a chip skips places with no map.
- **By click as well.** "Add a map" makes an empty place and picks it; a
  map has a key that takes it away. The last place is emptied, not taken
  away.
- **Greyed out on the rack.** A card that is on any map is greyed out in
  the drawer: it has left the rack. Pressing it there still does what a
  click does (it comes out of the picked map, or goes into it).
- **One clock.** Speed and pause are the stage's. Each map is drawn at its
  own pace of steps; no race runs until every map is drawn; then every
  race runs from the same moment, step for step. A bot going in anywhere
  starts all races over. The slider runs along the longest show and the
  other maps follow it.
- A new place takes the seed, the entry and the exit of the picked map, so
  the same map card twice draws the same maze: one maze, two sets of bots
  or chips.

## Why
- One picture is what lets two mazes be compared by eye: same floor, same
  angle, same light, one turn of the hand for both.
- The clock is shared because the point of two maps is to compare. Two
  races that start at different moments cannot be compared by eye.
- The name and the race sit with the map they are about. A panel beside
  the screen made the eye travel, and left the card too little room.
- Four is what a laptop screen can still show with the walls readable.

## Cost
- With four maps a maze is small. The wheel, or two fingers, zoom in on
  the map that is pointed at. Zoomed in, what is written covers part of
  the picture; the key "Hide the words" puts it away and gives the maps
  the whole picture.
- Of several maps only the picked one says its verdict and its bots'
  counts in full; the others keep to one line each.
- A map that is already drawn waits, doing nothing, while another is
  drawn. Its bots say "Waiting for the map" until then.
- A greyed card on a map that is not the picked one goes *in* when
  pressed (into the picked map). Grey says "on the screen", not "a press
  ejects".
- `ui/screens` was renamed `ui/screen`.
