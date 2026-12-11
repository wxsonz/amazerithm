# 006 Settings: a few made palettes, not a colour picker

Status: accepted
Date: 2026-12-11

## Context
The first palette of the new look (violet walls, cyan and pink bots) was not
to the owner's taste, and taste will differ between visitors too. The owner
asked for more palettes and a settings option to change things.

## Choice
- A Settings box with four things to choose: screen colours (five palettes),
  casing (four), scan lines and hints (on or off).
- Every option is a button that shows a sample of what it gives. A press
  applies at once and is remembered in the browser; there is no save.
- The box sits at the side and does not dim the page, so the screen can be
  watched while it changes.
- A palette is a rule in the style sheet under the id `ui/settings` lists; a
  test holds the two lists together. The scene and the cards read their
  colours from the page, so nothing else knows which palette is on.
- A bot no longer has a fixed colour. Its card names a slot (`--bot-1` to
  `--bot-4`) and each palette fills the slots.
- Steel is the default: grey-blue walls, so the only strong colours on the
  screen are the bots, the orange frame and the 42.

## Why
- Made palettes can each be checked: walls, bots, frame and 42 stay apart in
  every one. A free picker lets a visitor make a screen nobody can read.
- Slots keep bots tellable in every palette without a table per bot.

## Cost
- Four slots only. The fifth bot card needs a fifth colour in every palette.
- The day or night key is gone from the top row; the casing is now one press
  deeper, in Settings.
