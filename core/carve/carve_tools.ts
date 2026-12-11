/* core/carve/carve_tools.ts: what several methods share: the sides of a cell
   that lead somewhere, groups of joined cells, and the pass that joins
   regions a method left cut off. */

import type { t_carve_step, t_maze } from "#shared";
import type { t_rng } from "#lib";
import {
	maze_is_free, maze_is_open, maze_open, maze_step, maze_wall_id,
} from "#core/maze";

/* The sides of `cell` whose neighbour is a free cell that `wanted` accepts. */
export function carve_sides(maze: t_maze, cell: number,
	wanted: (next: number) => boolean): number[]
{
	const sides: number[] = [];

	for (let side = 0; side < 4; side++)
	{
		const next = maze_step(maze, cell, side);

		if (maze_is_free(maze, next) && wanted(next))
			sides.push(side);
	}
	return sides;
}

/* Groups of joined cells (union-find): every cell starts alone. */
export function carve_groups(count: number): Int32Array
{
	return new Int32Array(count).map((_, cell) => cell);
}

function group_of(groups: Int32Array, cell: number): number
{
	let top = cell;

	while (groups[top] !== top)
		top = groups[top];
	while (groups[cell] !== top)
	{
		const next = groups[cell];

		groups[cell] = top;
		cell = next;
	}
	return top;
}

export function carve_same_group(groups: Int32Array, one: number,
	other: number): boolean
{
	return group_of(groups, one) === group_of(groups, other);
}

export function carve_join_groups(groups: Int32Array, one: number,
	other: number): void
{
	groups[group_of(groups, one)] = group_of(groups, other);
}

/* Marks every cell that can be walked to from `from`. */
function reach_mark(maze: t_maze, reached: Uint8Array, from: number): void
{
	const queue = [from];

	reached[from] = 1;
	for (let head = 0; head < queue.length; head++)
	{
		for (let side = 0; side < 4; side++)
		{
			const next = maze_step(maze, queue[head], side);

			if (maze_is_open(maze, queue[head], side) && reached[next] === 0)
			{
				reached[next] = 1;
				queue.push(next);
			}
		}
	}
}

/* Joins every region that can't be walked to from the entry, one opened
   wall each, so no loop is made. The 42 is what cuts such regions off in
   the methods that only ever look one way. */
export function carve_join_strays(maze: t_maze, rng: t_rng,
	steps: t_carve_step[]): void
{
	const reached = new Uint8Array(maze.walls.length);

	reach_mark(maze, reached, maze.entry);
	for (;;)
	{
		const rim: number[] = [];
		let wall: number;

		/* 1. every closed wall between the reached part and the rest */
		for (let cell = 0; cell < maze.walls.length; cell++)
		{
			if (reached[cell] === 0)
				continue;
			for (const side of carve_sides(maze, cell,
				(next) => reached[next] === 0))
				rim.push(maze_wall_id(cell, side));
		}
		if (rim.length === 0)
			return;
		/* 2. one of them comes down, and what is behind it is reached */
		wall = rim[rng.below(rim.length)];
		maze_open(maze, Math.floor(wall / 4), wall % 4);
		steps.push({
			cell: maze_step(maze, Math.floor(wall / 4), wall % 4), wall,
		});
		reach_mark(maze, reached, Math.floor(wall / 4));
	}
}
