/* core/judge/judge_facts.ts: measures a maze against the rules of the
   A-Maze-ing subject. Facts only; the words are in judge_words.ts. */

import type { t_maze } from "#shared";
import {
	maze_dead_ends, maze_engraving_cells, maze_engraving_fits, maze_exits,
	maze_is_free, maze_is_open, maze_open_areas, maze_step, maze_ways,
} from "#core/maze";

export type t_judging =
{
	/* cells that are not part of the 42 */
	readonly free: number;
	/* free cells that can't be walked to from the entry */
	readonly cut_off: number;
	/* cells with one open side that a wall could be opened for */
	readonly dead_ends: number;
	/* cells with one open side that the 42 closes in on the other three:
	   the subject does not count them */
	readonly dead_ends_42: number;
	/* ways round: walls that could go back up without cutting a cell off */
	readonly loops: number;
	/* open areas of three cells by three */
	readonly open_areas: number;
	/* the closed cells spell the 42 of the subject's example, wherever it
	   is put */
	readonly has_42: boolean;
	/* cells with all four walls closed */
	readonly closed_cells: number;
	/* the grid is big enough to take the 42 */
	readonly fits_42: boolean;
	readonly border_closed: boolean;
	/* both cells beside every wall say the same about it */
	readonly coherent: boolean;
	/* entry and exit are two different free cells of the grid */
	readonly ends_ok: boolean;
	/* the four corners and the centre are free cells */
	readonly corners_open: boolean;
};

const SIDE_BIT = [1, 2, 4, 8];
const SIDE_BACK = [2, 3, 0, 1];

/* How many free cells can be walked to from `from`. */
function reach_count(maze: t_maze, from: number): number
{
	const seen = new Uint8Array(maze.walls.length);
	const queue = [from];

	seen[from] = 1;
	for (let head = 0; head < queue.length; head++)
	{
		for (const next of maze_ways(maze, queue[head]))
		{
			if (next >= 0 && seen[next] === 0)
			{
				seen[next] = 1;
				queue.push(next);
			}
		}
	}
	return queue.length;
}

/* Has `cell` a closed wall with a free cell behind it? */
function could_open(maze: t_maze, cell: number): boolean
{
	return [0, 1, 2, 3].some((side) => !maze_is_open(maze, cell, side)
		&& maze_is_free(maze, maze_step(maze, cell, side)));
}

/* Border closed, and both sides of every wall agreeing. */
function walls_check(maze: t_maze): readonly [border: boolean, same: boolean]
{
	let border = true;
	let same = true;

	for (let cell = 0; cell < maze.walls.length; cell++)
	{
		for (let side = 0; side < 4; side++)
		{
			const next = maze_step(maze, cell, side);
			const closed = (maze.walls[cell] & SIDE_BIT[side]) !== 0;

			if (next === -1)
				border = border && closed;
			else
				same = same && closed
					=== ((maze.walls[next] & SIDE_BIT[SIDE_BACK[side]]) !== 0);
		}
	}
	return [border, same];
}

/* Cells as "x,y" pairs counted from the top left of the cells themselves,
   so a shape can be compared wherever it sits. */
function shape_of(cells: readonly number[], width: number): string
{
	const left = Math.min(...cells.map((cell) => cell % width));
	const top = Math.min(...cells.map((cell) => Math.floor(cell / width)));

	return cells.map((cell) => `${(cell % width) - left},`
		+ `${Math.floor(cell / width) - top}`).sort().join(" ");
}

function has_42(maze: t_maze): boolean
{
	const wanted = maze_engraving_cells(Math.max(maze.width, 9),
		Math.max(maze.height, 7));
	const closed: number[] = [];

	maze.blocked.forEach((blocked, cell) =>
	{
		if (blocked === 1)
			closed.push(cell);
	});
	return closed.length > 0 && shape_of(closed, maze.width)
		=== shape_of(wanted, Math.max(maze.width, 9));
}

/* The parts of the maze, each one a set of cells joined by open walls. */
function parts_count(maze: t_maze): number
{
	const seen = new Uint8Array(maze.walls.length);
	let parts = 0;

	for (let cell = 0; cell < maze.walls.length; cell++)
	{
		const queue = [cell];

		if (!maze_is_free(maze, cell) || seen[cell] === 1)
			continue;
		parts++;
		seen[cell] = 1;
		for (let head = 0; head < queue.length; head++)
		{
			for (const next of maze_ways(maze, queue[head]))
			{
				if (next >= 0 && seen[next] === 0)
				{
					seen[next] = 1;
					queue.push(next);
				}
			}
		}
	}
	return parts;
}

export function judge_maze(maze: t_maze): t_judging
{
	const { width, height } = maze;
	const [border_closed, coherent] = walls_check(maze);
	const special = [0, width - 1, (height - 1) * width, width * height - 1,
		Math.floor(height / 2) * width + Math.floor(width / 2)];
	const ends_ok = maze.entry !== maze.exit
		&& [maze.entry, maze.exit].every((cell) => cell >= 0
			&& cell < maze.walls.length && maze_is_free(maze, cell));
	const dead_ends = maze_dead_ends(maze);
	const real = dead_ends.filter((cell) => could_open(maze, cell)).length;
	let free = 0;
	let openings = 0;

	for (let cell = 0; cell < maze.walls.length; cell++)
	{
		if (!maze_is_free(maze, cell))
			continue;
		free++;
		for (let side = 0; side < 4; side++)
		{
			if (maze_is_open(maze, cell, side)
				&& maze_step(maze, cell, side) !== -1)
				openings++;
		}
	}
	return {
		free,
		cut_off: ends_ok ? free - reach_count(maze, maze.entry) : free,
		dead_ends: real,
		dead_ends_42: dead_ends.length - real,
		loops: openings / 2 - free + parts_count(maze),
		open_areas: maze_open_areas(maze),
		has_42: has_42(maze),
		closed_cells: maze.walls.length - free,
		fits_42: maze_engraving_fits(width, height),
		border_closed, coherent, ends_ok,
		corners_open: special.every((cell) => maze_is_free(maze, cell)
			&& maze_exits(maze, cell) > 0),
	};
}
