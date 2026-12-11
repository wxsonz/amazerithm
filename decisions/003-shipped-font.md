# 003 One free font, shipped as files

Status: replaced by 005 (the font changed; shipping the files did not)
Date: 2026-12-11

## Context
The page is a yellowed map sheet, and it is mostly read: card texts, verdicts,
the scoreboard. The font has to carry the look and still be easy to read at
small sizes. gnl_visualizer loads no font at all (its decision 009), because
it is a local tool; this page is hosted for other people, whose machines have
different fonts.

## Choice
Alegreya (SIL Open Font License), two variable files, Latin subset, in
`ui/fonts/` with its license note. The page asks no other server for
anything.

## Why
- Readable first: Alegreya is a book face made for long reading. A more
  antique face (IM Fell) was tried and set aside as harder to read.
- Shipped files: the page looks the same everywhere and tells no third party
  who visits it.

## Cost
- 88 kB of fonts. Text shows at once in a fallback serif and swaps.
