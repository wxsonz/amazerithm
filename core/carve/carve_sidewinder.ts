/* core/carve/carve_sidewinder.ts: the sidewinder. Row by row it runs east,
   and now and then closes the run by opening one wall of it to the north.
   Only the current run is remembered. The top row is one corridor. */

import type { t_carve_step, t_carving, t_maze, t_maze_request }
	from "#shared";
import { SIDE_EAST, SIDE_NORTH } from "#shared";
import { lib_rng_create, type t_rng } from "#lib";
import { maze_closed, maze_is_free, maze_open, maze_step, maze_wall_id }
	from "#core/maze";
import { carve_join_strays } from "./carve_tools.ts";

/* Closes a run: one of its cells that has a free cell above opens north. */
function run_close(maze: t_maze, rng: t_rng, run: number[],
	steps: t_carve_step[]): void
{
	const up = run.filter((cell) =>
		maze_is_free(maze, maze_step(maze, cell, SIDE_NORTH)));

	if (up.length > 0)
	{
		const cell = up[rng.below(up.length)];

		maze_open(maze, cell, SIDE_NORTH);
		steps.push({ cell, wall: maze_wall_id(cell, SIDE_NORTH) });
	}
	run.length = 0;
}

export function carve_sidewinder(request: t_maze_request): t_carving
{
	const maze = maze_closed(request);
	const rng = lib_rng_create(request.seed);
	const steps: t_carve_step[] = [{ cell: maze.entry, wall: -1 }];
	const run: number[] = [];

	for (let cell = 0; cell < maze.walls.length; cell++)
	{
		const is_top = cell < maze.width;
		const can_east = maze_is_free(maze, maze_step(maze, cell, SIDE_EAST));

		if (!maze_is_free(maze, cell))
			continue;
		run.push(cell);
		/* 1. the run goes on east: always on the top row, else by a coin */
		if (can_east && (is_top || rng.below(2) === 0))
		{
			maze_open(maze, cell, SIDE_EAST);
			steps.push({ cell: cell + 1, wall: maze_wall_id(cell, SIDE_EAST) });
			continue;
		}
		/* 2. the run ends here */
		run_close(maze, rng, run, steps);
	}
	/* 3. a run under the 42 may have had no cell with a way north */
	const drawn = steps.length;

	carve_join_strays(maze, rng, steps);
	return { maze, steps, starts_open: false, mended_from: drawn };
}
