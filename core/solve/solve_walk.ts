/* core/solve/solve_walk.ts: the bots that walk the maze and can't see past
   the cell they stand in: a hand on the wall, Tremaux's marks, and the
   random mouse. Every cell they step on is a look. */

import type { t_maze, t_solving } from "#shared";
import { lib_rng_create } from "#lib";
import { maze_is_open, maze_step, maze_ways } from "#core/maze";
import { solve_trim } from "./solve_tools.ts";

/* the mouse gives up after this many steps */
const MOUSE_STEPS_MAX = 2500;
const SIDE_EAST = 1;

/* A hand on the wall: `turn` 3 keeps the left hand on it, 1 the right. At
   each cell the walker tries that hand's side first, then straight on, then
   the other side, then back. It is lost when it stands in a cell facing the
   way it has stood there before: from then on it only repeats itself. */
function solve_hand(maze: t_maze, turn: number): t_solving
{
	const stood = new Uint8Array(maze.walls.length * 4);
	const looks: number[] = [maze.entry];
	let cell = maze.entry;
	let facing = SIDE_EAST;

	while (cell !== maze.exit)
	{
		const tries = [turn, 0, 4 - turn, 2].map((by) => (facing + by) % 4);
		const side = tries.find((way) => maze_is_open(maze, cell, way));

		if (side === undefined || stood[cell * 4 + side] === 1)
			return { looks, route: [], walks: true };
		stood[cell * 4 + side] = 1;
		facing = side;
		cell = maze_step(maze, cell, side);
		looks.push(cell);
	}
	return { looks, route: solve_trim(looks), walks: true };
}

export function solve_hand_left(maze: t_maze): t_solving
{
	return solve_hand(maze, 3);
}

export function solve_hand_right(maze: t_maze): t_solving
{
	return solve_hand(maze, 1);
}

/* Tremaux: mark every cell entered; at a junction take any way not marked;
   with none left, walk back the way you came. The walker's own steps back
   count: it has to make them. */
export function solve_tremaux(maze: t_maze, seed: number): t_solving
{
	const rng = lib_rng_create(seed);
	const marked = new Uint8Array(maze.walls.length);
	const trail: number[] = [maze.entry];
	const looks: number[] = [maze.entry];

	marked[maze.entry] = 1;
	while (trail.length > 0)
	{
		const here = trail[trail.length - 1];
		const fresh = maze_ways(maze, here).filter((way) => marked[way] === 0);

		if (here === maze.exit)
			return { looks, route: trail, walks: true };
		if (fresh.length === 0)
		{
			trail.pop();
			if (trail.length > 0)
				looks.push(trail[trail.length - 1]);
			continue;
		}
		const next = fresh[rng.below(fresh.length)];

		marked[next] = 1;
		trail.push(next);
		looks.push(next);
	}
	return { looks, route: [], walks: true };
}

/* The random mouse: walk on; at every junction roll a die; turn back only
   in a dead end. It remembers nothing. */
export function solve_mouse(maze: t_maze, seed: number): t_solving
{
	const rng = lib_rng_create(seed);
	const looks: number[] = [maze.entry];
	let cell = maze.entry;
	let came_from = -1;

	while (cell !== maze.exit && looks.length <= MOUSE_STEPS_MAX)
	{
		const ways = maze_ways(maze, cell);
		const onward = ways.filter((way) => way !== came_from);
		const choice = onward.length > 0 ? onward : ways;

		if (choice.length === 0)
			break;
		came_from = cell;
		cell = choice[rng.below(choice.length)];
		looks.push(cell);
	}
	return {
		looks, walks: true,
		route: cell === maze.exit ? solve_trim(looks) : [],
	};
}
