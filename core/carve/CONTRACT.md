# CONTRACT: core/carve/

## Job
Draw a maze with one named method and report every step of the drawing.

Kind: core

## Owns
`core/carve/*.ts`, `tests/core/carve/`.

## Publishes
- `carve_draw(map_id, request) -> t_carving | null`: the finished maze and
  its steps; null when `map_id` names no method
- `carve_ids() -> string[]`: the map cards that can draw

## Uses
- `shared/`: `t_maze_request`, `t_carving`, `t_carve_step`
- `lib/`: `lib_rng_create`
- `core/maze/`: `maze_closed`, `maze_open_grid`, `maze_step`, `maze_is_free`,
  `maze_is_open`, `maze_open`, `maze_shut`, `maze_wall_id`

## Behaviours (one test each)
- **B1** When any method draws, then every free cell can be reached from the
  entry and the openings are one fewer than the free cells (a perfect maze).
- **B2** When the same request is drawn twice, then the two mazes and their
  steps are the same; another seed gives another maze.
- **B3** When the 42 is asked for, then its cells keep all four walls and no
  step names a wall of theirs.
- **B4** When the steps are replayed on the grid the drawing starts from
  (closed, or open for a method that builds walls), each step changing its
  wall, then the result is the finished maze.
- **B5** When `map_id` is unknown, then the result is null.
- **B6** When a maze is finished, then the outer border is closed and both
  sides of every wall agree.

## Rules here
- Every random pick comes from one generator started from `request.seed`.
- A method owns the maze while it draws it and never touches it afterwards.
- A method that can leave cells cut off by the 42 ends with
  `carve_join_strays`, which opens one wall for each such region.

## Done when
`node --test "tests/core/carve/**/*.test.ts"` and `npm run check` pass.
