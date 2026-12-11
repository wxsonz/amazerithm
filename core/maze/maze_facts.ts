/* core/maze/maze_facts.ts: what can be counted on a maze: its dead ends and
   its open areas of three cells by three, which the subject forbids. */

import type { t_maze } from "#shared";
import { maze_exits, maze_is_free, maze_is_open } from "./maze_grid.ts";

const AREA = 3;

/* The free cells with exactly one open side. */
export function maze_dead_ends(maze: t_maze): number[]
{
	const cells: number[] = [];

	for (let cell = 0; cell < maze.walls.length; cell++)
	{
		if (maze_is_free(maze, cell) && maze_exits(maze, cell) === 1)
			cells.push(cell);
	}
	return cells;
}

/* Is the block of three by three whose top left cell is `corner` open all
   through: no wall between any two of its nine cells? */
function area_is_open(maze: t_maze, corner: number): boolean
{
	for (let row = 0; row < AREA; row++)
	{
		for (let col = 0; col < AREA; col++)
		{
			const cell = corner + row * maze.width + col;

			if (!maze_is_free(maze, cell)
				|| (col < AREA - 1 && !maze_is_open(maze, cell, 1))
				|| (row < AREA - 1 && !maze_is_open(maze, cell, 2)))
				return false;
		}
	}
	return true;
}

/* How many open areas of three cells by three the maze has. */
export function maze_open_areas(maze: t_maze): number
{
	let count = 0;

	for (let y = 0; y + AREA <= maze.height; y++)
	{
		for (let x = 0; x + AREA <= maze.width; x++)
		{
			if (area_is_open(maze, y * maze.width + x))
				count++;
		}
	}
	return count;
}
