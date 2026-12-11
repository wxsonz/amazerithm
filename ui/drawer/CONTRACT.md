# CONTRACT: ui/drawer/

## Job
Show the cards on the rack and report which one the visitor plays, points at
or asks about.

Kind: shell (`drawer_html` is core)

## Owns
`ui/drawer/*.ts`, `tests/ui/drawer/`, the inside of the rack element, and the
body classes `dragging` and `over-desk`.

## Publishes
- `drawer_mount(root, handlers)`: builds the trays and listens
- `drawer_mark(root, loaded, wanted_tray)`: pressed cards, each bot in the
  colour of its place, and the asked-for tray
- `drawer_reveal(root, card_id)`: scrolls a card into sight
- `drawer_html() -> string`: the trays as HTML
- `t_drawer_handlers`: `on_play(card_id, drop)` (`drop` is where a carried
  card was let go: its box and the pointer; null for a click),
  `on_carry(card_id | "", x, y)` while a card is carried off the rack,
  `on_point(card_id | "")`, `on_about(card_id)`
- `drawer_fly(root, card_id, flight)`: shows a card flying into the screen
  (`in`), out of it (`out`) or back to the rack (`home`)
- `drawer_flight_frames(kind, from, to) -> t_flight_frames`: the frames of
  one flight

## Uses
- `catalog/`: `catalog_cards`, `catalog_mark_words`
- `core/carve/`: `carve_draw` (the small picture on a map card)

## Behaviours (one test each)
- **B1** When the rack is built, then it has one tray per kind, each saying
  how many cards it holds, and one card per card of the catalog, named as
  the catalog names it.
- **B2** When a map card is built, then its picture is a maze drawn by that
  card's own method (two maps, two different pictures).
- **B3** When a card is clicked, then `on_play` is called once with its id
  (smoke test).
- **B4** When a card is dragged and dropped on the screen, then `on_play` is
  called once, with the place where it was let go; dropped back on the rack,
  not at all (smoke test).
- **B5** When a card is built, then it shows its mark in a word, and a bot
  shows its sign.
- **B6** When a card is built, then a button beside it asks about that card
  without playing it; pressing it calls `on_about` and not `on_play` (the
  press is in the smoke test).
- **B7** When a shelf holds more cards than fit, then an arrow shows on each
  side where cards are out of sight, and a press brings them in (smoke
  test).

- **B8** When the rack is unfolded, then it says so in an attribute a style
  can read and its key offers to fold it; folded again, it is as before.

- **B9** When a card flies in, then it starts at full size where it was and
  ends small and flat at the screen; flying out is the same the other way
  round and ends at full size on the rack; a card let go over the screen
  does not travel, it only goes in.
- **B10** When a card is dragged, then it leaves its place on the rack and
  stays in the hand, held by the point it was taken by; let go over the
  rack, it comes back and its place is full again (smoke test).
- **B11** When a card is marked as loaded, then it is pressed and shows
  greyed out: it has left the rack for the screen. It can still be
  pressed (smoke test).
- **B12** When a drag ends, then the click a browser sends right after it
  is not a second play; a click a moment later is a new play, with no
  timer in between to wait for.
- **B13** When a card is taken in the hand or sent flying, then the copy
  that is carried starts where the card is: it has the look of the card
  and none of its state (loaded, away, just landed), whatever happened to
  the card before (smoke test).

## Rules here
- A flight is a picture only. It never decides anything, and with reduced
  motion asked for there is none.
- A click and a drop mean the same thing. Nothing can be done only by drag.
- The rack never changes the screen: it reports, the wiring file decides.
- A tray is a row of `TRAYS`. A new kind of card (a tool, say) is a new row.
- A finger moving sideways on a shelf scrolls it; moving up lifts the card.

## Done when
`node --test "tests/ui/drawer/**/*.test.ts"` and `npm run check` pass.
