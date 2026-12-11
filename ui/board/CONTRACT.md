# CONTRACT: ui/board/

## Job
Say how each bot on the desk is doing, as a scoreboard.

Kind: `board_rows` and `board_html` core, `board_listen` shell

## Owns
`ui/board/*.ts`, `tests/ui/board/`.

## Publishes
- `board_rows(desk) -> t_board_row[]`: one row per bot, in words, with its
  place on the screen (its colour) and its sign
- `board_html(rows) -> string`: the rows as a list; `ui/screen` puts it
  beside the map it is the race of
- `board_listen(root, on_remove(map, bot_id))`: reports a pressed remove
  button, and which map's row it was

## Uses
- `catalog/`: `catalog_card`
- `ui/desk/`: `desk_bot_status`, `t_desk`

## Behaviours (one test each)
- **B1** When a bot is looking, then its row says how many cells it has
  looked at; when it has arrived, its moves and its route.
- **B2** When a route is the shortest, then the row says so; when it is
  longer, the row says by how many steps.
- **B3** When several bots have arrived, then the one with the fewest moves
  has place 1; bots still under way have place 0.
- **B4** When a bot found no way, then its row says so and it has no place.
- **B5** When a bot walks to search, then its row counts steps, not looks,
  its moves are the steps it walked, and its route is named as that walk
  with the detours cut out.
- **B6** When the rows are shown, then each has the bot's sign in its
  colour, its name, its words, its place and a key that ejects it; no rows
  give nothing at all.

## Rules here
- A row never says more than the desk knows (a bot under way has no place).
- A row shows a bot by its sign, in the colour of its place on the screen;
  the rank it finished in is a number of its own.

## Done when
`node --test "tests/ui/board/**/*.test.ts"` and `npm run check` pass.
