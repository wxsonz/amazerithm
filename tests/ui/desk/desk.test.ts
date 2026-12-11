/* tests/ui/desk/desk.test.ts: the behaviours of ui/desk/CONTRACT.md. */

import { test } from "node:test";
import assert from "node:assert/strict";
import {
	desk_bot_status, desk_carve_time, desk_create, desk_draw_steps,
	desk_is_drawn, desk_is_moving, desk_length, desk_pause,
	desk_place_bot, desk_place_map, desk_position, desk_race_time,
	desk_remove_bot, desk_reseed, desk_seek, desk_set_pace, desk_step,
	desk_tick, desk_toggle_chip, desk_move_end, desk_place_file,
	DESK_FILE_MAP, desk_follow, desk_keep_pace, desk_race_to, desk_trace,
	type t_desk,
} from "#ui/desk";
import { judge_maze } from "#core/judge";
import { output_read, output_text } from "#core/output";

function drawn_desk(): t_desk
{
	const desk = desk_create(42);

	desk_place_map(desk, "map.backtracker");
	desk_tick(desk, 60000);
	return desk;
}

test("B1 a placed map is not drawn yet and the race is at zero", () =>
{
	const desk = desk_create(42);

	desk_place_map(desk, "map.backtracker");
	assert.equal(desk.map_id, "map.backtracker");
	assert.ok(desk.carving !== null);
	assert.equal(desk_carve_time(desk), 0);
	assert.equal(desk_is_drawn(desk), false);
	assert.equal(desk_race_time(desk), 0);
	assert.equal(desk.refused, "");
});

