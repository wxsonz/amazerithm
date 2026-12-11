/* tests/core/finish/finish.test.ts: the behaviours of
   core/finish/CONTRACT.md, over every map method and several seeds. */

import { test } from "node:test";
import assert from "node:assert/strict";
import type { t_carving, t_maze } from "#shared";
import { carve_draw, carve_ids } from "#core/carve";
import { finish_apply, finish_ids } from "#core/finish";
import { judge_maze } from "#core/judge";
import {
	maze_dead_ends, maze_is_free, maze_is_open, maze_open, maze_shut,
	maze_step,
} from "#core/maze";

function drawn(id: string, seed: number): t_carving
{
	return carve_draw(id, {
		width: 20, height: 15, seed, engraved: seed % 2 === 0, entry: 0,
		exit: 299,
	})!;
}

function each_case(run: (carving: t_carving, seed: number) => void): void
{
	for (const id of carve_ids())
	{
		for (let seed = 0; seed < 6; seed++)
			run(drawn(id, seed), seed);
	}
}

/* Has `cell` a closed wall with a free cell behind it? */
function could_open(maze: t_maze, cell: number): boolean
{
	return [0, 1, 2, 3].some((side) => !maze_is_open(maze, cell, side)
		&& maze_is_free(maze, maze_step(maze, cell, side)));
}

test("B1 the braid leaves no dead end that could be opened", () =>
{
	each_case((carving, seed) =>
	{
		const maze = finish_apply("chip.braid", carving, seed)!.maze;

		assert.ok(maze_dead_ends(maze).every(
			(cell) => !could_open(maze, cell)));
		assert.equal(judge_maze(maze).dead_ends, 0);
		assert.ok(judge_maze(maze).loops >= 2);
	});
});

test("B2 random holes add at least two loops", () =>
{
	each_case((carving, seed) =>
	{
		const maze = finish_apply("chip.holes", carving, seed)!.maze;

		assert.ok(judge_maze(maze).loops >= 2);
	});
});

test("B3 no open area, the 42 intact, every cell still reached", () =>
{
	each_case((carving, seed) =>
	{
		let now = carving;

		for (const id of finish_ids())
		{
			now = finish_apply(id, now, seed)!;
			const judging = judge_maze(now.maze);

			assert.equal(judging.open_areas, 0);
			assert.equal(judging.cut_off, 0);
			assert.equal(judging.has_42, seed % 2 === 0);
			assert.ok(judging.coherent && judging.border_closed);
		}
	});
});

test("B4 the carving given is unchanged; same seed, same result", () =>
{
	for (const id of finish_ids())
	{
		const carving = drawn("map.prim", 4);
		const before = carving.maze.walls.slice();
		const first = finish_apply(id, carving, 9)!;

		assert.deepEqual(carving.maze.walls, before);
		assert.deepEqual(finish_apply(id, carving, 9), first);
		assert.notDeepEqual(finish_apply(id, carving, 10)!.maze.walls,
			first.maze.walls);
	}
});

test("B5 replaying the new steps on the old maze gives the new maze", () =>
{
	each_case((carving, seed) =>
	{
		for (const id of finish_ids())
		{
			const after = finish_apply(id, carving, seed)!;
			const replay = { ...carving.maze, walls: carving.maze.walls.slice() };

			for (const step of after.steps.slice(carving.steps.length))
			{
				const cell = Math.floor(step.wall / 4);

				if (maze_is_open(replay, cell, step.wall % 4))
					maze_shut(replay, cell, step.wall % 4);
				else
					maze_open(replay, cell, step.wall % 4);
			}
			assert.deepEqual(replay.walls, after.maze.walls);
		}
	});
});

test("B6 an unknown chip gives null", () =>
{
	assert.equal(finish_apply("chip.nothing", drawn("map.prim", 1), 1), null);
	assert.equal(finish_apply("chip.42", drawn("map.prim", 1), 1), null);
});
