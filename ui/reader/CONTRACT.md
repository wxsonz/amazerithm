# CONTRACT: ui/reader/

## Job
Show one card in full, and let it be loaded from there.

Kind: shell (`reader_html` is core)

## Owns
`ui/reader/*.ts`, `tests/ui/reader/`, the inside of the reader element.

## Publishes
- `reader_html(card, loaded) -> string`
- `reader_show(root, card, loaded)`: puts it on the page, only when changed
- `reader_listen(root, handlers)`
- `t_reader_handlers`: `on_turn(step)`, `on_play(card_id)`

## Uses
- `catalog/`: `catalog_mark_words`

## Behaviours (one test each)
- **B1** When a card is shown, then its kind, name, text and verdict are all
  there, and its mark as a whole sentence.
- **B2** When the card is not on the screen, then the button says "Load";
  when it is, "Eject". Both name the card they act on.
- **B3** When a card is shown, then one button goes to the card before and
  one to the card after.
- **B5** When a card is shown, then how it works is listed step by step,
  in the order of the catalog; the lines being done right now are lit, and
  lighting them changes nothing else of the card (the lighting is in the
  smoke test).
- **B6** When the window is too low for the card, then every line of it
  keeps its room and the card scrolls: no line is squeezed under the next
  (smoke test).
- **B4** When the "?" of a card is pressed on the page, then the reader shows
  that card and the screen does not change; its Load button then loads it
  (smoke test).

## Rules here
- The reader never decides which card it shows, nor changes the screen: the
  wiring file tells it the card, and is told what was pressed.
- Words only. A card is explained here in sentences, never in code.

## Done when
`node --test "tests/ui/reader/**/*.test.ts"` and `npm run check` pass.
