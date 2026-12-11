# CONTRACT: ui/stage/

## Job
Hold the maps on the screen (up to four desks), send a played card to the
right ones, and keep them all on one clock.

Kind: core

## Owns
`ui/stage/*.ts`, `tests/ui/stage/`. The only writer of a `t_stage`, and the
only one that sends requests to its desks.

## Publishes
- `t_stage { desks, picked, pace, paused, refused }`; `STAGE_MAPS_MAX`,
  `STAGE_ALL`, `STAGE_BESIDE`
- `stage_create(seed)`, `stage_add`, `stage_close(at)`, `stage_clear`,
  `stage_pick(at)`
- `stage_play(stage, card_id, { at, dropped })`: the one rule for a card
- `stage_offer(stage, card_id, at) -> string`: what a drop there would do
- `stage_remove_bot`, `stage_move_end`, `stage_reseed`, `stage_place_file`
- reads: `stage_desk`, `stage_targets`, `stage_desk_cards`, `stage_loaded`,
  `stage_is_in`
- the clock: `stage_tick`, `stage_is_moving`, `stage_is_drawn`,
  `stage_pause`, `stage_step`, `stage_seek`, `stage_restart`,
  `stage_set_pace`, `stage_finish_drawing`, `stage_position`,
  `stage_length`, `stage_draw_steps`, `stage_lead`, `stage_settle`

## Uses
- `ui/desk/`: every request and read of a desk
- `catalog/`: `catalog_card` (the kind and the name of a card)

## Fields
| Field | Type | Unit | Readers | Meaning |
|---|---|---|---|---|
| `desks` | t_desk[] | | ui/main | the maps, in the order shown; never empty |
| `picked` | int | map number | ui/main | where a clicked card goes; `STAGE_ALL` (-1) = every map |
| `pace` | int | row of `DESK_PACES` | ui/main | the one speed |
| `paused` | boolean | | ui/main | true while time stands still on every map |
| `refused` | string | | ui/main | why the last request was refused; "" = it was not |

## Behaviours (one test each)
- **B1** When a map card is played beside the maps, then it takes an empty
  place if there is one; else a place is added for it, with the seed and
  the ends of the map picked before, and is picked. A fifth map is refused
  in words.
- **B2** When a card is played on one map, then only that map changes and
  it becomes the picked one; a map card played there replaces its map and
  keeps its bots.
- **B3** When a bot or a chip is played on every map, or beside the maps,
  then it goes in wherever it is missing; when it is already on every one,
  a click takes it out of all. Places with no map are skipped.
- **B4** When a card is dropped by hand where it already is, then nothing
  comes out (a bot only starts the race over).
- **B5** When a map is taken away, then the others stay and one of them is
  picked; the last place is emptied, not taken away; clearing the stage
  leaves one empty place.
- **B6** When several maps are being drawn, then no race runs until every
  map is drawn; after that every race is the same number of steps on.
- **B7** When a bot goes in on one map while races run, then every race
  starts over from the same moment.
- **B8** When the show is moved to a point or stepped, then time stands
  still and every map is at that point of the longest show; the pace and
  the pause are those of every map.
- **B9** When the rack asks which cards are loaded, then they are the cards
  on any map; a card is "in" for a click only when it is on every map the
  click goes to.
- **B10** When a desk refuses a request, then the stage says why in the same
  words.
- **B11** When a card is carried over a place, then the stage says in a few
  words what letting go there would do: replace a map by name, add
  another map, load on one map or on every map, or that there is no room.

## Rules here
- A desk knows nothing of the other desks. What they share (the clock, the
  rule for "every map") lives here.
- Whole numbers for time, as on the desk.

## Done when
`node --test "tests/ui/stage/**/*.test.ts"` and `npm run check` pass.
