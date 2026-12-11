/* core/solve/solve_tools.ts: what several bots share: a list that always
   gives its cheapest item first, the straight-line guess of how far the exit
   is, and cutting the detours out of a walk. */

import type { t_maze } from "#shared";

/* A list of cells with a cost each; `take` removes the cheapest. Of two
   that cost the same, the one put in first goes first. */
export type t_heap =
{
	readonly put: (cell: number, cost: number) => void;
	readonly take: () => number;
	readonly size: () => number;
};

export function solve_heap(): t_heap
{
	const items: (readonly [cost: number, order: number, cell: number])[] = [];
	let order = 0;

	function before(one: number, other: number): boolean
	{
		return items[one][0] < items[other][0]
			|| (items[one][0] === items[other][0]
				&& items[one][1] < items[other][1]);
	}

	function swap(one: number, other: number): void
	{
		const held = items[one];

		items[one] = items[other];
		items[other] = held;
	}

	function put(cell: number, cost: number): void
	{
		let at = items.length;

		items.push([cost, order++, cell]);
		while (at > 0 && before(at, (at - 1) >> 1))
		{
			swap(at, (at - 1) >> 1);
			at = (at - 1) >> 1;
		}
	}

	function take(): number
	{
		const top = items[0][2];
		const last = items.pop()!;
		let at = 0;

		if (items.length === 0)
			return top;
		items[0] = last;
		for (;;)
		{
			let least = at;

			for (const child of [at * 2 + 1, at * 2 + 2])
			{
				if (child < items.length && before(child, least))
					least = child;
			}
			if (least === at)
				return top;
			swap(at, least);
			at = least;
		}
	}
	return { put, take, size: () => items.length };
}

/* Steps from `cell` to the exit if no wall stood in the way. */
export function solve_guess(maze: t_maze, cell: number): number
{
	return Math.abs((cell % maze.width) - (maze.exit % maze.width))
		+ Math.abs(Math.floor(cell / maze.width)
			- Math.floor(maze.exit / maze.width));
}

/* A walk with every detour cut out: when the walk comes back to a cell,
   what it did in between is dropped. */
export function solve_trim(walk: readonly number[]): number[]
{
	const route: number[] = [];
	const place = new Map<number, number>();

	for (const cell of walk)
	{
		const before = place.get(cell);

		if (before !== undefined)
		{
			for (const dropped of route.splice(before + 1))
				place.delete(dropped);
			continue;
		}
		place.set(cell, route.length);
		route.push(cell);
	}
	return route;
}
