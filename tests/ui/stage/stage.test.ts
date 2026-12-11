/* tests/ui/stage/stage.test.ts: the behaviours of ui/stage/CONTRACT.md. */

import { test } from "node:test";
import assert from "node:assert/strict";
import { desk_is_drawn, desk_race_time } from "#ui/desk";
import {
	STAGE_ALL, STAGE_BESIDE, stage_add, stage_clear, stage_close, stage_create,
	stage_is_drawn, stage_length, stage_loaded, stage_move_end, stage_pause,
	stage_is_in, stage_offer, stage_pick, stage_play, stage_position,
	stage_seek, stage_set_pace, stage_step, stage_tick, type t_stage,
} from "#ui/stage";

const CLICK = { at: 0, dropped: false };

/* Two maps on the screen, both drawn. */
function two_maps(): t_stage
{
	const stage = stage_create(7);

	stage_play(stage, "map.prim", CLICK);
	stage_play(stage, "map.kruskal", { at: STAGE_BESIDE, dropped: true });
	stage_tick(stage, 60000);
	return stage;
}

test("B1 a map played beside the maps takes an empty place, or adds one"
	+ " like the picked map; a fifth is refused", () =>
{
	const stage = stage_create(7);
	const beside = { at: STAGE_BESIDE, dropped: true };

	/* the one empty place is used first */
	stage_play(stage, "map.prim", beside);
	assert.deepEqual(stage.desks.map((desk) => desk.map_id), ["map.prim"]);
	stage_move_end(stage, 0, [0, 5]);
	stage_play(stage, "map.kruskal", beside);
	assert.deepEqual(stage.desks.map((desk) => desk.map_id),
		["map.prim", "map.kruskal"]);
	assert.equal(stage.picked, 1);
	assert.deepEqual([stage.desks[1].seed, stage.desks[1].entry], [7, 5]);
	/* an added empty place takes the next map */
	stage_add(stage);
	stage_pick(stage, 0);
	stage_play(stage, "map.wilson", beside);
	assert.deepEqual(stage.desks.map((desk) => desk.map_id),
		["map.prim", "map.kruskal", "map.wilson"]);
	assert.equal(stage.picked, 2);
	stage_play(stage, "map.eller", beside);
	stage_play(stage, "map.sidewinder", beside);
	assert.equal(stage.desks.length, 4);
	assert.match(stage.refused, /holds 4 maps/);
	assert.equal(stage_add(stage), -1);
});

test("B2 a card played on one map changes only that map and picks it;"
	+ " a new map keeps the bots", () =>
{
	const stage = two_maps();

	stage_play(stage, "bot.breadth", { at: 0, dropped: true });
	assert.deepEqual(stage.desks.map((desk) => desk.bots.length), [1, 0]);
	assert.equal(stage.picked, 0);
	stage_play(stage, "map.wilson", { at: 0, dropped: true });
	assert.deepEqual(stage.desks.map((desk) => desk.map_id),
		["map.wilson", "map.kruskal"]);
	assert.equal(stage.desks[0].bots.length, 1);
});

test("B3 on every map a card goes in where it is missing, and comes out"
	+ " of all when it is on all; places with no map are skipped", () =>
{
	const stage = two_maps();
	const all = { at: STAGE_ALL, dropped: false };

	stage_add(stage);
	stage_play(stage, "bot.breadth", { at: 0, dropped: false });
	stage_play(stage, "bot.breadth", all);
	assert.deepEqual(stage.desks.map((desk) => desk.bots.length), [1, 1, 0]);
	assert.equal(stage.refused, "");
	stage_play(stage, "bot.breadth", all);
	assert.deepEqual(stage.desks.map((desk) => desk.bots.length), [0, 0, 0]);
	stage_play(stage, "chip.42", all);
	assert.deepEqual(stage.desks.map((desk) => desk.chips.length), [1, 1, 0]);
	/* dropped beside the maps is the same as on every map */
	stage_pick(stage, 0);
	stage_play(stage, "bot.depth", { at: STAGE_BESIDE, dropped: true });
	assert.deepEqual(stage.desks.map((desk) => desk.bots.length), [1, 1, 0]);
	stage_play(stage, "map.prim", all);
	assert.deepEqual(stage.desks.map((desk) => desk.map_id),
		["map.prim", "map.prim", "map.prim"]);
});

test("B4 a card dropped where it already is does not come out", () =>
{
	const stage = two_maps();

	stage_play(stage, "bot.breadth", { at: 1, dropped: true });
	stage_play(stage, "bot.breadth", { at: 1, dropped: true });
	stage_play(stage, "map.kruskal", { at: 1, dropped: true });
	assert.deepEqual([stage.desks[1].map_id, stage.desks[1].bots.length],
		["map.kruskal", 1]);
});

test("B5 a map taken away leaves the others; the last one is emptied;"
	+ " clearing leaves one empty screen", () =>
{
	const stage = two_maps();

	stage_close(stage, 1);
	assert.deepEqual([stage.desks.length, stage.picked, stage.desks[0].map_id],
		[1, 0, "map.prim"]);
	stage_close(stage, 0);
	assert.deepEqual([stage.desks.length, stage.desks[0].map_id], [1, ""]);
	stage_play(stage, "map.prim", CLICK);
	stage_add(stage);
	stage_clear(stage);
	assert.deepEqual([stage.desks.length, stage.picked, stage.desks[0].map_id],
		[1, 0, ""]);
});

