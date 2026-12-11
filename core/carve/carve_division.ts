/* core/carve/carve_division.ts: recursive division. The only method here
   that builds walls: an open room is cut in two by a wall with one gap, and
   each half is cut again until every room is one cell wide. */

import type { t_carve_step, t_carving, t_maze, t_maze_request }
	from "#shared";
import { SIDE_EAST, SIDE_SOUTH } from "#shared";
import { lib_rng_create, type t_rng } from "#lib";
import { maze_is_free, maze_open_grid, maze_shut, maze_step, maze_wall_id }
	from "#core/maze";
import { carve_join_strays } from "./carve_tools.ts";

type t_room = readonly [x: number, y: number, wide: number, high: number];

/* Builds one wall: `cells` are the cells along one side of it and `side`
   the side of each that the wall is on. One of them is left as the gap. */
function wall_build(maze: t_maze, rng: t_rng, steps: t_carve_step[],
	line: readonly [cells: number[], side: number]): void
{
	const [cells, side] = line;
	const real = cells.filter((cell) => maze_is_free(maze, cell)
		&& maze_is_free(maze, maze_step(maze, cell, side)));
	const gap = real.length > 0 ? real[rng.below(real.length)] : -1;

	for (const cell of real)
	{
		if (cell === gap)
			continue;
		maze_shut(maze, cell, side);
		steps.push({ cell, wall: maze_wall_id(cell, side) });
	}
}

export function carve_division(request: t_maze_request): t_carving
{
	const maze = maze_open_grid(request);
	const rng = lib_rng_create(request.seed);
	const steps: t_carve_step[] = [{ cell: maze.entry, wall: -1 }];
	const rooms: t_room[] = [[0, 0, maze.width, maze.height]];

	while (rooms.length > 0)
	{
		const [x, y, wide, high] = rooms.pop()!;
		const cells: number[] = [];

		if (wide < 2 || high < 2)
			continue;
		/* 1. a tall room is cut across, a wide room is cut down */
		if (high > wide || (high === wide && rng.below(2) === 0))
		{
			const cut = 1 + rng.below(high - 1);

			for (let col = x; col < x + wide; col++)
				cells.push((y + cut - 1) * maze.width + col);
			wall_build(maze, rng, steps, [cells, SIDE_SOUTH]);
			rooms.push([x, y, wide, cut], [x, y + cut, wide, high - cut]);
			continue;
		}
		const cut = 1 + rng.below(wide - 1);

		for (let row = y; row < y + high; row++)
			cells.push(row * maze.width + x + cut - 1);
		wall_build(maze, rng, steps, [cells, SIDE_EAST]);
		rooms.push([x, y, cut, high], [x + cut, y, wide - cut, high]);
	}
	/* 2. a wall that ran into the 42 can leave a pocket with no gap: one
	   wall of each such pocket comes down again */
	const drawn = steps.length;

	carve_join_strays(maze, rng, steps);
	return { maze, steps, starts_open: true, mended_from: drawn };
}
