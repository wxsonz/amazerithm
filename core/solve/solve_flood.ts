/* core/solve/solve_flood.ts: the distance map. Every cell gets its number of
   steps to the exit, flooding out from the exit; then the route is walked
   downhill from the entry. The whole maze is numbered before one step is
   taken. */

import type { t_maze, t_solving } from "#shared";
import { maze_ways } from "#core/maze";

export function solve_flood(maze: t_maze): t_solving
{
	const far = new Int32Array(maze.walls.length).fill(-1);
	const queue: number[] = [maze.exit];
	const route: number[] = [];

	/* 1. number every cell that can be reached from the exit */
	far[maze.exit] = 0;
	for (let head = 0; head < queue.length; head++)
	{
		for (const next of maze_ways(maze, queue[head]))
		{
			if (far[next] !== -1)
				continue;
			far[next] = far[queue[head]] + 1;
			queue.push(next);
		}
	}
	if (far[maze.entry] === -1)
		return { looks: queue, route, walks: false };
	/* 2. from the entry, always step to a cell one closer */
	for (let cell = maze.entry; cell !== maze.exit;
		cell = maze_ways(maze, cell).find((way) => far[way] === far[cell] - 1)!)
		route.push(cell);
	route.push(maze.exit);
	return { looks: queue, route, walks: false };
}
