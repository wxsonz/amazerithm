/* tests/ui/scene/scene.test.ts: B1 to B5 of ui/scene/CONTRACT.md. B6 needs a
   browser: tests/ui/smoke.test.ts. */

import { test } from "node:test";
import assert from "node:assert/strict";
import type { t_carving } from "#shared";
import { carve_draw } from "#core/carve";
import { maze_engraving_cells } from "#core/maze";
import { solve_run } from "#core/solve";
import {
	DOT_FLOATS, SOLID_FLOATS, scene_build_balls, scene_build_dots,
	scene_build_ghost, scene_build_routes, scene_build_solids,
	type t_scene_bot, type t_scene_palette,
} from "#ui/scene";
import {
	PITCH_START, PITCH_TOP, YAW_START, scene_camera_at, scene_camera_far,
	scene_camera_floor, scene_camera_focus, scene_camera_sees,
	scene_camera_top_zoom, scene_layout,
} from "#ui/scene";
import { scene_ray } from "../../../ui/scene/scene_math.ts";

const WIDE = 20;
const HIGH = 15;
const PALETTE: t_scene_palette =
{
	screen: "#000000", grid: "#202060", wall: "#8080ff", frame: "#ff8000",
	chip: "#ffb000", beam: "#ffffff",
};
/* a time no clock reaches: the life of a thing that never goes */
const NEVER = 1e8;

function carving(engraved: boolean): t_carving
{
	const made = carve_draw("map.backtracker",
	{
		width: WIDE, height: HIGH, seed: 3, engraved, entry: 0,
		exit: WIDE * HIGH - 1,
	});

	assert.ok(made !== null);
	return made;
}

function bots(made: t_carving): t_scene_bot[]
{
	return [["bot.breadth", "#00ff00"], ["bot.depth", "#0000ff"]].map(
		([id, colour]) =>
		{
			const solving = solve_run(id, made.maze, 1);

			assert.ok(solving !== null);
			return { colour, solving };
		});
}

/* The rows of a list of things, `floats` numbers each. */
function rows(list: Float32Array, floats: number): number[][]
{
	const out: number[][] = [];

	for (let at = 0; at < list.length; at += floats)
		out.push([...list.subarray(at, at + floats)]);
	return out;
}

test("B1 every wall is a box; the walls that sink are the ones opened", () =>
{
	const made = carving(false);
	const solids = rows(scene_build_solids(made, PALETTE), SOLID_FLOATS);
	const sinking = solids.map((row) => row[10]).filter((t) => t < NEVER);
	const opened = made.steps
		.map((step, index) => (step.wall >= 0 ? index : -1))
		.filter((index) => index >= 0);

	/* 20 x 16 walls lying east-west, 21 x 15 north-south, then four bars
	   round the entry, four round the exit and the beacon on it */
	assert.equal(solids.length, WIDE * (HIGH + 1) + (WIDE + 1) * HIGH + 9);
	assert.deepEqual(sinking.sort((a, b) => a - b), opened);
});

test("B2 the 42 is 18 blocks, engraved or shown as a ghost", () =>
{
	const made = carving(true);
	const cells = maze_engraving_cells(WIDE, HIGH);
	const ghost = rows(scene_build_ghost(made.maze, cells, PALETTE),
		SOLID_FLOATS);
	const blocks = rows(scene_build_solids(made, PALETTE), SOLID_FLOATS)
		.filter((row) => row[3] > 0.4 && row[5] > 0.4);

	assert.equal(cells.length, 18);
	assert.equal(ghost.length, 18);
	assert.equal(blocks.length, 18);
	assert.deepEqual(
		blocks.map((row) => [row[0], row[2]]).sort().join(" "),
		ghost.map((row) => [row[0], row[2]]).sort().join(" "));
});

test("B3 one dot per look in order, one ribbon per step after the looks",
	() =>
{
	const made = carving(false);
	const racing = bots(made);
	const dots = rows(scene_build_dots(made.maze, racing), DOT_FLOATS);
	const ribbons = rows(scene_build_routes(made.maze, racing), SOLID_FLOATS);
	const first = racing[0].solving;

	assert.equal(dots.length, racing[0].solving.looks.length
		+ racing[1].solving.looks.length);
	assert.deepEqual(dots.slice(0, first.looks.length)
		.map((row) => row[7]), first.looks.map((_, order) => order));
	assert.equal(ribbons.length, racing[0].solving.route.length - 1
		+ racing[1].solving.route.length - 1);
	assert.equal(ribbons[0][9], first.looks.length);
	assert.equal(ribbons[first.route.length - 2][9],
		first.looks.length + first.route.length - 2);
});

