/* tests/core/maze/maze.test.ts: the behaviours of core/maze/CONTRACT.md. */

import { test } from "node:test";
import assert from "node:assert/strict";
import type { t_maze_request } from "#shared";
import {
	maze_closed, maze_dead_ends, maze_engraving_cells, maze_exits,
	maze_is_open, maze_open, maze_open_areas, maze_open_grid, maze_shut,
	maze_step,
} from "#core/maze";

function request(width: number, height: number, engraved: boolean)
	: t_maze_request
{
	return {
		width, height, seed: 1, engraved, entry: 0,
		exit: width * height - 1,
	};
}

test("B1 a new maze has every wall closed", () =>
{
	const maze = maze_closed(request(6, 4, false));

	assert.equal(maze.walls.length, 24);
	assert.ok(maze.walls.every((wall) => wall === 15));
	assert.equal(maze_exits(maze, 7), 0);
});

test("B2 an opened wall is open from both sides", () =>
{
	const maze = maze_closed(request(6, 4, false));

	maze_open(maze, 7, 1);
	assert.ok(maze_is_open(maze, 7, 1));
	assert.ok(maze_is_open(maze, 8, 3));
	assert.equal(maze.walls[7], 15 - 2);
	assert.equal(maze.walls[8], 15 - 8);
});

test("B3 a step past the edge is -1", () =>
{
	const maze = maze_closed(request(6, 4, false));

	assert.equal(maze_step(maze, 0, 0), -1);
	assert.equal(maze_step(maze, 0, 3), -1);
	assert.equal(maze_step(maze, 5, 1), -1);
	assert.equal(maze_step(maze, 23, 2), -1);
	assert.equal(maze_step(maze, 7, 2), 13);
});

test("B4 the 42 sits where the subject's example file has it", () =>
{
	/* the F digits of the 25 x 20 example: rows 7 to 11 */
	const rows =
	[
		[9, 13, 14, 15], [9, 15], [9, 10, 11, 13, 14, 15], [11, 13],
		[11, 13, 14, 15],
	];
	const expected = rows.flatMap(
		(cols, row) => cols.map((col) => (7 + row) * 25 + col));
	const cells = maze_engraving_cells(25, 20);

	assert.deepEqual([...cells].sort((a, b) => a - b), expected);
	assert.equal(cells.length, 18);
	assert.ok(!cells.includes(10 * 25 + 12));
});

test("B5 a grid smaller than 9 x 7 gets no 42", () =>
{
	assert.deepEqual(maze_engraving_cells(8, 7), []);
	assert.deepEqual(maze_engraving_cells(9, 6), []);
	assert.equal(maze_engraving_cells(9, 7).length, 18);
	assert.ok(maze_closed(request(8, 7, true)).blocked.every((b) => b === 0));
});

test("B6 a wall shut again is closed from both sides; an open grid is open"
	+ " inside and closed at the border", () =>
{
	const maze = maze_open_grid(request(9, 7, true));

	assert.equal(maze.walls[0], 1 + 8);
	assert.equal(maze_exits(maze_open_grid(request(9, 7, false)), 10), 4);
	assert.ok(maze_engraving_cells(9, 7).every((cell) => maze.walls[cell] === 15));
	maze_shut(maze, 0, 1);
	assert.equal(maze_is_open(maze, 0, 1), false);
	assert.equal(maze_is_open(maze, 1, 3), false);
});

test("B7 open areas of three by three and dead ends are counted", () =>
{
	const open = maze_open_grid(request(4, 3, false));
	const closed = maze_closed(request(4, 3, false));

	assert.equal(maze_open_areas(open), 2);
	maze_shut(open, 5, 1);
	assert.equal(maze_open_areas(open), 0);
	assert.deepEqual(maze_dead_ends(closed), []);
	maze_open(closed, 0, 1);
	assert.deepEqual(maze_dead_ends(closed), [0, 1]);
});
