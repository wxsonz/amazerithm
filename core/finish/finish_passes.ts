/* core/finish/finish_passes.ts: the passes that open more walls of a drawn
   maze, to turn a perfect maze into the board with loops that the subject
   asks for when PERFECT is off. No pass ever leaves an open area of three
   cells by three. */

import type { t_carve_step, t_maze } from "#shared";
import { lib_rng_shuffle, type t_rng } from "#lib";
import {
	maze_dead_ends, maze_exits, maze_is_free, maze_is_open, maze_open,
	maze_open_areas, maze_shut, maze_step, maze_wall_id,
} from "#core/maze";

/* a wall for every this many free cells */
const HOLES_PER_CELLS = 25;
const HOLES_MIN = 2;

/* What a pass works with: the maze it may write, its dice, its steps. */
export type t_finishing =
{
	readonly maze: t_maze;
	readonly rng: t_rng;
	readonly steps: t_carve_step[];
};

/* Opens the wall on `side` of `cell` unless that would make an open area.
   Says whether it did. */
function open_if_allowed(job: t_finishing, cell: number, side: number)
	: boolean
{
	maze_open(job.maze, cell, side);
	if (maze_open_areas(job.maze) > 0)
	{
		maze_shut(job.maze, cell, side);
		return false;
	}
	job.steps.push({
		cell: maze_step(job.maze, cell, side),
		wall: maze_wall_id(cell, side),
	});
	return true;
}

/* The closed sides of `cell` with a free cell behind them. */
function closed_sides(maze: t_maze, cell: number): number[]
{
	return [0, 1, 2, 3].filter((side) => !maze_is_open(maze, cell, side)
		&& maze_is_free(maze, maze_step(maze, cell, side)));
}

/* Braid: every dead end gets a second way out. A wall to another dead end
   is taken first, since it removes two at once. */
export function finish_braid(job: t_finishing): void
{
	const { maze, rng } = job;

	for (const cell of lib_rng_shuffle(rng, maze_dead_ends(maze)))
	{
		const sides = lib_rng_shuffle(rng, closed_sides(maze, cell));

		if (maze_exits(maze, cell) !== 1)
			continue;
		/* fewest ways first: a neighbour with one way is a dead end too */
		sides.sort((one, other) => maze_exits(maze, maze_step(maze, cell, one))
			- maze_exits(maze, maze_step(maze, cell, other)));
		for (const side of sides)
		{
			if (open_if_allowed(job, cell, side))
				break;
		}
	}
}

/* Random holes: a handful of walls, anywhere, come down. */
export function finish_holes(job: t_finishing): void
{
	const { maze, rng } = job;
	const walls: number[] = [];
	let free = 0;
	let left: number;

	for (let cell = 0; cell < maze.walls.length; cell++)
	{
		if (!maze_is_free(maze, cell))
			continue;
		free++;
		for (const side of closed_sides(maze, cell))
		{
			if (side === 1 || side === 2)
				walls.push(maze_wall_id(cell, side));
		}
	}
	left = Math.max(HOLES_MIN, Math.round(free / HOLES_PER_CELLS));
	for (const wall of lib_rng_shuffle(rng, walls))
	{
		if (left > 0 && open_if_allowed(job, Math.floor(wall / 4), wall % 4))
			left--;
	}
}
