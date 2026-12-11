/* tests/ui/board/board.test.ts: the behaviours of ui/board/CONTRACT.md. */

import { test } from "node:test";
import assert from "node:assert/strict";
import { board_html, board_rows } from "#ui/board";
import {
	desk_create, desk_place_bot, desk_place_map, desk_tick, type t_desk,
} from "#ui/desk";

function racing_desk(): t_desk
{
	const desk = desk_create(42);

	desk_place_map(desk, "map.prim");
	desk_tick(desk, 60000);
	desk_place_bot(desk, "bot.breadth");
	desk_place_bot(desk, "bot.depth");
	return desk;
}

test("B1 a row tells looking from arrived", () =>
{
	const desk = racing_desk();

	desk_tick(desk, 500);
	const looking = board_rows(desk)[0];

	assert.equal(looking.name, "Breadth-first");
	assert.equal(looking.headline, "Looking for the exit");
	assert.match(looking.detail, /^\d+ looks\.$/);
	desk_tick(desk, 600000);
	const arrived = board_rows(desk)[0];

	assert.match(arrived.headline, /^Arrived after \d+ moves$/);
	assert.match(arrived.detail, /\d+ looks\. Route of \d+ steps/);
});

test("B2 a row says whether the route is the shortest", () =>
{
	const desk = racing_desk();

	desk_tick(desk, 600000);
	assert.match(board_rows(desk)[0].detail, /the shortest there is/);
	desk.bots[1] = { ...desk.bots[1], extra_steps: 12 };
	assert.match(board_rows(desk)[1].detail, /12 longer than the shortest/);
});

test("B3 the fewest moves takes place 1; under way is place 0", () =>
{
	const desk = racing_desk();

	desk_tick(desk, 300);
	assert.deepEqual(board_rows(desk).map((row) => row.place), [0, 0]);
	desk_tick(desk, 600000);
	const rows = board_rows(desk);
	const moves = rows.map((row) => Number(/\d+/.exec(row.headline)![0]));

	assert.deepEqual([...rows.map((row) => row.place)].sort(), [1, 2]);
	assert.equal(rows[0].place === 1, moves[0] <= moves[1]);
});

test("B4 a bot with no way says so and has no place", () =>
{
	const desk = racing_desk();

	desk.bots[0] = {
		id: "bot.breadth", slot: 0,
		solving: { looks: [0, 1], route: [], walks: false },
		extra_steps: -1,
	};
	desk_tick(desk, 600000);
	assert.equal(board_rows(desk)[0].headline, "Never reached the exit");
	assert.equal(board_rows(desk)[0].place, 0);
});

test("B5 a walking bot's row counts its steps and names its route as the"
	+ " walk with the detours cut out", () =>
{
	const desk = racing_desk();

	desk_place_bot(desk, "bot.hand_left");
	desk_tick(desk, 300);
	const walking = board_rows(desk)[2];

	assert.equal(walking.headline, "Walking the maze");
	assert.match(walking.detail, /^Walked \d+ steps\.$/);
	desk_tick(desk, 600000);
	const arrived = board_rows(desk)[2];
	const steps = desk.bots[2].solving.looks.length - 1;

	assert.equal(arrived.headline, `Arrived after ${steps} moves`);
	assert.match(arrived.detail,
		/^Walked \d+ steps\. Detours cut out: route of \d+ steps/);
});

test("B6 a shown row has the sign in the bot's colour, the name, the words,"
	+ " the place and a key that ejects it; no rows give nothing", () =>
{
	const desk = racing_desk();
	let html: string;

	desk_tick(desk, 600000);
	html = board_html(board_rows(desk));
	assert.match(html, /^<ol class="race"><li data-bot="bot.breadth"/);
	assert.match(html, /--ball: var\(--bot-1\)/);
	assert.match(html, /<b>Breadth-first<\/b>/);
	assert.match(html, /<span class="headline">Arrived after \d+ moves/);
	assert.match(html, /<span class="place">[12]<\/span>/);
	assert.match(html, /data-remove="bot.depth" aria-label="Eject /);
	assert.equal(board_html([]), "");
});
