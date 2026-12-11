/* tests/ui/transport/transport.test.ts: B1 to B5 of
   ui/transport/CONTRACT.md. B6 needs a browser: tests/ui/smoke.test.ts. */

import { test } from "node:test";
import assert from "node:assert/strict";
import {
	transport_can_play, transport_html, transport_words,
	type t_transport_facts,
} from "#ui/transport";

/* A show of 100 steps of drawing and, with a bot, 50 moves of race. */
function facts(position: number, bots: number, has_map = true)
	: t_transport_facts
{
	return {
		has_map, paused: false, position, bots, draw_steps: has_map ? 100 : 0,
		length: has_map ? 100 + (bots > 0 ? 50 : 0) : 0,
	};
}

test("B1 no map: no words, nothing to play", () =>
{
	assert.deepEqual(transport_words(facts(0, 0, false)),
		{ part: "", count: "" });
	assert.equal(transport_can_play(facts(0, 0, false)), false);
});

test("B2 the drawing is named and counted", () =>
{
	assert.deepEqual(transport_words(facts(12.7, 1)),
		{ part: "Drawing the map", count: "step 12 of 100" });
	assert.equal(transport_can_play(facts(12.7, 0)), true);
});

test("B3 the race counts its own moves, and says when it is over", () =>
{
	assert.deepEqual(transport_words(facts(100, 1)),
		{ part: "Race", count: "move 0 of 50" });
	assert.deepEqual(transport_words(facts(131.2, 1)),
		{ part: "Race", count: "move 31 of 50" });
	assert.deepEqual(transport_words(facts(150, 1)),
		{ part: "Race over", count: "50 moves" });
	/* play at the end runs the race again */
	assert.equal(transport_can_play(facts(150, 1)), true);
});

test("B4 a drawn map with no bot has nothing left to play", () =>
{
	assert.deepEqual(transport_words(facts(100, 0)),
		{ part: "Map drawn", count: "100 steps" });
	assert.equal(transport_can_play(facts(100, 0)), false);
});

test("B5 the keys: play, a step each way, the slider, again, the speeds",
	() =>
{
	const html = transport_html(["Slow", "Normal", "Fast"], 1);

	for (const name of ["toggle", "back", "on", "seek", "again", "pace"])
		assert.ok(html.includes(`data-key="${name}"`), name);
	assert.ok(html.includes(`<option value="1" selected>Normal</option>`));
	assert.equal([...html.matchAll(/<option /g)].length, 3);
	assert.equal([...html.matchAll(/aria-label=/g)].length, 4);
});
