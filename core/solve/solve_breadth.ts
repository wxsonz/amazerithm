/* core/solve/solve_breadth.ts: breadth-first search. It floods out from the
   entry ring by ring, so the first way it finds to a cell is a shortest one. */

import type { t_maze, t_solving } from "#shared";
import { maze_ways } from "#core/maze";
import { solve_route_back } from "./solve_route.ts";

export function solve_breadth(maze: t_maze): t_solving
{
	const from = new Int32Array(maze.walls.length).fill(-1);
	const seen = new Uint8Array(maze.walls.length);
	const queue: number[] = [maze.entry];
	const looks: number[] = [maze.entry];

	seen[maze.entry] = 1;
	/* 1. take the oldest cell, look through its open sides */
	for (let head = 0; head < queue.length; head++)
	{
		const here = queue[head];

		for (const next of maze_ways(maze, here))
		{
			if (seen[next] === 1)
				continue;
			seen[next] = 1;
			from[next] = here;
			looks.push(next);
			/* 2. the exit is seen: its distance can't get shorter */
			if (next === maze.exit)
				return { looks, route: solve_route_back(maze, from), walks: false };
			queue.push(next);
		}
	}
	return {
		looks, walks: false,
		route: maze.entry === maze.exit ? [maze.entry] : [],
	};
}
