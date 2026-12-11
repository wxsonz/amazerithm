/* core/carve/carve_kruskal.ts: Kruskal's method. Every wall is looked at
   once, in random order, and comes down when the cells on its two sides are
   not joined yet. */

import type { t_carve_step, t_carving, t_maze_request } from "#shared";
import { lib_rng_create, lib_rng_shuffle } from "#lib";
import { maze_closed, maze_is_free, maze_open, maze_step, maze_wall_id }
	from "#core/maze";
import { carve_groups, carve_join_groups, carve_same_group }
	from "./carve_tools.ts";

export function carve_kruskal(request: t_maze_request): t_carving
{
	const maze = maze_closed(request);
	const rng = lib_rng_create(request.seed);
	const groups = carve_groups(maze.walls.length);
	const steps: t_carve_step[] = [{ cell: maze.entry, wall: -1 }];
	const walls: number[] = [];

	/* 1. every wall between two free cells, once: its east and south */
	for (let cell = 0; cell < maze.walls.length; cell++)
	{
		for (const side of [1, 2])
		{
			if (maze_is_free(maze, cell)
				&& maze_is_free(maze, maze_step(maze, cell, side)))
				walls.push(maze_wall_id(cell, side));
		}
	}
	/* 2. in random order: down it comes when it joins two groups */
	for (const wall of lib_rng_shuffle(rng, walls))
	{
		const cell = Math.floor(wall / 4);
		const next = maze_step(maze, cell, wall % 4);

		if (carve_same_group(groups, cell, next))
			continue;
		carve_join_groups(groups, cell, next);
		maze_open(maze, cell, wall % 4);
		steps.push({ cell: next, wall });
	}
	return { maze, steps, starts_open: false,
		mended_from: steps.length };
}
