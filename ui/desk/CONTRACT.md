# CONTRACT: ui/desk/

## Job
Hold what is on the desk and move it forward in time.

Kind: core (no page, no clock, no dice: the wiring file passes them in)

## Owns
`ui/desk/*.ts`, `tests/ui/desk/`. The only writer of a `t_desk`.

## Publishes
- `desk_create(seed) -> t_desk`
- requests: `desk_place_map(desk, map_id)`, `desk_place_bot(desk, bot_id)`,
  `desk_remove_bot`, `desk_toggle_chip(desk, chip_id)` (on, or off when on),
  `desk_move_end(desk, which, cell)`, `desk_place_file(desk, maze)`,
  `desk_reseed(desk, seed)`, `desk_restart_race`, `desk_finish_drawing`,
  `desk_set_pace(desk, pace)`, `desk_clear`, `desk_tick(desk, elapsed_ms)`,
  `desk_pause(desk, paused)`, `desk_step(desk, way)`,
  `desk_seek(desk, position)`
- reads: `desk_carve_time`, `desk_is_drawn`, `desk_race_time`,
  `desk_bot_status(desk, bot) -> t_bot_status`, `desk_is_moving`,
  `desk_draw_steps`, `desk_length`, `desk_position` (the show in steps: the
  drawing, then the race)
- `DESK_PACES`: the speeds, one row each

## Uses
- `shared/`: `t_carving`, `t_solving`, `BOTS_MAX`, `MAZE_WIDTH`, `MAZE_HEIGHT`
- `core/carve/`: `carve_draw`
- `core/finish/`: `finish_apply`, `finish_ids`
- `core/maze/`: `maze_engraving_cells`
- `core/solve/`: `solve_run`, `solve_shortest_steps`

## Behaviours (one test each)
- **B1** When a map is placed, then the desk holds its carving, nothing is
  drawn yet and the race is at zero.
- **B2** When a bot is placed with no map, then it is refused in words and
  the desk does not change.
- **B3** When a bot is placed, then every bot starts again from zero.
- **B4** When a fifth bot is placed, then it is refused in words.
- **B5** When the map is replaced, engraved or reseeded, then the bots stay
  and solve the new maze.
- **B6** When time passes, then the map is drawn first and the race starts
  only after; a bot goes waiting, looking, walking, arrived.
- **B7** When everything has arrived, then `desk_is_moving` is false and more
  time changes nothing.
- **B8** When the pace changes mid-race, then the race does not jump.
- **B9** When the 42 is asked for with no map, then it is refused in words.
- **B10** When a bot is placed, then it takes the lowest free place and keeps
  it through a new map or seed; a freed place goes to the next bot placed.
- **B11** When the desk is paused, then time passing changes nothing and
  nothing is moving; unpaused, it runs again.
- **B12** When the show is moved to a point, then the map is drawn that far
  and the race has run that far; a point outside the show is its nearest
  end.
- **B13** When a step is asked for, then time stops and the show is one
  whole step further on, or back.
- **B14** When play is asked for at the end of the show, then the race
  starts again.

## Fields
| Field | Type | Unit | Readers | Meaning |
|---|---|---|---|---|
| `carve_ppm` | int | parts per million | ui/main | how much of the map is drawn |
| `race_msteps` | int | 1/1000 step | ui/main | how far the race has run |
| `refused` | string | words | ui/main | the last refused request, "" = none |
| `paused` | boolean | | ui/main, ui/transport | true while time stands still |
| `slot` (of a bot) | int | 0 to 3 | ui/main, ui/board | its place, and so its colour |

- **B18** When a bot walks to search, then its race is its walk: it is
  looking for as many steps as it walked and has arrived when they end,
  with no walking of the route after.
- **B15** When a chip is put on, then the map is drawn again with the chip's
  pass after it; chips are applied in one fixed order whatever order they
  were loaded in, and a chip that is on comes off. An unknown chip is
  refused in words.
- **B16** When the entry or the exit is moved, then the map is drawn again
  from there and the bots solve it; the same cell for both, a cell outside
  the maze or a cell of the 42 is refused in words, and so is the 42 when
  an end sits where it goes.
- **B17** When a maze from a file is placed, then it is on the desk at once,
  as read; chips, a new seed and moving its ends are refused in words.

- **B20** When a map is drawn with chips that change it, then the desk says
  which steps the map made and which each chip made, one after the other
  with no gap; a maze from a file has no such parts.
- **B21** When a card on the desk is asked what it is doing, then the map
  answers while its own steps are drawn and says `done` after them, a chip
  answers nothing until its steps begin, a bot answers from its place in
  the race, and a card that is not on the desk answers nothing.
- **B22** When the show is stepped while the map is drawn, then it moves
  one whole step each time, forwards and back, however many steps the
  drawing has.
- **B19** When a desk follows another, then as much of its map is drawn and
  its race is as far on; told to keep a pace, it takes the speed and the
  stillness given and moves nothing.

## Rules here
- Other folders read a `t_desk` and never write it: they call a request.
- A refused request leaves the desk as it was and says why in `refused`.

## Done when
`node --test "tests/ui/desk/**/*.test.ts"` and `npm run check` pass.
