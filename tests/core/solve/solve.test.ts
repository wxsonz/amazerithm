/* tests/core/solve/solve.test.ts: the behaviours of core/solve/CONTRACT.md. */

import { test } from "node:test";
import assert from "node:assert/strict";
import type { t_maze, t_maze_request } from "#shared";
import { carve_draw, carve_ids } from "#core/carve";
import { maze_closed, maze_open, maze_step, maze_ways } from "#core/maze";
import {
	solve_ids, solve_is_shortest, solve_is_sure, solve_run,
	solve_shortest_steps,
} from "#core/solve";

function request(seed: number): t_maze_request
{
	return {
		width: 20, height: 15, seed, engraved: seed % 2 === 0, entry: 0,
		exit: 299,
	};
}

/* A perfect maze with some extra walls opened, so it has loops. */
function looped(seed: number): t_maze
{
	const maze = carve_draw(carve_ids()[seed % carve_ids().length],
		request(seed))!.maze;

	for (let cell = 0; cell < 280; cell += 7)
	{
		const next = maze_step(maze, cell, 2);

		if (maze.blocked[cell] === 0 && maze.blocked[next] === 0)
			maze_open(maze, cell, 2);
	}
	return maze;
}

/* Distances by a second, separate search, to hold the bots against. */
function distances(maze: t_maze): Int32Array
{
	const dist = new Int32Array(maze.walls.length).fill(-1);
	let ring = [maze.entry];

	dist[maze.entry] = 0;
	while (ring.length > 0)
	{
		const next_ring: number[] = [];

		for (const cell of ring)
		{
			for (const next of maze_ways(maze, cell))
			{
				if (dist[next] === -1)
				{
					dist[next] = dist[cell] + 1;
					next_ring.push(next);
				}
			}
		}
		ring = next_ring;
	}
	return dist;
}

test("B1 a route runs from entry to exit through open walls, and a sure"
	+ " bot always has one", () =>
{
	for (const id of solve_ids())
	{
		for (let seed = 0; seed < 20; seed++)
		{
			const maze = looped(seed);
			const route = solve_run(id, maze, seed)!.route;

			if (route.length === 0)
			{
				assert.ok(!solve_is_sure(id), `${id} must find a route`);
				continue;
			}
			assert.equal(route[0], maze.entry);
			assert.equal(route[route.length - 1], maze.exit);
			for (let i = 0; i + 1 < route.length; i++)
				assert.ok(maze_ways(maze, route[i]).includes(route[i + 1]), id);
			assert.equal(new Set(route).size, route.length, `${id} no repeats`);
		}
	}
});

test("B2 the bots named shortest never come back with a longer route", () =>
{
	for (let seed = 0; seed < 30; seed++)
	{
		const maze = looped(seed);
		const shortest = distances(maze)[maze.exit];

		for (const id of solve_ids().filter(solve_is_shortest))
			assert.equal(solve_run(id, maze, seed)!.route.length - 1,
				shortest, id);
		assert.equal(solve_shortest_steps(maze), shortest);
	}
	assert.ok(solve_is_shortest("bot.breadth"));
	assert.ok(!solve_is_shortest("bot.depth"));
});

test("B3 in a perfect maze every bot that arrives finds the same route,"
	+ " and only the mouse may fail to arrive", () =>
{
	for (let seed = 0; seed < 10; seed++)
	{
		const maze = carve_draw(carve_ids()[seed % carve_ids().length],
			request(seed))!.maze;
		const wanted = solve_run("bot.breadth", maze, seed)!.route;

		for (const id of solve_ids())
		{
			const route = solve_run(id, maze, seed)!.route;

			if (id !== "bot.mouse" || route.length > 0)
				assert.deepEqual(route, wanted, id);
		}
	}
});

test("B4 a closed maze has no route", () =>
{
	const maze = maze_closed(request(1));

	for (const id of solve_ids())
		assert.deepEqual(solve_run(id, maze, 0)!.route, []);
	assert.equal(solve_shortest_steps(maze), -1);
});

test("B5 an unknown bot id gives null", () =>
{
	assert.equal(solve_run("bot.nobody", maze_closed(request(1)), 0), null);
	assert.equal(solve_run("constructor", maze_closed(request(1)), 0), null);
});

test("B6 looks start on the entry or the exit and stay inside what can be"
	+ " reached", () =>
{
	for (const id of solve_ids())
	{
		for (let seed = 0; seed < 10; seed++)
		{
			const maze = looped(seed);
			const dist = distances(maze);
			const looks = solve_run(id, maze, seed)!.looks;

			assert.ok(looks[0] === maze.entry || looks[0] === maze.exit, id);
			assert.ok(looks.every((cell) => dist[cell] >= 0), id);
		}
	}
});

test("B7 the same seed gives a dice-rolling bot the same run", () =>
{
	const maze = looped(3);

	for (const id of ["bot.tremaux", "bot.mouse"])
		assert.deepEqual(solve_run(id, maze, 5), solve_run(id, maze, 5));
});
