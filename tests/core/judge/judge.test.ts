/* tests/core/judge/judge.test.ts: the behaviours of core/judge/CONTRACT.md. */

import { test } from "node:test";
import assert from "node:assert/strict";
import type { t_maze } from "#shared";
import { carve_draw } from "#core/carve";
import { finish_apply } from "#core/finish";
import { judge_board, judge_maze, judge_perfect } from "#core/judge";
import { maze_open, maze_open_grid, maze_shut } from "#core/maze";

function drawn(size: readonly [number, number], engraved: boolean): t_maze
{
	return carve_draw("map.backtracker", {
		width: size[0], height: size[1], seed: 3, engraved, entry: 0,
		exit: size[0] * size[1] - 1,
	})!.maze;
}

test("B1 a perfect maze with the 42 fits PERFECT=True and fails the other"
	+ " mode", () =>
{
	const judging = judge_maze(drawn([20, 15], true));

	assert.deepEqual(judge_perfect(judging),
		{ fits: true, why: "one path between any two cells" });
	assert.equal(judge_board(judging).fits, false);
	assert.match(judge_board(judging).why, /^no loop, \d+ dead ends$/);
});

test("B2 a missing 42 is named, unless the maze is too small for one", () =>
{
	const big = judge_maze(drawn([20, 15], false));
	const small = judge_maze(drawn([8, 6], false));

	assert.deepEqual(judge_perfect(big), { fits: false, why: "no 42" });
	assert.match(judge_board(big).why, /^no 42, no loop/);
	assert.equal(judge_perfect(small).fits, true);
});

test("B3 loops and no dead end fit PERFECT=False with the bonus named", () =>
{
	const carving = carve_draw("map.backtracker", {
		width: 20, height: 15, seed: 3, engraved: true, entry: 0, exit: 299,
	})!;
	const judging = judge_maze(finish_apply("chip.braid", carving, 3)!.maze);

	assert.equal(judging.dead_ends, 0);
	assert.deepEqual(judge_board(judging), {
		fits: true, why: "loops and no dead end at all: the bonus",
	});
	assert.equal(judge_perfect(judging).fits, false);
	assert.match(judge_perfect(judging).why, /^\d+ loops$/);
});

test("B4 every other fault is named in both verdicts", () =>
{
	const cut = drawn([20, 15], true);
	const open = maze_open_grid({
		width: 20, height: 15, seed: 1, engraved: true, entry: 0, exit: 299,
	});
	const gap = drawn([20, 15], true);
	const odd = drawn([20, 15], true);
	const same = { ...drawn([20, 15], true), exit: 0 };

	maze_shut(cut, 299, cut.walls[299] === 14 ? 0 : 3);
	gap.walls[5] &= ~1;
	odd.walls[21] ^= 2;
	for (const [maze, fault] of [[cut, /1 cell is cut off/],
		[open, /an open area of 3 x 3/], [gap, /the border has a gap/],
		[odd, /neighbours disagree about a wall/],
		[same, /entry or exit is misplaced/]] as const)
	{
		assert.match(judge_perfect(judge_maze(maze)).why, fault);
		assert.match(judge_board(judge_maze(maze)).why, fault);
	}
});

test("B5 a perfect maze has no loop; each wall opened adds one", () =>
{
	const maze = drawn([20, 15], true);
	let added = 0;

	assert.equal(judge_maze(maze).loops, 0);
	for (const cell of [0, 45, 150, 222])
	{
		if ((maze.walls[cell] & 2) !== 0 && maze.blocked[cell + 1] === 0
			&& maze.blocked[cell] === 0)
		{
			maze_open(maze, cell, 1);
			added++;
		}
	}
	assert.ok(added > 0);
	assert.equal(judge_maze(maze).loops, added);
});

test("B6 the dead ends the 42 closes in are counted apart", () =>
{
	const carving = carve_draw("map.prim", {
		width: 20, height: 15, seed: 8, engraved: true, entry: 0, exit: 299,
	})!;
	const judging = judge_maze(finish_apply("chip.braid", carving, 8)!.maze);

	assert.equal(judging.dead_ends, 0);
	assert.equal(judging.dead_ends_42, 2);
	assert.equal(judge_board(judging).fits, true);
});
