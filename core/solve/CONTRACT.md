# CONTRACT: core/solve/

## Job
Solve a maze the way one named bot does and report what it looked at.

Kind: core

## Owns
`core/solve/*.ts`, `tests/core/solve/`.

## Publishes
- `solve_run(bot_id, maze, seed) -> t_solving | null`: the cells looked at,
  in order, and the route; null when `bot_id` names no bot
- `solve_ids() -> string[]`: the bot cards that can solve
- `solve_is_shortest(bot_id)`: its route is a shortest one on any maze
- `solve_is_sure(bot_id)`: it finds a route whenever there is one
- `solve_shortest_steps(maze) -> number`: steps of a shortest route, -1 when
  there is none; `solve_shortest_route(maze) -> cells`

## Uses
- `shared/`: `t_maze`, `t_solving`
- `lib/`: `lib_rng_create`
- `core/maze/`: `maze_ways`, `maze_is_open`, `maze_step`, `maze_exits`

## Behaviours (one test each)
- **B1** When any bot finds a route, then it starts on the entry, ends on the
  exit, never crosses a closed wall and visits no cell twice; a bot named
  sure finds one whenever there is one.
- **B2** When a bot named shortest solves, then no route is shorter (held
  against a second, separate search in the test).
- **B3** When the maze is perfect, then every bot that arrives has the same
  route, and only the random mouse may fail to arrive.
- **B4** When the exit can't be reached, then the route is empty and
  `solve_shortest_steps` is -1.
- **B5** When `bot_id` is unknown, then the result is null.
- **B6** When a bot looks at cells, then the first is the entry (or the exit,
  for a bot that works from there) and no cell is listed that could not be
  reached. A walking bot lists a cell once for every time it steps on it.
- **B7** When a bot that rolls dice is run twice with one seed, then the two
  runs are the same.

## Rules here
- A bot only reads the maze.
- A bot that rolls dice takes them from `seed`, nowhere else.

## Done when
`node --test "tests/core/solve/**/*.test.ts"` and `npm run check` pass.
