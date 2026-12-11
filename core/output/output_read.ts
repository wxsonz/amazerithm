/* core/output/output_read.ts: reads an output file back into a maze, and
   checks the path written in it. A file that can't be read is refused in
   words (FLOW-3). */

import type { t_maze } from "#shared";
import { FILE_SIDE_MAX } from "#shared";
import { maze_is_open, maze_step } from "#core/maze";

export type t_output_reading =
{
	/* null when the file is refused */
	readonly maze: t_maze | null;
	/* the path line of the file, as written */
	readonly path: string;
	/* why the file is refused; "" when it is read */
	readonly refused: string;
};

export type t_path_check =
{
	readonly fits: boolean;
	/* what is right or wrong with the path, in words */
	readonly why: string;
};

const ALL_CLOSED = 15;

function refuse(refused: string): t_output_reading
{
	return { maze: null, path: "", refused };
}

/* "x,y" as a cell, -1 when it is not two whole numbers inside the grid. */
function place_read(line: string, width: number, height: number): number
{
	const found = /^\s*(\d+)\s*,\s*(\d+)\s*$/.exec(line);
	const x = Number(found?.[1] ?? -1);
	const y = Number(found?.[2] ?? -1);

	if (found === null || x >= width || y >= height)
		return -1;
	return y * width + x;
}

/* Why these rows can't be a maze; "" when they can. */
function rows_fault(rows: readonly string[]): string
{
	const odd = rows.findIndex((row) => row.length !== rows[0].length);

	if (rows.length === 0 || rows[0].length === 0)
		return "The file must start with the rows of the maze, one hex digit"
			+ " per cell.";
	if (rows.some((row) => !/^[0-9a-fA-F]+$/.test(row)))
		return "A row holds something that is not a hex digit (0 to 9, A to"
			+ " F).";
	if (odd !== -1)
		return `Row ${odd + 1} has ${rows[odd].length} cells and the first`
			+ ` has ${rows[0].length}.`;
	if (rows.length > FILE_SIDE_MAX || rows[0].length > FILE_SIDE_MAX)
		return `This maze is ${rows[0].length} x ${rows.length}. The screen`
			+ ` shows up to ${FILE_SIDE_MAX} x ${FILE_SIDE_MAX}.`;
	return "";
}

export function output_read(text: string): t_output_reading
{
	const lines = text.replace(/\r/g, "").split("\n");
	const gap = lines.findIndex((line) => line.trim() === "");
	const rows = (gap === -1 ? lines : lines.slice(0, gap))
		.map((line) => line.trim());
	const after = gap === -1 ? [] : lines.slice(gap + 1);
	const fault = rows_fault(rows);
	const width = rows[0]?.length ?? 0;
	const walls = new Uint8Array(width * rows.length);
	let entry: number;
	let exit: number;

	/* 1. the rows */
	if (fault !== "")
		return refuse(fault);
	rows.forEach((row, y) =>
	{
		for (let x = 0; x < width; x++)
			walls[y * width + x] = parseInt(row[x], 16);
	});
	/* 2. the entry and the exit, after the empty line */
	if (after.length < 2)
		return refuse("After the rows the file needs an empty line, then the"
			+ " entry and the exit, each as x,y.");
	entry = place_read(after[0], width, rows.length);
	exit = place_read(after[1], width, rows.length);
	if (entry === -1 || exit === -1)
		return refuse(`The ${entry === -1 ? "entry" : "exit"} line must be`
			+ " x,y with both inside the maze.");
	/* 3. a cell with all four walls closed is a cell of the 42 */
	return {
		maze:
		{
			width, height: rows.length, walls,
			blocked: walls.map((wall) => (wall === ALL_CLOSED ? 1 : 0)),
			entry, exit,
		},
		path: (after[2] ?? "").trim(),
		refused: "",
	};
}

/* Holds the path line of a file against its maze: it must walk from the
   entry to the exit through open walls, in as few steps as can be done
   (`shortest`, -1 when the exit can't be reached). */
export function output_path_check(maze: t_maze, path: string,
	shortest: number): t_path_check
{
	let cell = maze.entry;

	if (path === "")
		return { fits: false, why: "the file has no path line" };
	for (let at = 0; at < path.length; at++)
	{
		const side = "NESW".indexOf(path[at].toUpperCase());

		if (side === -1)
			return { fits: false, why: `"${path[at]}" in the path is not one`
				+ " of N, E, S, W" };
		if (!maze_is_open(maze, cell, side)
			|| maze_step(maze, cell, side) === -1)
			return { fits: false, why: `step ${at + 1} of the path walks`
				+ " through a wall" };
		cell = maze_step(maze, cell, side);
	}
	if (cell !== maze.exit)
		return { fits: false, why: "the path does not end on the exit" };
	if (path.length > shortest)
		return { fits: false, why: `the path is ${path.length - shortest}`
			+ ` longer than the shortest (${shortest} steps)` };
	return { fits: true, why: `the path is the shortest, ${shortest} steps` };
}
