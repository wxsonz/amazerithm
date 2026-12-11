/* core/carve/carve_growing.ts: the growing tree. It keeps a list of cells
   that may still grow and picks one each turn: half the time the newest
   (which is the backtracker), half the time any (which is Prim). */

import type { t_carve_step, t_carving, t_maze_request } from "#shared";
import { lib_rng_create } from "#lib";
import { maze_closed, maze_open, maze_step, maze_wall_id } from "#core/maze";
import { carve_sides } from "./carve_tools.ts";

export function carve_growing(request: t_maze_request): t_carving
{
	const maze = maze_closed(request);
	const rng = lib_rng_create(request.seed);
	const visited = new Uint8Array(maze.walls.length);
	const steps: t_carve_step[] = [{ cell: maze.entry, wall: -1 }];
	const growing: number[] = [maze.entry];

	visited[maze.entry] = 1;
	while (growing.length > 0)
	{
		/* 1. the newest cell, or any cell, by the toss of a coin */
		const at = rng.below(2) === 0
			? growing.length - 1 : rng.below(growing.length);
		const cell = growing[at];
		const fresh = carve_sides(maze, cell, (next) => visited[next] === 0);

		/* 2. nowhere left to grow from here: off the list */
		if (fresh.length === 0)
		{
			growing.splice(at, 1);
			continue;
		}
		/* 3. grow into a fresh neighbour */
		const side = fresh[rng.below(fresh.length)];
		const next = maze_step(maze, cell, side);

		maze_open(maze, cell, side);
		visited[next] = 1;
		growing.push(next);
		steps.push({ cell: next, wall: maze_wall_id(cell, side) });
	}
	return { maze, steps, starts_open: false,
		mended_from: steps.length };
}
