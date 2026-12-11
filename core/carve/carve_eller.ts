/* core/carve/carve_eller.ts: Eller's method. One row at a time: neighbours
   of different groups are joined by a coin, then every group sends at least
   one cell down. It only needs to remember one row, so a maze of any height
   fits in the memory of one line. */

import type { t_carve_step, t_carving, t_maze, t_maze_request }
	from "#shared";
import { SIDE_EAST, SIDE_SOUTH } from "#shared";
import { lib_rng_create, lib_rng_shuffle, type t_rng } from "#lib";
import { maze_closed, maze_is_free, maze_open, maze_step, maze_wall_id }
	from "#core/maze";
import {
	carve_groups, carve_join_groups, carve_join_strays, carve_same_group,
} from "./carve_tools.ts";

type t_row =
{
	readonly maze: t_maze;
	readonly rng: t_rng;
	readonly groups: Int32Array;
	readonly steps: t_carve_step[];
};

/* Opens the wall on `side` of `cell` and joins the two groups. */
function link(row: t_row, cell: number, side: number): void
{
	const next = maze_step(row.maze, cell, side);

	maze_open(row.maze, cell, side);
	carve_join_groups(row.groups, cell, next);
	row.steps.push({ cell: next, wall: maze_wall_id(cell, side) });
}

/* Every group of the row sends one cell or more down to the next row. */
function row_descend(row: t_row, first: number): void
{
	const left: number[] = [];

	for (let cell = first; cell < first + row.maze.width; cell++)
	{
		if (maze_is_free(row.maze, cell) && maze_is_free(row.maze,
			maze_step(row.maze, cell, SIDE_SOUTH)))
			left.push(cell);
	}
	lib_rng_shuffle(row.rng, left);
	while (left.length > 0)
	{
		const head = left[0];
		const group = left.filter(
			(cell) => carve_same_group(row.groups, cell, head));
		const count = 1 + row.rng.below(Math.ceil(group.length / 2));

		for (const cell of group.slice(0, count))
			link(row, cell, SIDE_SOUTH);
		for (const cell of group)
			left.splice(left.indexOf(cell), 1);
	}
}

export function carve_eller(request: t_maze_request): t_carving
{
	const maze = maze_closed(request);
	const row: t_row =
	{
		maze, rng: lib_rng_create(request.seed),
		groups: carve_groups(maze.walls.length),
		steps: [{ cell: maze.entry, wall: -1 }],
	};

	for (let first = 0; first < maze.walls.length; first += maze.width)
	{
		const is_last = first + maze.width >= maze.walls.length;

		/* 1. along the row: join neighbours of different groups, by a coin;
		   on the last row, always */
		for (let cell = first; cell < first + maze.width - 1; cell++)
		{
			if (maze_is_free(maze, cell) && maze_is_free(maze, cell + 1)
				&& !carve_same_group(row.groups, cell, cell + 1)
				&& (is_last || row.rng.below(2) === 0))
				link(row, cell, SIDE_EAST);
		}
		/* 2. down: at least one way from every group */
		if (!is_last)
			row_descend(row, first);
	}
	/* 3. a group that sat on top of the 42 had no way down */
	const drawn = row.steps.length;

	carve_join_strays(maze, row.rng, row.steps);
	return { maze, steps: row.steps, starts_open: false,
		mended_from: drawn };
}
