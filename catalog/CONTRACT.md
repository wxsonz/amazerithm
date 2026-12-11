# CONTRACT: catalog/

## Job
List every card of the drawer with its words and its colour.

Kind: core

## Owns
`catalog/*.ts`, `tests/catalog/`.

## Publishes
- `catalog_cards(kind) -> t_card[]`: the cards of one kind, in rack order
- `catalog_card(id) -> t_card | null`
- `catalog_neighbour(id, step) -> t_card | null`: the next or the previous
  card of the whole catalog, going round
- `catalog_mark_words(mark, whole) -> string`: a mark as a word or a sentence

## Uses
- `shared/`: `t_card`, `t_card_kind`, `t_card_mark`
(The tests also use `core/carve`, `core/solve` and `core/finish`, to hold
the cards against what the methods can do.)

## Behaviours (one test each)
- **B1** When the cards are listed, then every id is unique and starts with
  its kind (`map.`, `bot.`, `chip.`).
- **B2** When a card is a map, then `core/carve` can draw it; when it is a
  bot, then `core/solve` can run it, and it has a sign of its own; when it
  is a chip, then it is the 42 or `core/finish` can apply it.
- **B6** When a bot's mark says it fits the subject, then `core/solve` names
  it among those whose route is always a shortest one, and the other way
  round.
- **B3** When a card is read, then its name, text and verdict are not empty,
  and the text is short enough to read at a glance (200 characters at most).
- **B4** When a card is read, then it carries a mark (fits the subject, in
  part, or fails it), and every mark has a word and a sentence.
- **B7** When a card is read, then it says how it works in at least three
  steps, and every step that can be lit names a moment that `core/trace`
  gives for that kind of card.
- **B5** When the neighbours of a card are followed one way, then every card
  of the catalog comes by once before the first comes back.

## Rules here
- A card never promises what the method does not do: the verdict says how it
  stands against the subject, including when it fails it, and the mark is
  the same thing in one word.
- A bot has no colour of its own. It gets the colour of the place it takes
  on the screen; what stays with it is its sign.

## Done when
`node --test "tests/catalog/**/*.test.ts"` and `npm run check` pass.
