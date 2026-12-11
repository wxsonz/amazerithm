/* core/carve/carve_aldous.ts: Aldous-Broder. One walker steps to a random
   neighbour for ever; a wall comes down only when the step enters a cell it
   has never been in. Fair like Wilson's, and much slower. */

import type { t_carve_step, t_carving, t_maze_request } from "#shared";
import { lib_rng_create } from "#lib";
import { maze_closed, maze_is_free, maze_open, maze_step, maze_wall_id }
	from "#core/maze";
import { carve_sides } from "./carve_tools.ts";

export function carve_aldous(request: t_maze_request): t_carving
{
	const maze = maze_closed(request);
	const rng = lib_rng_create(request.seed);
	const visited = new Uint8Array(maze.walls.length);
	const steps: t_carve_step[] = [{ cell: maze.entry, wall: -1 }];
	let cell = maze.entry;
	let left = -1;

	for (let other = 0; other < maze.walls.length; other++)
	{
		if (maze_is_free(maze, other))
			left++;
	}
	visited[cell] = 1;
	while (left > 0)
	{
		const sides = carve_sides(maze, cell, () => true);
		const side = sides[rng.below(sides.length)];
		const next = maze_step(maze, cell, side);

		/* a cell never seen: the wall behind the walker comes down */
		if (visited[next] === 0)
		{
			maze_open(maze, cell, side);
			visited[next] = 1;
			left--;
			steps.push({ cell: next, wall: maze_wall_id(cell, side) });
		}
		else
			steps.push({ cell: next, wall: -1 });
		cell = next;
	}
	return { maze, steps, starts_open: false,
		mended_from: steps.length };
}
