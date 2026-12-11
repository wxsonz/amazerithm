/* core/output/output_text.ts: a maze as the output file the subject asks
   for: one hex digit per cell, a row per line, then an empty line, the
   entry, the exit and the path as N, E, S, W. */

import type { t_maze } from "#shared";
import { maze_step } from "#core/maze";

const HEX = "0123456789ABCDEF";
const LETTERS = "NESW";

function place(maze: t_maze, cell: number): string
{
	return `${cell % maze.width},${Math.floor(cell / maze.width)}`;
}

/* A route of cells as one letter per step. */
function route_letters(maze: t_maze, route: readonly number[]): string
{
	let letters = "";

	for (let at = 0; at + 1 < route.length; at++)
	{
		letters += LETTERS[[0, 1, 2, 3].find(
			(side) => maze_step(maze, route[at], side) === route[at + 1]) ?? 0];
	}
	return letters;
}

/* The lines of the file, without their line ends: the rows, an empty line,
   the entry, the exit, the path. */
export function output_lines(maze: t_maze, route: readonly number[])
	: string[]
{
	const lines: string[] = [];

	for (let y = 0; y < maze.height; y++)
	{
		let row = "";

		for (let x = 0; x < maze.width; x++)
			row += HEX[maze.walls[y * maze.width + x]];
		lines.push(row);
	}
	lines.push("", place(maze, maze.entry), place(maze, maze.exit),
		route_letters(maze, route));
	return lines;
}

/* The whole file: every line ends with a line feed. */
export function output_text(maze: t_maze, route: readonly number[]): string
{
	return output_lines(maze, route).map((line) => `${line}\n`).join("");
}

/* One hex digit read out: which of the four walls it closes. */
export function output_digit_words(digit: string): string
{
	const walls = parseInt(digit, 16);
	const closed = ["north", "east", "south", "west"].filter(
		(_, side) => (walls & (1 << side)) !== 0);

	if (Number.isNaN(walls) || digit.length !== 1)
		return "";
	if (closed.length === 0)
		return `${digit} = 0000: no wall closed`;
	if (closed.length === 4)
		return `${digit} = 1111: all four walls closed`;
	return `${digit} = ${walls.toString(2).padStart(4, "0")}: `
		+ `${closed.join(", ")} closed`;
}
