/* tests/core/carve/carve.test.ts: the behaviours of core/carve/CONTRACT.md,
   for every method, over several sizes and seeds. */

import { test } from "node:test";
import assert from "node:assert/strict";
import type { t_maze, t_maze_request } from "#shared";
import { carve_draw, carve_ids } from "#core/carve";
import {
	maze_closed, maze_exits, maze_is_free, maze_is_open, maze_open,
	maze_open_grid, maze_shut, maze_ways,
} from "#core/maze";

const SIZES = [[3, 3], [9, 7], [20, 15], [25, 20], [40, 30], [5, 12]];

function request(size: number[], seed: number, engraved: boolean)
	: t_maze_request
{
	return {
		width: size[0], height: size[1], seed, engraved, entry: 0,
		exit: size[0] * size[1] - 1,
	};
}

function reachable(maze: t_maze): number
{
	const seen = new Uint8Array(maze.walls.length);
	const queue = [maze.entry];

	seen[maze.entry] = 1;
	for (let head = 0; head < queue.length; head++)
	{
		for (const next of maze_ways(maze, queue[head]))
		{
			if (seen[next] === 0)
			{
				seen[next] = 1;
				queue.push(next);
			}
		}
	}
	return queue.length;
}

function each_case(run: (id: string, req: t_maze_request) => void): void
{
	for (const id of carve_ids())
	{
		for (const size of SIZES)
		{
			for (let seed = 0; seed < 6; seed++)
				run(id, request(size, seed, seed % 2 === 0));
		}
	}
}

test("B1 every method draws a perfect maze", () =>
{
	each_case((id, req) =>
	{
		const maze = carve_draw(id, req)!.maze;
		let free = 0;
		let openings = 0;

		for (let cell = 0; cell < maze.walls.length; cell++)
		{
			if (!maze_is_free(maze, cell))
				continue;
			free++;
			openings += maze_exits(maze, cell);
		}
		assert.equal(reachable(maze), free, `${id} reaches every free cell`);
		assert.equal(openings / 2, free - 1, `${id} is a tree`);
	});
});

test("B2 same request, same maze; another seed, another maze", () =>
{
	for (const id of carve_ids())
	{
		const first = carve_draw(id, request([20, 15], 7, true))!;
		const again = carve_draw(id, request([20, 15], 7, true))!;
		const other = carve_draw(id, request([20, 15], 8, true))!;

		assert.deepEqual(first, again);
		assert.notDeepEqual(first.maze.walls, other.maze.walls);
	}
});

test("B3 the 42 keeps all its walls", () =>
{
	each_case((id, req) =>
	{
		const carving = carve_draw(id, req)!;
		const maze = carving.maze;

		for (let cell = 0; cell < maze.walls.length; cell++)
		{
			if (maze.blocked[cell] === 1)
				assert.equal(maze.walls[cell], 15);
		}
		for (const step of carving.steps)
		{
			if (step.wall !== -1)
				assert.equal(maze.blocked[Math.floor(step.wall / 4)], 0);
		}
	});
});

test("B4 replaying the steps gives the finished maze", () =>
{
	each_case((id, req) =>
	{
		const carving = carve_draw(id, req)!;
		const replay = carving.starts_open
			? maze_open_grid(req) : maze_closed(req);

		for (const step of carving.steps)
		{
			const cell = Math.floor(step.wall / 4);

			if (step.wall === -1)
				continue;
			if (maze_is_open(replay, cell, step.wall % 4))
				maze_shut(replay, cell, step.wall % 4);
			else
				maze_open(replay, cell, step.wall % 4);
		}
		assert.deepEqual(replay.walls, carving.maze.walls);
	});
});

test("B5 an unknown map id gives null", () =>
{
	assert.equal(carve_draw("map.nothing", request([9, 7], 1, false)), null);
	assert.equal(carve_draw("toString", request([9, 7], 1, false)), null);
});

test("B6 the border is closed and both sides of a wall agree", () =>
{
	each_case((id, req) =>
	{
		const maze = carve_draw(id, req)!.maze;
		const { width, height, walls } = maze;

		for (let cell = 0; cell < walls.length; cell++)
		{
			const x = cell % width;
			const y = Math.floor(cell / width);

			assert.ok(y > 0 || (walls[cell] & 1) !== 0);
			assert.ok(x < width - 1 || (walls[cell] & 2) !== 0);
			assert.ok(y < height - 1 || (walls[cell] & 4) !== 0);
			assert.ok(x > 0 || (walls[cell] & 8) !== 0);
			if (x < width - 1)
				assert.equal((walls[cell] & 2) !== 0, (walls[cell + 1] & 8) !== 0);
			if (y < height - 1)
				assert.equal(
					(walls[cell] & 4) !== 0, (walls[cell + width] & 1) !== 0);
		}
	});
});
