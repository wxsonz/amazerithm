/* tests/core/trace/trace.test.ts: the behaviours of
   core/trace/CONTRACT.md. */

import { test } from "node:test";
import assert from "node:assert/strict";
import type { t_carving, t_solving } from "#shared";
import { carve_draw } from "#core/carve";
import { solve_run } from "#core/solve";
import { trace_carve, trace_lit, trace_solve } from "#core/trace";

function draw(map_id: string, engraved: boolean): t_carving
{
	return carve_draw(map_id, { width: 20, height: 15, seed: 5, engraved,
		entry: 0, exit: 299 })!;
}

/* Every tag list of a whole drawing, step by step. */
function all_tags(carving: t_carving): string[][]
{
	return carving.steps.map((_, at) => trace_carve(carving,
		{ from: 0, to: carving.steps.length, time: at + 0.5 }));
}

test("B1 setup at the start, done after the last step, nothing before the"
	+ " part has begun", () =>
{
	const carving = draw("map.backtracker", false);
	const steps = carving.steps.length;

	assert.deepEqual(trace_carve(carving, { from: 0, to: steps, time: 0 }),
		["setup"]);
	assert.deepEqual(trace_carve(carving, { from: 0, to: steps, time: steps }),
		["done"]);
	assert.deepEqual(trace_carve(carving, { from: 50, to: steps, time: 10 }),
		[]);
	assert.deepEqual(trace_carve(carving, { from: 0, to: 50, time: 60 }),
		["done"]);
});

test("B2 a wall coming down is open with its side; a pen that only moves"
	+ " is move; a wall going up is build", () =>
{
	const back = draw("map.backtracker", false);
	const tags = all_tags(back);
	const opened = back.steps.findIndex((step) => step.wall !== -1);
	const moved = back.steps.findIndex((step, at) => at > 0
		&& step.wall === -1);

	assert.equal(tags[opened][0], "open");
	assert.equal(tags[opened][1],
		["north", "east", "south", "west"][back.steps[opened].wall % 4]);
	assert.equal(tags[moved][0], "move");
	assert.ok(all_tags(draw("map.division", false)).slice(1).every(
		(one) => one[0] === "build"));
});

test("B3 the pen beside its last cell is near, anywhere else jump", () =>
{
	const hunt = all_tags(draw("map.hunt", false)).slice(1);
	const back = all_tags(draw("map.backtracker", false)).slice(1);

	assert.ok(back.every((one) => one.includes("near")));
	assert.ok(hunt.some((one) => one.includes("jump")));
	assert.ok(hunt.filter((one) => one.includes("near")).length
		> hunt.filter((one) => one.includes("jump")).length);
});

test("B4 a step of the mending pass is mend alone", () =>
{
	const carving = draw("map.binary", true);
	const tags = all_tags(carving);

	assert.ok(carving.mended_from < carving.steps.length);
	assert.deepEqual(tags[carving.mended_from], ["mend"]);
	assert.notDeepEqual(tags[carving.mended_from - 1], ["mend"]);
	assert.equal(draw("map.prim", true).mended_from,
		draw("map.prim", true).steps.length);
});

test("B5 a bot looking, walking its route, arrived, and lost", () =>
{
	const maze = draw("map.prim", false).maze;
	const depth = solve_run("bot.depth", maze, 1)!;
	const looks = depth.looks.map((_, at) => trace_solve(depth, maze,
		{ looking: at + 0.5, walked: 0, over: false }));
	const none: t_solving = { looks: [0, 1], route: [], walks: false };

	assert.deepEqual(trace_solve(depth, maze,
		{ looking: 0, walked: 0, over: false }), ["setup"]);
	assert.ok(looks.every((one) => one[0] === "look"));
	assert.ok(looks.some((one) => one[1] === "near")
		&& looks.some((one) => one[1] === "jump"));
	assert.deepEqual(trace_solve(depth, maze,
		{ looking: depth.looks.length, walked: 2, over: false }), ["route"]);
	assert.deepEqual(trace_solve(depth, maze,
		{ looking: depth.looks.length, walked: 9, over: true }), ["done"]);
	assert.deepEqual(trace_solve(none, maze,
		{ looking: 2, walked: 0, over: true }), ["lost"]);
});

test("B6 a walker's turn is named as it sees it; a cell is new the first"
	+ " time", () =>
{
	const maze = draw("map.prim", false).maze;
	/* east, east, then south: a right turn; then back north: a turn round */
	const walk: t_solving =
		{ looks: [0, 1, 2, 22, 2, 1], route: [], walks: true };
	const at = (look: number): string[] => trace_solve(walk, maze,
		{ looking: look + 0.5, walked: 0, over: false });

	assert.deepEqual(at(0), ["look", "new"]);
	assert.deepEqual(at(1), ["look", "straight", "new"]);
	assert.deepEqual(at(2), ["look", "right", "new"]);
	assert.deepEqual(at(3), ["look", "back", "again"]);
	assert.deepEqual(at(4), ["look", "left", "again"]);
});

test("B7 the lit lines are those whose tag the moment has", () =>
{
	const steps = [{ on: "setup" }, { on: "open" }, { on: "" },
		{ on: "jump" }];

	assert.deepEqual(trace_lit(steps, ["open", "north", "jump"]),
		[false, true, false, true]);
	assert.deepEqual(trace_lit(steps, []), [false, false, false, false]);
});
