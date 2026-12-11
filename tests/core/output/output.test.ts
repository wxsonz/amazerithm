/* tests/core/output/output.test.ts: the behaviours of
   core/output/CONTRACT.md. */

import { test } from "node:test";
import assert from "node:assert/strict";
import type { t_maze } from "#shared";
import { carve_draw } from "#core/carve";
import {
	output_digit_words, output_path_check, output_read, output_text,
} from "#core/output";
import { solve_run, solve_shortest_steps } from "#core/solve";

function drawn(): t_maze
{
	return carve_draw("map.backtracker", {
		width: 20, height: 15, seed: 11, engraved: true, entry: 0, exit: 299,
	})!.maze;
}

function file_of(maze: t_maze): string
{
	return output_text(maze, solve_run("bot.breadth", maze, 0)!.route);
}

test("B1 one hex digit per cell, a row per line, every line ends", () =>
{
	const maze = drawn();
	const text = file_of(maze);
	const lines = text.split("\n");

	assert.ok(text.endsWith("\n"));
	assert.equal(lines.length, 15 + 4 + 1);
	assert.equal(lines[0].length, 20);
	assert.equal(parseInt(lines[0][0], 16), maze.walls[0]);
	assert.equal((parseInt(lines[0][0], 16) & 9), 9);
	assert.equal(lines[15], "");
	assert.equal(lines[16], "0,0");
	assert.equal(lines[17], "19,14");
	assert.match(lines[18], /^[NESW]+$/);
});

test("B2 written and read back, the maze and the path are the same", () =>
{
	const maze = drawn();
	const reading = output_read(file_of(maze).replace(/\n/g, "\r\n"));

	assert.equal(reading.refused, "");
	assert.deepEqual(reading.maze, maze);
	assert.equal(reading.path.length, solve_shortest_steps(maze));
	assert.deepEqual(output_read(file_of(maze).toLowerCase()).maze, maze);
});

test("B3 a file that is no maze is refused in words", () =>
{
	const good = file_of(drawn()).split("\n");
	const wide = `${"F".repeat(81)}\n\n0,0\n1,0\n`;

	for (const [text, words] of [
		["", /must start with the rows/],
		["hello\n\n0,0\n1,1\n", /not a hex digit/],
		[["9515", "D53", "", "0,0", "1,1", ""].join("\n"), /Row 2 has 3 cells/],
		[good.slice(0, 15).join("\n"), /an empty line, then the entry/],
		[[...good.slice(0, 16), "0,0", "20,3", ""].join("\n"), /exit line/],
		[[...good.slice(0, 16), "x", "1,1", ""].join("\n"), /entry line/],
		[wide, /shows up to 80 x 80/],
	] as const)
	{
		const reading = output_read(text);

		assert.equal(reading.maze, null);
		assert.match(reading.refused, words);
	}
});

test("B4 a path is held against the maze and the shortest", () =>
{
	const maze = drawn();
	const shortest = solve_shortest_steps(maze);
	const path = output_read(file_of(maze)).path;
	const first_wall = "NESW".split("").find(
		(_, side) => (maze.walls[0] & (1 << side)) !== 0)!;
	const back = { N: "S", S: "N", E: "W", W: "E" }[path[0]]!;

	assert.deepEqual(output_path_check(maze, path, shortest),
		{ fits: true, why: `the path is the shortest, ${shortest} steps` });
	assert.match(output_path_check(maze, first_wall, shortest).why,
		/step 1 of the path walks through a wall/);
	assert.match(output_path_check(maze, path.slice(0, 5), shortest).why,
		/does not end on the exit/);
	assert.match(output_path_check(maze, `${path}X`, shortest).why,
		/"X" in the path is not one of/);
	assert.match(output_path_check(maze, "", shortest).why, /no path line/);
	assert.match(output_path_check(maze, path[0] + back + path, shortest).why,
		/the path is 2 longer than the shortest/);
});

test("B5 a digit is read out as its closed walls", () =>
{
	assert.equal(output_digit_words("A"), "A = 1010: east, west closed");
	assert.equal(output_digit_words("3"), "3 = 0011: north, east closed");
	assert.equal(output_digit_words("0"), "0 = 0000: no wall closed");
	assert.equal(output_digit_words("F"), "F = 1111: all four walls closed");
	assert.equal(output_digit_words("z"), "");
});
