/* core/carve/carve_hunt.ts: hunt-and-kill. The pen walks into cells it has
   not visited until it is stuck; then the grid is searched from the top for
   a fresh cell beside the maze, and the pen starts again from there. No
   trail to remember. */

import type { t_carve_step, t_carving, t_maze, t_maze_request }
	from "#shared";
import { lib_rng_create } from "#lib";
import { maze_closed, maze_is_free, maze_open, maze_step, maze_wall_id }
	from "#core/maze";
import { carve_sides } from "./carve_tools.ts";

/* The first cell, row by row, that is not in the maze yet and touches it;
   -1 when the maze is whole. */
function hunt(maze: t_maze, visited: Uint8Array): number
{
	for (let cell = 0; cell < maze.walls.length; cell++)
	{
		if (maze_is_free(maze, cell) && visited[cell] === 0 && carve_sides(
			maze, cell, (next) => visited[next] === 1).length > 0)
			return cell;
	}
	return -1;
}

export function carve_hunt(request: t_maze_request): t_carving
{
	const maze = maze_closed(request);
	const rng = lib_rng_create(request.seed);
	const visited = new Uint8Array(maze.walls.length);
	const steps: t_carve_step[] = [{ cell: maze.entry, wall: -1 }];
	let cell = maze.entry;

	visited[cell] = 1;
	while (cell !== -1)
	{
		const fresh = carve_sides(maze, cell, (next) => visited[next] === 0);

		/* 1. walk on while there is a fresh cell next door */
		if (fresh.length > 0)
		{
			const side = fresh[rng.below(fresh.length)];

			maze_open(maze, cell, side);
			steps.push({
				cell: maze_step(maze, cell, side),
				wall: maze_wall_id(cell, side),
			});
			cell = maze_step(maze, cell, side);
			visited[cell] = 1;
			continue;
		}
		/* 2. stuck: hunt for a fresh cell and tie it to the maze */
		cell = hunt(maze, visited);
		if (cell !== -1)
		{
			const back = carve_sides(maze, cell,
				(next) => visited[next] === 1);
			const side = back[rng.below(back.length)];

			maze_open(maze, cell, side);
			visited[cell] = 1;
			steps.push({ cell, wall: maze_wall_id(cell, side) });
		}
	}
	return { maze, steps, starts_open: false,
		mended_from: steps.length };
}