test("B4 two bots never mark the same spot of a cell", () =>
{
	const made = carving(false);
	const racing = bots(made);
	const dots = rows(scene_build_dots(made.maze, racing), DOT_FLOATS);
	const spots = new Set(dots.map((row) =>
		`${row[0].toFixed(3)} ${row[2].toFixed(3)}`));

	assert.equal(spots.size, dots.length);
});

test("B5 the pen while the map is drawn, then one ball per bot", () =>
{
	const made = carving(false);
	const racing = bots(made);
	const drawn = made.steps.length;
	const pen = rows(scene_build_balls(made, racing, [[0, 0], [0, 0]], 0, PALETTE),
		SOLID_FLOATS);
	const start = rows(scene_build_balls(made, racing, [[0, 0], [0, 0]], drawn,
		PALETTE), SOLID_FLOATS);
	const later = rows(scene_build_balls(made, racing, [[0, 4], [0, 0]], drawn,
		PALETTE), SOLID_FLOATS);

	assert.equal(pen.length, 1);
	assert.equal(start.length, 2);
	/* the first bot moved, the second did not */
	assert.notDeepEqual(later[0].slice(0, 3), start[0].slice(0, 3));
	assert.deepEqual(later[1].slice(0, 3), start[1].slice(0, 3));
});

test("B7 a wall that is built stands from its step on; one that is opened"
	+ " again goes at that step", () =>
{
	const made = carve_draw("map.division", {
		width: WIDE, height: HIGH, seed: 3, engraved: true, entry: 0,
		exit: WIDE * HIGH - 1,
	})!;
	const solids = rows(scene_build_solids(made, PALETTE), SOLID_FLOATS);
	const built = solids.filter((row) => row[9] > 0 && row[9] < NEVER);
	const changes = made.steps.filter((step) => step.wall >= 0).length;
	const lowered = built.filter((row) => row[10] < NEVER).length;

	assert.equal(made.starts_open, true);
	assert.ok(built.length > 100);
	/* every step raised a wall or lowered one that had been raised */
	assert.equal(built.length + lowered, changes);
});

test("B8 a walking bot's ball follows its looks, its lights come on once"
	+ " per cell, and its route shows when the walk ends", () =>
{
	const made = carving(false);
	const solving = solve_run("bot.hand_left", made.maze, 1)!;
	const walker: t_scene_bot[] = [{ colour: "#00ff00", solving }];
	const dots = rows(scene_build_dots(made.maze, walker), DOT_FLOATS);
	const ribbons = rows(scene_build_routes(made.maze, walker), SOLID_FLOATS);
	const drawn = made.steps.length;
	const mid = rows(scene_build_balls(made, walker, [[7, 0]], drawn,
		PALETTE), SOLID_FLOATS)[0];
	const seventh = solving.looks[7];

	assert.equal(solving.walks, true);
	assert.equal(dots.length, new Set(solving.looks).size);
	assert.ok(ribbons.every((row) => row[9] === solving.looks.length - 1));
	assert.equal(mid[0], (seventh % WIDE) + 0.5 - WIDE / 2);
	assert.equal(mid[2], Math.floor(seventh / WIDE) + 0.5 - HIGH / 2);
});

test("B9 the ray through the middle of the picture points at the middle"
	+ " of the board, and one through its right edge passes to the right", () =>
{
	const eye = [0, 10, 10] as const;
	const middle = scene_ray(eye, [1, 1.5], [0, 0]);
	const right = scene_ray(eye, [1, 1.5], [1, 0]);
	const reach = -eye[1] / middle[1];

	assert.ok(Math.abs(eye[0] + middle[0] * reach) < 1e-6);
	assert.ok(Math.abs(eye[2] + middle[2] * reach) < 1e-6);
	assert.ok(right[0] > 0.5);
	assert.ok(Math.abs(right[1] - middle[1]) < 1e-6);
});

