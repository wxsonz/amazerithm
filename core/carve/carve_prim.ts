/* core/carve/carve_prim.ts: Prim's method. One region grows from the entry by
   opening a random wall on its rim. */

import type { t_carve_step, t_carving, t_maze, t_maze_request } from "#shared";
import { lib_rng_create } from "#lib";
import {
	maze_closed, maze_is_free, maze_open, maze_step, maze_wall_id,
} from "#core/maze";

/* Adds the walls between `cell` and its neighbours outside the region. */
function rim_add(maze: t_maze, inside: Uint8Array, rim: number[], cell: number)
	: void
{
	for (let side = 0; side < 4; side++)
	{
		const next = maze_step(maze, cell, side);

		if (maze_is_free(maze, next) && inside[next] === 0)
			rim.push(maze_wall_id(cell, side));
	}
}

export function carve_prim(request: t_maze_request): t_carving
{
	const maze = maze_closed(request);
	const rng = lib_rng_create(request.seed);
	const inside = new Uint8Array(maze.walls.length);
	const steps: t_carve_step[] = [];
	const rim: number[] = [];

	/* 1. the region starts as the entry alone */
	inside[maze.entry] = 1;
	steps.push({ cell: maze.entry, wall: -1 });
	rim_add(maze, inside, rim, maze.entry);
	/* 2. open random rim walls until none is left */
	while (rim.length > 0)
	{
		const pick = rng.below(rim.length);
		const wall = rim[pick];
		const cell = Math.floor(wall / 4);
		const next = maze_step(maze, cell, wall % 4);

		rim[pick] = rim[rim.length - 1];
		rim.pop();
		/* 2a. the cell behind this wall joined through another one */
		if (inside[next] === 1)
			continue;
		/* 2b. open the wall and take the cell in */
		maze_open(maze, cell, wall % 4);
		inside[next] = 1;
		steps.push({ cell: next, wall });
		rim_add(maze, inside, rim, next);
	}
	return { maze, steps, starts_open: false,
		mended_from: steps.length };
}