test("B6 no race runs until every map is drawn; then every race is as far"
	+ " on", () =>
{
	const stage = stage_create(7);

	stage_play(stage, "map.prim", CLICK);
	stage_tick(stage, 60000);
	stage_play(stage, "bot.breadth", CLICK);
	stage_play(stage, "map.kruskal", { at: STAGE_BESIDE, dropped: true });
	stage_play(stage, "bot.depth", { at: 1, dropped: true });
	stage_tick(stage, 300);
	assert.deepEqual(stage.desks.map(desk_is_drawn), [true, false]);
	assert.deepEqual(stage.desks.map(desk_race_time), [0, 0]);
	stage_tick(stage, 60000);
	assert.equal(stage_is_drawn(stage), true);
	stage_tick(stage, 500);
	assert.ok(desk_race_time(stage.desks[0]) > 0);
	assert.equal(desk_race_time(stage.desks[0]),
		desk_race_time(stage.desks[1]));
});

test("B7 a bot going in on one map starts every race over", () =>
{
	const stage = two_maps();

	stage_play(stage, "bot.breadth", { at: 0, dropped: true });
	stage_play(stage, "bot.breadth", { at: 1, dropped: true });
	stage_tick(stage, 500);
	assert.ok(desk_race_time(stage.desks[0]) > 0);
	stage_play(stage, "bot.depth", { at: 1, dropped: true });
	assert.deepEqual(stage.desks.map(desk_race_time), [0, 0]);
});

test("B8 a seek or a step stops time and puts every map at that point;"
	+ " pace and pause are every screen's", () =>
{
	const stage = two_maps();

	stage_play(stage, "bot.breadth", { at: STAGE_ALL, dropped: false });
	stage_seek(stage, stage_length(stage) - 3);
	assert.equal(stage.paused, true);
	assert.equal(desk_race_time(stage.desks[0]),
		desk_race_time(stage.desks[1]));
	assert.equal(stage_position(stage), stage_length(stage) - 3);
	stage_step(stage, 1);
	assert.equal(stage_position(stage), stage_length(stage) - 2);
	stage_seek(stage, 10);
	assert.deepEqual(stage.desks.map(desk_is_drawn), [false, false]);
	assert.equal(stage.desks[0].carve_ppm, stage.desks[1].carve_ppm);
	stage_set_pace(stage, 2);
	stage_pause(stage, false);
	assert.deepEqual(stage.desks.map((desk) => [desk.pace, desk.paused]),
		[[2, false], [2, false]]);
});

test("B9 loaded cards are those on any map; a card is in for a click only"
	+ " when it is on every map the click goes to", () =>
{
	const stage = two_maps();

	stage_play(stage, "bot.breadth", { at: STAGE_ALL, dropped: false });
	stage_play(stage, "bot.depth", { at: 1, dropped: true });
	stage_pick(stage, 0);
	assert.deepEqual([...stage_loaded(stage).keys()].sort(),
		["bot.breadth", "bot.depth", "map.kruskal", "map.prim"]);
	/* the place of a bot is the one it has on the picked map */
	assert.equal(stage_loaded(stage).get("bot.depth"), 1);
	assert.equal(stage_loaded(stage).get("bot.breadth"), 0);
	assert.ok(!stage_is_in(stage, "bot.depth"));
	assert.ok(stage_is_in(stage, "bot.breadth"));
	stage_pick(stage, 1);
	assert.ok(stage_is_in(stage, "bot.depth"));
	stage_pick(stage, STAGE_ALL);
	assert.ok(!stage_is_in(stage, "bot.depth"));
	assert.ok(stage_is_in(stage, "bot.breadth"));
});

test("B10 a desk's refusal is the stage's, in the same words", () =>
{
	const stage = stage_create(7);

	stage_play(stage, "bot.breadth", CLICK);
	assert.match(stage.refused, /^Load a map first\./);
	stage_play(stage, "map.prim", CLICK);
	assert.equal(stage.refused, "");
});

test("B11 the stage says what letting a carried card go would do", () =>
{
	const stage = stage_create(7);
	const offer = (card_id: string, at: number): string =>
		stage_offer(stage, card_id, at);

	assert.equal(offer("map.prim", STAGE_BESIDE), "Draw it here");
	assert.equal(offer("map.prim", 0), "Draw it here");
	assert.equal(offer("bot.breadth", 0), "No map here yet");
	stage_play(stage, "map.prim", CLICK);
	assert.equal(offer("map.prim", 0), "Already here");
	assert.equal(offer("map.kruskal", 0), "Replace Prim");
	assert.equal(offer("map.kruskal", STAGE_BESIDE), "Add as another map");
	assert.equal(offer("bot.breadth", 0), "Load");
	assert.equal(offer("bot.breadth", STAGE_BESIDE), "Load");
	stage_play(stage, "map.kruskal", { at: STAGE_BESIDE, dropped: true });
	assert.equal(offer("bot.breadth", 1), "Load on map 2");
	assert.equal(offer("chip.42", STAGE_BESIDE), "Load on every map");
	assert.equal(offer("bot.breadth", STAGE_ALL), "Load on every map");
	assert.equal(offer("bot.breadth", 7), "");
	assert.equal(offer("no.card", 0), "");
	stage_add(stage);
	stage_add(stage);
	assert.equal(offer("map.wilson", STAGE_BESIDE), "Add as another map");
	stage_play(stage, "map.wilson", { at: 2, dropped: true });
	stage_play(stage, "map.eller", { at: 3, dropped: true });
	assert.equal(offer("map.sidewinder", STAGE_BESIDE),
		"The screen holds 4 maps");
});
