/* core/solve/solve_depth.ts: depth-first search. It follows one corridor as
   far as it goes, then comes back for the next turn. Written with a list as
   the trail, not recursion. */

import type { t_maze, t_solving } from "#shared";
import { maze_ways } from "#core/maze";

export function solve_depth(maze: t_maze): t_solving
{
	const seen = new Uint8Array(maze.walls.length);
	const trail: number[] = [maze.entry];
	const looks: number[] = [maze.entry];

	seen[maze.entry] = 1;
	while (trail.length > 0)
	{
		const here = trail[trail.length - 1];
		let next = -1;

		/* 1. on the exit: the trail is the route */
		if (here === maze.exit)
			return { looks, route: trail, walks: false };
		/* 2. the first open side that leads somewhere new */
		for (const way of maze_ways(maze, here))
		{
			if (seen[way] === 0)
			{
				next = way;
				break;
			}
		}
		/* 3. nothing new here: one step back */
		if (next === -1)
		{
			trail.pop();
			continue;
		}
		seen[next] = 1;
		trail.push(next);
		looks.push(next);
	}
	return { looks, route: [], walks: false };
}
