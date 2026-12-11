/* core/carve/carve_binary.ts: the binary tree. Every cell, on its own, opens
   its north wall or its east wall. Nothing is remembered, and the maze
   leans: the top row and the right column are always one long corridor. */

import type { t_carve_step, t_carving, t_maze_request } from "#shared";
import { SIDE_EAST, SIDE_NORTH } from "#shared";
import { lib_rng_create } from "#lib";
import { maze_closed, maze_is_free, maze_open, maze_wall_id } from "#core/maze";
import { carve_join_strays, carve_sides } from "./carve_tools.ts";

export function carve_binary(request: t_maze_request): t_carving
{
	const maze = maze_closed(request);
	const rng = lib_rng_create(request.seed);
	const steps: t_carve_step[] = [{ cell: maze.entry, wall: -1 }];

	/* 1. each cell: north or east, whichever exists */
	for (let cell = 0; cell < maze.walls.length; cell++)
	{
		const sides = carve_sides(maze, cell, () => true).filter(
			(side) => side === SIDE_NORTH || side === SIDE_EAST);

		if (!maze_is_free(maze, cell) || sides.length === 0)
			continue;
		const side = sides[rng.below(sides.length)];

		maze_open(maze, cell, side);
		steps.push({ cell, wall: maze_wall_id(cell, side) });
	}
	/* 2. a cell under or left of the 42 may have had neither: the pockets
	   this cuts off are joined afterwards */
	const drawn = steps.length;

	carve_join_strays(maze, rng, steps);
	return { maze, steps, starts_open: false, mended_from: drawn };
}
