/* core/solve/solve_fill.ts: dead-end filling. Every dead end is filled in,
   and then the cell before it if that became one, until no dead end is left.
   What stays open is every way that leads somewhere: in a perfect maze, the
   one route. */

import type { t_maze, t_solving } from "#shared";
import { maze_exits, maze_is_free, maze_ways } from "#core/maze";

/* The cells in the order they are filled. `filled` is written. */
function fill(maze: t_maze, filled: Uint8Array): number[]
{
	const ways = new Uint8Array(maze.walls.length);
	const queue: number[] = [];

	for (let cell = 0; cell < maze.walls.length; cell++)
	{
		ways[cell] = maze_exits(maze, cell);
		if (maze_is_free(maze, cell) && ways[cell] === 1)
			queue.push(cell);
	}
	for (let head = 0; head < queue.length; head++)
	{
		const cell = queue[head];

		if (cell === maze.entry || cell === maze.exit)
		{
			queue.splice(head--, 1);
			continue;
		}
		filled[cell] = 1;
		for (const next of maze_ways(maze, cell))
		{
			if (filled[next] === 0 && --ways[next] === 1)
				queue.push(next);
		}
	}
	return queue;
}

export function solve_fill(maze: t_maze): t_solving
{
	const filled = new Uint8Array(maze.walls.length);
	const looks = [maze.entry, ...fill(maze, filled)];
	const seen = new Uint8Array(maze.walls.length);
	const trail: number[] = [maze.entry];

	/* what is left is walked from the entry, first open way first. With no
	   loops there is only one way to walk it. */
	seen[maze.entry] = 1;
	while (trail.length > 0)
	{
		const here = trail[trail.length - 1];
		const next = maze_ways(maze, here).find(
			(way) => seen[way] === 0 && filled[way] === 0);

		if (here === maze.exit)
			return { looks, route: trail, walks: false };
		if (next === undefined)
		{
			trail.pop();
			continue;
		}
		seen[next] = 1;
		trail.push(next);
	}
	return { looks, route: [], walks: false };
}
