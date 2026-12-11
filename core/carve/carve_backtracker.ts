/* core/carve/carve_backtracker.ts: the recursive backtracker, written with a
   list as the trail so a big maze can't run out of call stack. */

import type { t_carve_step, t_carving, t_maze_request } from "#shared";
import { lib_rng_create } from "#lib";
import {
	maze_closed, maze_is_free, maze_open, maze_step, maze_wall_id,
} from "#core/maze";

export function carve_backtracker(request: t_maze_request): t_carving
{
	const maze = maze_closed(request);
	const rng = lib_rng_create(request.seed);
	const visited = new Uint8Array(maze.walls.length);
	const steps: t_carve_step[] = [];
	const trail: number[] = [];

	/* 1. put the pen on the entry */
	visited[maze.entry] = 1;
	trail.push(maze.entry);
	steps.push({ cell: maze.entry, wall: -1 });
	/* 2. walk until the trail is used up */
	while (trail.length > 0)
	{
		const here = trail[trail.length - 1];
		const sides: number[] = [];

		for (let side = 0; side < 4; side++)
		{
			const next = maze_step(maze, here, side);

			if (maze_is_free(maze, next) && visited[next] === 0)
				sides.push(side);
		}
		/* 2a. stuck: one step back along the trail */
		if (sides.length === 0)
		{
			trail.pop();
			if (trail.length > 0)
				steps.push({ cell: trail[trail.length - 1], wall: -1 });
			continue;
		}
		/* 2b. open a wall to a cell not visited yet and move there */
		const side = sides[rng.below(sides.length)];
		const next = maze_step(maze, here, side);

		maze_open(maze, here, side);
		visited[next] = 1;
		trail.push(next);
		steps.push({ cell: next, wall: maze_wall_id(here, side) });
	}
	return { maze, steps, starts_open: false,
		mended_from: steps.length };
}
