# CONTRACT: ui/scene/

## Job
Draw the screen in 3D: the grid floor, the walls, the 42, the bots, their
lights and their trails.

Kind: shell (`scene_build_*` and `scene_math.ts` are core)

## Owns
`ui/scene/*.ts`, `tests/ui/scene/`, and everything drawn inside the canvas it
is given. It owns no fact about the maze or the race: it is told both.

## Publishes
- `scene_create(canvas, palette) -> t_scene | null`: null when the browser
  has no WebGL 2
- `scene_show(scene, shows, palette)`: the boards on the screen now, each
  with its map and its bots
- `scene_show_ghost(scene, at, cells)`: the cells of the 42 on one board,
  shown as a hint
- `scene_draw(scene, frames)`: one picture, each board at its own times
- `scene_turn`, `scene_zoom(scene, factor, at?)`, `scene_view`,
  `scene_is_from_top`: the camera
- `scene_camera_floor`, `scene_camera_focus`: the point of the floor under
  a point of the picture, and where to look so it stays there
- `scene_shift(scene, shift)`: keeps the left of the picture free
- `scene_light(scene, boards)`: lights the line round these boards
- `scene_cell_at(scene, x, y) -> [board, cell]`: what is under a point
- `scene_point_at(scene, at, point)`, `scene_board_top(scene, at)`: where a
  point of a board, and its highest corner, are in the picture
- `scene_layout(sizes) -> [places, whole]`: where boards go on the floor
- `scene_build_solids`, `scene_build_ghost`, `scene_build_routes`,
  `scene_build_dots`, `scene_build_balls`: the lists of things to draw
- `t_scene`, `t_scene_frame`, `t_scene_bot`, `t_scene_palette`

## Uses
- `shared/`: `t_maze`, `t_carving`, `t_solving`, the limits

## Behaviours (one test each)
- **B1** When a carving is shown, then every wall of the closed grid is a
  box, and the walls that sink are exactly the walls the carving opens, each
  at the step that opens it.
- **B2** When the 42 is engraved, then each of its cells is a block; the
  ghost is the same 18 blocks before it is engraved.
- **B3** When bots are shown, then each has one light per cell it looked at,
  born in the order it looked, and one piece of trail per step of its route,
  born after its last look.
- **B4** When two bots are shown, then their marks in one cell do not sit on
  the same spot.
- **B5** When the map is still being drawn, then the only ball is the pen;
  once drawn, there is one ball per bot, at the place the frame gives it.
- **B7** When a method builds walls, then each wall it builds stands from the
  step that builds it, and a wall opened again afterwards goes at that step.
- **B8** When a bot walks to search, then its ball is where its looks have
  taken it, a cell it steps on twice has one light, and its route shows
  when its walk ends.
- **B9** When a point of the picture is asked for, then the ray from the eye
  through it is followed to the floor: the middle of the picture is the
  middle of the board (`scene_cell_at`; the arithmetic is tested, the rest
  in the smoke test).
- **B10** When the board is turned, then the camera keeps its distance: one
  distance for a board and a picture, from which the whole board is seen at
  the starting tilt whichever way it is turned. The top view comes nearer,
  and still shows the whole board.
- **B11** When several boards are shown, then they stand in one column or
  in two, whichever makes the whole shorter from corner to corner: of the
  usual maze one is in the middle, two stand one behind the other and
  three or four make a square, never touching; a
  board of another size is put so that the lines of its cells meet those
  of the floor. With the lens shifted, the boards keep clear of the left
  of the picture (B10).
- **B12** When the camera comes nearer at a point of the picture, then the
  point of the floor under it stays under it, so a visitor zooms in on
  what they point at. Going back out, the camera returns to the middle;
  a change in the number of boards shows them all again.
- **B6** When the page is used in a browser, then the canvas is a live
  WebGL 2 picture and the page says so in words when it cannot be (smoke
  test).

## Rules here
- A board that shows what it showed is left as it is: one card going in
  on one map does not build every map again.
- Buffers are filled when the desk changes, never per frame: walls sink and
  marks appear because the shader compares their time with the clock.
- The camera always fits the whole board in the picture, at any window
  shape, and leaves the top free for the hint line.
- Only what moves glows: trails and balls get a glow pass, walls do not.
- No colour is written here: the palette comes from the style sheet.

## Done when
`node --test "tests/ui/scene/**/*.test.ts"` and `npm run check` pass.
