/* tests/catalog/catalog.test.ts: the behaviours of catalog/CONTRACT.md. */

import { test } from "node:test";
import { TRACE_CARVE_TAGS, TRACE_SOLVE_TAGS } from "#core/trace";
import assert from "node:assert/strict";
import type { t_card_kind } from "#shared";
import {
	catalog_card, catalog_cards, catalog_mark_words, catalog_neighbour,
} from "#catalog";
import { carve_ids } from "#core/carve";
import { finish_ids } from "#core/finish";
import { solve_ids, solve_is_shortest } from "#core/solve";

const KINDS: t_card_kind[] = ["map", "bot", "chip"];

test("B1 every id is unique and starts with its kind", () =>
{
	const ids = KINDS.flatMap((kind) => catalog_cards(kind).map((c) => c.id));

	assert.equal(new Set(ids).size, ids.length);
	for (const kind of KINDS)
	{
		for (const card of catalog_cards(kind))
		{
			assert.ok(card.id.startsWith(`${kind}.`), card.id);
			assert.equal(catalog_card(card.id), card);
		}
	}
	assert.equal(catalog_card("map.nothing"), null);
});

test("B2 every map can be drawn, every bot can run and has its own sign",
	() =>
{
	assert.deepEqual(catalog_cards("map").map((c) => c.id), carve_ids());
	assert.deepEqual(catalog_cards("bot").map((c) => c.id), solve_ids());
	const signs = catalog_cards("bot").map((card) => card.symbol);

	for (const sign of signs)
		assert.match(sign, /^M[\d .a-zA-Z-]+$/);
	assert.equal(new Set(signs).size, signs.length);
	assert.deepEqual(catalog_cards("chip").map((c) => c.id).sort(),
		["chip.42", ...finish_ids()].sort());
});

test("B6 a bot is marked as fitting exactly when its route is always a"
	+ " shortest one", () =>
{
	for (const card of catalog_cards("bot"))
		assert.equal(card.mark === "pass", solve_is_shortest(card.id),
			card.id);
});

test("B3 every card has short words", () =>
{
	for (const kind of KINDS)
	{
		for (const card of catalog_cards(kind))
		{
			assert.ok(card.name.length > 0 && card.verdict.length > 0);
			assert.ok(card.text.length > 0 && card.text.length <= 200, card.id);
		}
	}
});

test("B4 every card carries a mark, and a mark has a word and a sentence",
	() =>
{
	for (const kind of KINDS)
	{
		for (const card of catalog_cards(kind))
		{
			assert.ok(catalog_mark_words(card.mark, false).length > 0);
			assert.ok(catalog_mark_words(card.mark, true)
				.includes("the subject"), card.id);
		}
	}
});

test("B5 the neighbours of a card go round the whole catalog", () =>
{
	const first = catalog_cards("map")[0];
	let card = first;
	const seen = new Set<string>();

	do
	{
		seen.add(card.id);
		card = catalog_neighbour(card.id, 1) ?? first;
	}
	while (card !== first);
	assert.equal(seen.size, KINDS.flatMap((k) => catalog_cards(k)).length);
	assert.equal(catalog_neighbour(first.id, -1)?.id,
		catalog_cards("chip").at(-1)?.id);
	assert.equal(catalog_neighbour("bot.nothing", 1), null);
});

test("B7 every card says how it works in steps, and every step that can"
	+ " be lit names a moment the trace really gives", () =>
{
	for (const kind of ["map", "bot", "chip"] as const)
	{
		const tags = kind === "bot" ? TRACE_SOLVE_TAGS : TRACE_CARVE_TAGS;

		for (const card of catalog_cards(kind))
		{
			assert.ok(card.steps.length >= 3, card.id);
			for (const step of card.steps)
			{
				assert.ok(step.words.length > 5, card.id);
				assert.ok(step.on === "" || tags.includes(step.on),
					`${card.id}: ${step.on}`);
			}
			/* a method that runs has at least one line to light */
			assert.ok(card.id === "chip.42"
				|| card.steps.some((step) => step.on !== ""), card.id);
		}
	}
});
