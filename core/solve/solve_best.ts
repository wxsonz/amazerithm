/* core/solve/solve_best.ts: the three bots that always take the most
   promising cell next and differ only in what "promising" means: Dijkstra
   (fewest steps from the entry), A* (steps so far plus the guess of what is
   left), greedy best-first (the guess alone). */

import type { t_maze, t_solving } from "#shared";
import { maze_ways } from "#core/maze";
import { solve_route_back } from "./solve_route.ts";
import { solve_guess, solve_heap } from "./solve_tools.ts";

/* What a cell costs in the list, from its steps so far and its guess. */
type t_cost_fn = (steps: number, guess: number) => number;

function solve_best(maze: t_maze, cost: t_cost_fn): t_solving
{
	const from = new Int32Array(maze.walls.length).fill(-1);
	const steps = new Int32Array(maze.walls.length).fill(-1);
	const done = new Uint8Array(maze.walls.length);
	const open = solve_heap();
	const looks: number[] = [];

	steps[maze.entry] = 0;
	open.put(maze.entry, cost(0, solve_guess(maze, maze.entry)));
	while (open.size() > 0)
	{
		const here = open.take();

		/* 1. a cell is looked at once, the first time it comes out */
		if (done[here] === 1)
			continue;
		done[here] = 1;
		looks.push(here);
		if (here === maze.exit)
			return { looks, route: solve_route_back(maze, from), walks: false };
		/* 2. its neighbours go in the list when this way to them is the
		   first, or shorter than the one known */
		for (const next of maze_ways(maze, here))
		{
			if (steps[next] !== -1 && steps[next] <= steps[here] + 1)
				continue;
			steps[next] = steps[here] + 1;
			from[next] = here;
			open.put(next, cost(steps[next], solve_guess(maze, next)));
		}
	}
	return { looks, route: [], walks: false };
}

export function solve_dijkstra(maze: t_maze): t_solving
{
	return solve_best(maze, (steps) => steps);
}

/* Of two cells with the same total, the one further along goes first: the
   total is weighted so that steps so far break the tie. */
export function solve_astar(maze: t_maze): t_solving
{
	const cells = maze.walls.length;

	return solve_best(maze,
		(steps, guess) => (steps + guess) * cells - steps);
}

/* Greedy never asks how far it has come, so a way to a cell is kept as
   first found: the cost ignores the steps. */
export function solve_greedy(maze: t_maze): t_solving
{
	const from = new Int32Array(maze.walls.length).fill(-1);
	const seen = new Uint8Array(maze.walls.length);
	const open = solve_heap();
	const looks: number[] = [];

	seen[maze.entry] = 1;
	open.put(maze.entry, solve_guess(maze, maze.entry));
	while (open.size() > 0)
	{
		const here = open.take();

		looks.push(here);
		if (here === maze.exit)
			return { looks, route: solve_route_back(maze, from), walks: false };
		for (const next of maze_ways(maze, here))
		{
			if (seen[next] === 1)
				continue;
			seen[next] = 1;
			from[next] = here;
			open.put(next, solve_guess(maze, next));
		}
	}
	return { looks, route: [], walks: false };
}
