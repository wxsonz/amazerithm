# CONTRACT: ui/screen/

## Job
Show every map of the stage in one picture, write beside it what there is
to say about each (its name, its verdict, its race), and report what the
pointer does there.

Kind: shell (`screen_part_html` is core)

## Owns
`ui/screen/*.ts`, `tests/ui/screen/`, the inside of the screen's `.tags`
and `.legend` elements, and the `data-count` of the screen.

## Publishes
- `screen_create(root, handlers, palette) -> t_screen | null`: null when
  the browser has no WebGL 2
- `screen_show(screen, shows, palette)`: the maps, one board each
- `screen_ghost(screen, at, cells)`: the hint of the 42 on one map
- `screen_draw(screen, frames)`: one picture; the numbers stay over
  their maps
- `screen_mark(screen, marks)`: what is written about each map, and
  which is picked
- `screen_at(screen, x, y) -> number`: what is under a point of the
  page: a map, `SCREEN_FLOOR` (the picture, beside the maps) or
  `SCREEN_OUTSIDE`
- `screen_slot(screen, at) -> box`: where cards go into that map
- `screen_offer(screen, maps)`: lights the maps a carried card would go
  to; null when no card is carried
- `screen_fold(screen, folded)`: puts the words away, or brings them back
- `screen_flash(screen, at, wait_ms)`: a ring spreads from a map as a card
  goes into it or comes out
- `screen_turn`, `screen_zoom`, `screen_view`, `screen_is_from_top`
- `screen_part_html(at, mark) -> [head, verdict, race]`
- `t_screen_handlers`: `wake`, `on_pick(at)`, `on_close(at)`,
  `end_at(at, cell)`, `on_end(at, [which, cell], dragged)`,
  `on_cell(at, cell)`

## Uses
- `ui/scene/`: the one scene, with a board for each map

## Behaviours (one test each)
- **B1** When a map is written about, then its part has its number, its
  name and a key that takes it away; a place for its verdict that is out
  of sight until the map is drawn; and its race as it was given.
- **B2** When there are several maps, then each has a number over it in
  the picture and its part beside it, and the picked one is marked; with
  one map there are no numbers (smoke test).
- **B3** When a map is clicked, in the picture or in its part, then
  `on_pick` names it (smoke test).
- **B4** When something is written at the left, then the maps keep clear
  of it; when nothing is, they have the whole picture (smoke test).
- **B6** When two fingers on the picture move apart or together, then the
  camera comes nearer or goes farther, at the point between them; the
  wheel does the same at the pointer. A number whose corner is zoomed
  out of the picture, or under the words, is not shown (smoke test, "by
  touch").
- **B7** When the words are put away, then nothing is written over the
  picture and the maps have all of it; brought back, they are as before
  (smoke test).
- **B5** When a point of the page is asked about, then a point on a map,
  or on what is written about it, gives that map; a point of the picture
  on no map gives the floor; any other point is outside (smoke test).

## Rules here
- One picture. More maps make the camera step back; they never get a
  picture of their own.
- A part is filled only when its words changed, so a key under the
  pointer is not replaced in the middle of a press.
- The screen never changes the stage: it reports, the wiring file decides.

## Done when
`node --test "tests/ui/screen/**/*.test.ts"` and `npm run check` pass.