test("B10 one distance shows the whole board whichever way it is turned,"
	+ " and the top view comes nearer and still shows it all; with the"
	+ " lens shifted the board keeps clear of the left of the picture", () =>
{
	const board = [20, 15] as const;

	for (const lens of [[1.8, 0], [1, 0], [0.6, 0], [1.8, 0.3]] as const)
	{
		const far = scene_camera_far(board, lens);
		const top = far * scene_camera_top_zoom(board, lens);
		const sees = (pose: readonly [number, number], at: number): boolean =>
			scene_camera_sees(scene_camera_at(pose, lens, at)[1], board,
				lens[1]);

		for (let turn = 0; turn < 36; turn++)
			assert.ok(sees([YAW_START + turn * Math.PI / 18, PITCH_START],
				far * 1.01), `turn ${turn} at ${lens}`);
		assert.ok(top < far);
		assert.ok(sees([0, PITCH_TOP], top));
		assert.ok(!sees([0, PITCH_TOP], top * 0.9));
	}
	/* shifted: the far left corner of the board is right of where the
	   shift says the free part of the picture ends */
	const far = scene_camera_far(board, [1.8, 0.3]);
	const view = scene_camera_at([0, PITCH_TOP], [1.8, 0.3], far)[1];
	const depth = view[3] * -10 + view[11] * -7.5 + view[15];

	assert.ok((view[0] * -10 + view[8] * -7.5 + view[12]) / depth
		> 0.3 - 0.7);
	assert.ok(scene_camera_far(board, [0.8, 0.3])
		> scene_camera_far(board, [0.8, 0]));
});

test("B11 one board is in the middle, two stand one behind the other, four"
	+ " make a square; their cell lines meet", () =>
{
	const size = [20, 15] as const;
	const [one, whole_one] = scene_layout([size]);
	const [two, whole_two] = scene_layout([size, size]);
	const [four, whole_four] = scene_layout([size, size, size, size]);
	const mixed = scene_layout([size, [11, 8]])[0];

	assert.deepEqual([one, whole_one], [[[0, 0]], [20, 15]]);
	/* 20 by 34 is shorter from corner to corner than 44 by 15 */
	assert.deepEqual(two, [[0, -9], [0, 10]]);
	assert.deepEqual(whole_two, [20, 34]);
	/* tall boards stand side by side instead */
	assert.deepEqual(scene_layout([[8, 30], [8, 30]])[1], [20, 30]);
	assert.deepEqual(four.map((place) => Math.sign(place[0]) + ","
		+ Math.sign(place[1])), ["-1,-1", "1,-1", "-1,1", "1,1"]);
	assert.deepEqual(whole_four, [44, 34]);
	/* boards never touch */
	assert.ok(four[1][0] - four[0][0] >= 20 + 3
		&& four[2][1] - four[0][1] >= 15 + 3);
	/* a board of another size is half a cell off when the sizes differ by
	   an odd number, so its lines fall on the floor's */
	assert.equal(Math.abs((mixed[1][0] + 11 / 2) - (mixed[0][0] + 20 / 2))
		% 1, 0);
});

test("B12 zooming in keeps the point of the floor under the pointer where"
	+ " it is", () =>
{
	const lens = [1.6, 0.25] as const;
	const far = scene_camera_far([44, 34], lens);
	const pose = [YAW_START + 0.7, PITCH_START] as const;

	for (const pointer of [[0.6, -0.4], [-0.2, 0.1], [0.25, 0]] as const)
	{
		const focus = [3, -2] as const;
		const before = scene_camera_floor(scene_camera_at(pose, lens,
			far)[0], lens, pointer)!;
		const moved = scene_camera_focus(focus, before, 0.6);
		const after = scene_camera_floor(scene_camera_at(pose, lens,
			far * 0.6)[0], lens, pointer)!;

		/* the same place on the floor, counted from the middle of it all */
		assert.ok(Math.abs((before[0] + focus[0]) - (after[0] + moved[0]))
			< 1e-6);
		assert.ok(Math.abs((before[1] + focus[1]) - (after[1] + moved[1]))
			< 1e-6);
	}
	/* the middle of what is looked at is under the middle of the free part
	   of the picture, and the sky has no floor */
	const middle = scene_camera_floor(scene_camera_at(pose, lens, far)[0],
		lens, [lens[1], 0])!;

	assert.ok(Math.hypot(middle[0], middle[1]) < 1e-6);
	assert.equal(scene_camera_floor(scene_camera_at([0, 0.1], lens,
		far)[0], lens, [0, 0.99]), null);
});
