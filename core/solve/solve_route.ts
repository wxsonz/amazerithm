/* core/solve/solve_route.ts: turns "which cell reached which" into a route. */

import type { t_maze } from "#shared";

/* The cells from the entry to the exit, following `from` back from the exit.
   `from[cell]` is the cell that reached `cell`; the entry has -1. */
export function solve_route_back(maze: t_maze, from: Int32Array): number[]
{
	const route: number[] = [];

	for (let cell = maze.exit; cell !== -1; cell = from[cell])
		route.push(cell);
	return route.reverse();
}
