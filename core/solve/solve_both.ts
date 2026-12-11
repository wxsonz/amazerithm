/* core/solve/solve_both.ts: breadth-first from both ends at once. One flood
   starts on the entry, one on the exit, a ring each in turn; where they
   touch, the two halves make a shortest route. */

import type { t_maze, t_solving } from "#shared";
import { maze_ways } from "#core/maze";

const UNSEEN = -2;

type t_flood =
{
	/* per cell, the cell it was reached from; -1 for the start */
	readonly from: Int32Array;
	ring: number[];
};

/* The cells from the start of a flood to `cell`. */
function flood_path(flood: t_flood, cell: number): number[]
{
	const path: number[] = [];

	for (let at = cell; at !== -1; at = flood.from[at])
		path.push(at);
	return path.reverse();
}

/* Grows `flood` by one ring. Returns the first cell it reaches that the
   other flood has seen, or -1. */
function flood_grow(maze: t_maze, floods: readonly [t_flood, t_flood],
	looks: number[]): number
{
	const [flood, other] = floods;
	const next_ring: number[] = [];

	for (const here of flood.ring)
	{
		for (const next of maze_ways(maze, here))
		{
			if (flood.from[next] !== UNSEEN)
				continue;
			flood.from[next] = here;
			looks.push(next);
			if (other.from[next] !== UNSEEN)
				return next;
			next_ring.push(next);
		}
	}
	flood.ring = next_ring;
	return -1;
}

export function solve_both(maze: t_maze): t_solving
{
	const near: t_flood = { from: new Int32Array(maze.walls.length)
		.fill(UNSEEN), ring: [maze.entry] };
	const far: t_flood = { from: new Int32Array(maze.walls.length)
		.fill(UNSEEN), ring: [maze.exit] };
	const looks: number[] = [maze.entry];
	let turn = 0;

	near.from[maze.entry] = -1;
	if (maze.entry === maze.exit)
		return { looks, route: [maze.entry], walks: false };
	far.from[maze.exit] = -1;
	looks.push(maze.exit);
	/* a ring from one end, then a ring from the other, until they touch or
	   one of them has nowhere left to go */
	while (near.ring.length > 0 && far.ring.length > 0)
	{
		const met = flood_grow(maze, turn === 0 ? [near, far] : [far, near],
			looks);

		if (met !== -1)
			return { looks, route: [...flood_path(near, met),
				...flood_path(far, met).reverse().slice(1)], walks: false };
		turn = 1 - turn;
	}
	return { looks, route: [], walks: false };
}