test("B2 a bot with no map is refused in words", () =>
{
	const desk = desk_create(42);

	desk_place_bot(desk, "bot.breadth");
	assert.match(desk.refused, /Load a map first/);
	assert.equal(desk.bots.length, 0);
	desk_place_map(desk, "map.nothing");
	assert.match(desk.refused, /can't draw/);
	assert.equal(desk.map_id, "");
});

test("B3 a new bot restarts the race for all", () =>
{
	const desk = drawn_desk();

	desk_place_bot(desk, "bot.breadth");
	desk_tick(desk, 2000);
	assert.ok(desk_race_time(desk) > 0);
	desk_place_bot(desk, "bot.depth");
	assert.equal(desk_race_time(desk), 0);
	assert.deepEqual(desk.bots.map((bot) => bot.id),
		["bot.breadth", "bot.depth"]);
	desk_tick(desk, 500);
	desk_place_bot(desk, "bot.depth");
	assert.equal(desk.bots.length, 2);
	assert.equal(desk_race_time(desk), 0);
});

test("B4 the desk refuses a bot past its limit", () =>
{
	const desk = drawn_desk();

	desk.bots = [0, 1, 2, 3].map((n) => (
		{ id: `bot.fake${n}`, slot: n,
			solving: { looks: [0], route: [], walks: false },
			extra_steps: -1 }));
	desk_place_bot(desk, "bot.breadth");
	assert.match(desk.refused, /holds 4 bots/);
	assert.equal(desk.bots.length, 4);
});

test("B5 bots stay through a new map, the 42 and a new seed", () =>
{
	const desk = drawn_desk();

	desk_place_bot(desk, "bot.breadth");
	const first = desk.bots[0].solving;

	desk_place_map(desk, "map.prim");
	assert.equal(desk.bots.length, 1);
	assert.notDeepEqual(desk.bots[0].solving, first);
	desk_toggle_chip(desk, "chip.42");
	assert.deepEqual(desk.chips, ["chip.42"]);
	assert.ok(desk.carving!.maze.blocked.includes(1));
	assert.equal(desk.bots.length, 1);
	desk_toggle_chip(desk, "chip.42");
	assert.deepEqual(desk.chips, []);
	desk_reseed(desk, 7);
	assert.equal(desk.seed, 7);
	assert.equal(desk.bots[0].extra_steps, 0);
	assert.equal(desk_is_drawn(desk), false);
});

test("B6 the map is drawn first, then a bot looks, walks and arrives", () =>
{
	const desk = desk_create(42);
	const phases: string[] = [];

	desk_place_map(desk, "map.backtracker");
	desk_place_bot(desk, "bot.breadth");
	for (let frame = 0; frame < 4000 && desk_is_moving(desk); frame++)
	{
		const phase = desk_bot_status(desk, desk.bots[0]).phase;

		if (phases[phases.length - 1] !== phase)
			phases.push(phase);
		if (!desk_is_drawn(desk))
			assert.equal(desk_race_time(desk), 0);
		desk_tick(desk, 16);
	}
	phases.push(desk_bot_status(desk, desk.bots[0]).phase);
	assert.deepEqual([...new Set(phases)],
		["waiting", "looking", "walking", "arrived"]);
});

test("B7 when all have arrived nothing moves", () =>
{
	const desk = drawn_desk();

	desk_place_bot(desk, "bot.depth");
	desk_tick(desk, 600000);
	assert.equal(desk_is_moving(desk), false);
	const at = desk.race_msteps;
	const status = desk_bot_status(desk, desk.bots[0]);

	desk_tick(desk, 1000);
	assert.equal(desk.race_msteps, at);
	assert.equal(status.phase, "arrived");
	assert.equal(status.looked, desk.bots[0].solving.looks.length);
	assert.equal(status.walked, desk.bots[0].solving.route.length - 1);
});

test("B8 changing the pace does not make the race jump", () =>
{
	const desk = drawn_desk();

	desk_place_bot(desk, "bot.breadth");
	desk_tick(desk, 1000);
	const before = desk_race_time(desk);

	desk_set_pace(desk, 2);
	assert.equal(desk_race_time(desk), before);
	desk_set_pace(desk, 9);
	assert.equal(desk.pace, 2);
});

test("B9 the 42 with no map is refused in words", () =>
{
	const desk = desk_create(1);

	desk_toggle_chip(desk, "chip.42");
	assert.match(desk.refused, /Load a map first/);
	assert.deepEqual(desk.chips, []);
});

test("B10 a bot keeps its place; a freed place goes to the next bot", () =>
{
	const desk = drawn_desk();

	desk_place_bot(desk, "bot.breadth");
	desk_place_bot(desk, "bot.depth");
	assert.deepEqual(desk.bots.map((bot) => bot.slot), [0, 1]);
	desk_remove_bot(desk, "bot.breadth");
	assert.deepEqual(desk.bots.map((bot) => [bot.id, bot.slot]),
		[["bot.depth", 1]]);
	desk_reseed(desk, 7);
	assert.equal(desk.bots[0].slot, 1);
	desk_place_bot(desk, "bot.breadth");
	assert.deepEqual(desk.bots.map((bot) => [bot.id, bot.slot]),
		[["bot.depth", 1], ["bot.breadth", 0]]);
});

test("B11 while paused no time passes; unpaused it runs again", () =>
{
	const desk = desk_create(42);

	desk_place_map(desk, "map.backtracker");
	desk_tick(desk, 500);
	desk_pause(desk, true);
	const stopped = desk_position(desk);

	desk_tick(desk, 5000);
	assert.equal(desk_position(desk), stopped);
	assert.equal(desk_is_moving(desk), false);
	desk_pause(desk, false);
	desk_tick(desk, 500);
	assert.ok(desk_position(desk) > stopped);
});

test("B12 the show is the drawing then the race, and can be moved to any"
	+ " point of it", () =>
{
	const desk = drawn_desk();
	let draw: number;

	desk_place_bot(desk, "bot.breadth");
	draw = desk_draw_steps(desk);
	assert.equal(desk_position(desk), draw);
	assert.ok(desk_length(desk) > draw);
	/* into the drawing: the map is half drawn and the race is at zero */
	desk_seek(desk, draw / 2);
	assert.equal(desk_is_drawn(desk), false);
	assert.ok(Math.abs(desk_carve_time(desk) - draw / 2) < 0.01);
	assert.equal(desk_race_time(desk), 0);
	/* into the race */
	desk_seek(desk, draw + 12);
	assert.equal(desk_is_drawn(desk), true);
	assert.equal(desk_race_time(desk), 12);
	/* past either end */
	desk_seek(desk, 1e9);
	assert.equal(desk_position(desk), desk_length(desk));
	assert.equal(desk_bot_status(desk, desk.bots[0]).phase, "arrived");
	desk_seek(desk, -5);
	assert.equal(desk_position(desk), 0);
});

test("B13 a step stops time and moves one whole step, either way", () =>
{
	const desk = drawn_desk();
	const draw = desk_draw_steps(desk);

	desk_place_bot(desk, "bot.breadth");
	desk_seek(desk, draw + 4.4);
	desk_step(desk, 1);
	assert.equal(desk.paused, true);
	assert.equal(desk_position(desk), draw + 5);
	desk_step(desk, 1);
	assert.equal(desk_position(desk), draw + 6);
	desk_step(desk, -1);
	desk_step(desk, -1);
	assert.equal(desk_position(desk), draw + 4);
	/* a step back from the start of the race goes into the drawing */
	desk_seek(desk, draw);
	desk_step(desk, -1);
	assert.equal(desk_is_drawn(desk), false);
});

test("B14 playing from the end of the show starts the race again", () =>
{
	const desk = drawn_desk();

	desk_place_bot(desk, "bot.breadth");
	desk_seek(desk, 1e9);
	desk_pause(desk, true);
	desk_pause(desk, false);
	assert.equal(desk_race_time(desk), 0);
	assert.equal(desk_is_moving(desk), true);
});

test("B15 chips are applied after the map is drawn, in one fixed order, and"
	+ " come off again", () =>
{
	const desk = drawn_desk();
	const plain = desk_draw_steps(desk);

	desk_toggle_chip(desk, "chip.braid");
	assert.ok(desk_draw_steps(desk) > plain);
	assert.equal(judge_maze(desk.carving!.maze).dead_ends, 0);
	assert.equal(desk_is_drawn(desk), false);
	desk_toggle_chip(desk, "chip.holes");
	desk_toggle_chip(desk, "chip.42");
	assert.equal(judge_maze(desk.carving!.maze).dead_ends, 0);
	assert.equal(judge_maze(desk.carving!.maze).has_42, true);
	desk_toggle_chip(desk, "chip.braid");
	assert.ok(judge_maze(desk.carving!.maze).dead_ends > 2);
	desk_toggle_chip(desk, "chip.nothing");
	assert.match(desk.refused, /does nothing yet/);
});

test("B16 the entry and the exit move, and a bad place is refused in"
	+ " words", () =>
{
	const desk = drawn_desk();

	desk_place_bot(desk, "bot.breadth");
	desk_move_end(desk, 0, 150);
	assert.equal(desk.carving!.maze.entry, 150);
	assert.equal(desk.bots[0].solving.route[0], 150);
	desk_move_end(desk, 1, 150);
	assert.match(desk.refused, /can't be the same cell/);
	desk_move_end(desk, 1, 5000);
	assert.match(desk.refused, /outside the maze/);
	desk_toggle_chip(desk, "chip.42");
	desk_move_end(desk, 1, desk.carving!.maze.blocked.indexOf(1));
	assert.match(desk.refused, /part of the 42/);
	assert.equal(desk.exit, 299);
	desk_toggle_chip(desk, "chip.42");
	desk_move_end(desk, 1, 127);
	desk_toggle_chip(desk, "chip.42");
	assert.match(desk.refused, /where the 42 goes/);
	assert.deepEqual(desk.chips, []);
});

test("B17 a maze from a file is on the desk at once and is not changed", () =>
{
	const desk = drawn_desk();
	const text = output_text(desk.carving!.maze, [0]);
	const maze = output_read(text).maze!;

	desk_place_bot(desk, "bot.breadth");
	desk_place_file(desk, maze);
	assert.equal(desk.map_id, DESK_FILE_MAP);
	assert.equal(desk_is_drawn(desk), true);
	assert.equal(desk.carving!.maze, maze);
	assert.equal(desk.bots.length, 1);
	desk_toggle_chip(desk, "chip.braid");
	assert.match(desk.refused, /came from a file/);
	desk_reseed(desk, 3);
	assert.match(desk.refused, /not drawn again/);
	desk_move_end(desk, 0, 4);
	assert.match(desk.refused, /come from its file/);
	assert.equal(desk.carving!.maze, maze);
	desk_place_map(desk, "map.prim");
	assert.equal(desk.map_id, "map.prim");
	assert.equal(desk_is_drawn(desk), false);
});

test("B18 a walking bot has arrived when its walk ends", () =>
{
	const desk = drawn_desk();

	desk_place_bot(desk, "bot.hand_left");
	const bot = desk.bots[0];
	const steps = bot.solving.looks.length - 1;

	assert.equal(desk_length(desk), desk_draw_steps(desk) + steps);
	desk_seek(desk, desk_draw_steps(desk) + steps - 1);
	assert.equal(desk_bot_status(desk, bot).phase, "looking");
	assert.equal(desk_bot_status(desk, bot).looking, steps - 1);
	desk_seek(desk, desk_draw_steps(desk) + steps);
	assert.equal(desk_bot_status(desk, bot).phase, "arrived");
	assert.equal(desk_bot_status(desk, bot).total_steps, steps);
	assert.equal(desk_bot_status(desk, bot).walked,
		bot.solving.route.length - 1);
});

test("B19 a desk that follows another is as far on; keeping a pace moves"
	+ " nothing", () =>
{
	const lead = drawn_desk();
	const desk = drawn_desk();

	desk_place_bot(lead, "bot.breadth");
	desk_place_bot(desk, "bot.breadth");
	desk_tick(lead, 700);
	desk_follow(desk, lead);
	assert.equal(desk_race_time(desk), desk_race_time(lead));
	desk_keep_pace(desk, 2, true);
	assert.deepEqual([desk.pace, desk.paused, desk_race_time(desk)],
		[2, true, desk_race_time(lead)]);
	desk_race_to(desk, 4000);
	assert.equal(desk_race_time(desk), 4);
});

test("B20 the desk says which steps the map made and which each chip made",
	() =>
{
	const desk = drawn_desk();
	const map_steps = desk.carving!.steps.length;

	assert.deepEqual(desk.parts,
		[{ card_id: desk.map_id, from: 0, to: map_steps }]);
	desk_toggle_chip(desk, "chip.braid");
	assert.deepEqual(desk.parts.map((part) => part.card_id),
		[desk.map_id, "chip.braid"]);
	assert.equal(desk.parts[1].from, desk.parts[0].to);
	assert.equal(desk.parts[1].to, desk.carving!.steps.length);
	assert.ok(desk.parts[1].to > desk.parts[1].from);
});

test("B21 a card on the desk says what it is doing right now", () =>
{
	const desk = desk_create(3);

	desk_place_map(desk, "map.backtracker");
	desk_toggle_chip(desk, "chip.braid");
	assert.deepEqual(desk_trace(desk, "map.backtracker"), ["setup"]);
	assert.deepEqual(desk_trace(desk, "chip.braid"), []);
	assert.deepEqual(desk_trace(desk, "map.prim"), []);
	desk_seek(desk, desk.parts[1].from + 0.5);
	assert.deepEqual(desk_trace(desk, "map.backtracker"), ["done"]);
	assert.equal(desk_trace(desk, "chip.braid")[0], "open");
	desk_tick(desk, 60000);
	assert.deepEqual(desk_trace(desk, "chip.braid"), ["done"]);
	desk_place_bot(desk, "bot.breadth");
	assert.deepEqual(desk_trace(desk, "bot.breadth"), ["setup"]);
	desk_tick(desk, 200);
	assert.equal(desk_trace(desk, "bot.breadth")[0], "look");
	desk_tick(desk, 600000);
	assert.deepEqual(desk_trace(desk, "bot.breadth"), ["done"]);
});

test("B22 stepping moves one whole step each time, whatever the number of"
	+ " steps of the drawing", () =>
{
	for (const map_id of ["map.backtracker", "map.aldous", "map.kruskal"])
	{
		const desk = desk_create(11);

		desk_place_map(desk, map_id);
		for (let step = 1; step <= 7; step++)
		{
			desk_step(desk, 1);
			assert.equal(Math.floor(desk_carve_time(desk)), step, map_id);
		}
		desk_step(desk, -1);
		desk_step(desk, -1);
		assert.equal(Math.floor(desk_carve_time(desk)), 5, map_id);
	}
});
