/* tests/ui/tutorial/tutorial.test.ts: the behaviours of
   ui/tutorial/CONTRACT.md. */

import { test } from "node:test";
import assert from "node:assert/strict";
import { tutorial_hint, type t_tutorial_facts } from "#ui/tutorial";

function facts(has_map: boolean, bots: number, refused = "")
	: t_tutorial_facts
{
	return { has_map, is_drawn: has_map, bots, refused, holding: "" };
}

test("B1 an empty desk asks for a map, hints on or off", () =>
{
	for (const hints_on of [true, false])
	{
		const hint = tutorial_hint(facts(false, 0), hints_on);

		assert.match(hint.text, /^Load a map/);
		assert.equal(hint.wanted_tray, "map");
		assert.equal(hint.is_refusal, false);
	}
});

test("B2 then a bot, then a second, then nothing", () =>
{
	assert.match(tutorial_hint(facts(true, 0), true).text, /load a bot/);
	assert.equal(tutorial_hint(facts(true, 0), true).wanted_tray, "bot");
	assert.match(tutorial_hint(facts(true, 1), true).text, /second bot/);
	assert.deepEqual(tutorial_hint(facts(true, 2), true),
		{ text: "", wanted_tray: "", is_refusal: false });
});

test("B3 hints off: a desk with a map says nothing", () =>
{
	assert.equal(tutorial_hint(facts(true, 0), false).text, "");
	assert.equal(tutorial_hint(facts(true, 1), false).wanted_tray, "");
});

test("B4 a refusal is always said", () =>
{
	for (const hints_on of [true, false])
	{
		const hint = tutorial_hint(facts(false, 0, "Load a map first."),
			hints_on);

		assert.equal(hint.text, "Load a map first.");
		assert.equal(hint.is_refusal, true);
		assert.equal(hint.wanted_tray, "map");
	}
});

test("B5 an end picked up asks for the cell to move it to", () =>
{
	for (const hints_on of [true, false])
	{
		const hint = tutorial_hint({ has_map: true, is_drawn: true, bots: 2,
			refused: "", holding: "exit" }, hints_on);

		assert.equal(hint.text, "Click the cell the exit should move to.");
		assert.equal(hint.is_refusal, false);
	}
});
