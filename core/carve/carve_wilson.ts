/* core/carve/carve_wilson.ts: Wilson's method. A walker wanders from a cell
   outside the maze until it bumps into the maze; the way it came, with its
   loops forgotten, is carved in. Every perfect maze is as likely as any
   other. */

import type { t_carve_step, t_carving, t_maze_request } from "#shared";
import { lib_rng_create, lib_rng_shuffle } from "#lib";
import { maze_closed, maze_is_free, maze_open, maze_step, maze_wall_id }
	from "#core/maze";
import { carve_sides } from "./carve_tools.ts";

export function carve_wilson(request: t_maze_request): t_carving
{
	const maze = maze_closed(request);
	const rng = lib_rng_create(request.seed);
	const inside = new Uint8Array(maze.walls.length);
	/* the side the walker last left each cell by */
	const left_by = new Uint8Array(maze.walls.length);
	const steps: t_carve_step[] = [{ cell: maze.entry, wall: -1 }];
	const starts: number[] = [];

	for (let cell = 0; cell < maze.walls.length; cell++)
	{
		if (maze_is_free(maze, cell))
			starts.push(cell);
	}
	/* 1. the maze starts as the entry alone */
	inside[maze.entry] = 1;
	for (const start of lib_rng_shuffle(rng, starts))
	{
		let cell = start;

		/* 2. wander until the maze is hit. Leaving a cell a second time
		   overwrites the first way out, which forgets the loop between. */
		while (inside[cell] === 0)
		{
			const sides = carve_sides(maze, cell, () => true);

			left_by[cell] = sides[rng.below(sides.length)];
			cell = maze_step(maze, cell, left_by[cell]);
			steps.push({ cell, wall: -1 });
		}
		/* 3. carve the remembered way from the start to the maze */
		cell = start;
		while (inside[cell] === 0)
		{
			const next = maze_step(maze, cell, left_by[cell]);

			maze_open(maze, cell, left_by[cell]);
			inside[cell] = 1;
			steps.push({ cell: next, wall: maze_wall_id(cell, left_by[cell]) });
			cell = next;
		}
	}
	return { maze, steps, starts_open: false,
		mended_from: steps.length };
}
