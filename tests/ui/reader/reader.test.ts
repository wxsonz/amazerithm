/* tests/ui/reader/reader.test.ts: B1 to B3 of ui/reader/CONTRACT.md. B4
   needs a browser: tests/ui/smoke.test.ts. */

import { test } from "node:test";
import assert from "node:assert/strict";
import { catalog_card, catalog_mark_words } from "#catalog";
import { reader_html } from "#ui/reader";

const BOT = catalog_card("bot.depth")!;

test("B1 the kind, the name, the text, the verdict and the whole mark", () =>
{
	const html = reader_html(BOT, false);

	assert.ok(html.includes(`<p class="kind">Bot`));
	assert.ok(html.includes(`<h2>${BOT.name}</h2>`));
	assert.ok(html.includes(BOT.text) && html.includes(BOT.verdict));
	assert.ok(html.includes(`data-mark="${BOT.mark}">`
		+ catalog_mark_words(BOT.mark, true)));
});

test("B2 the button says Load, or Eject when the card is on the screen",
	() =>
{
	assert.match(reader_html(BOT, false), /data-play="bot.depth">Load</);
	assert.match(reader_html(BOT, true), /data-play="bot.depth">Eject</);
});

test("B3 one button for the card before, one for the card after", () =>
{
	const html = reader_html(BOT, false);

	assert.ok(html.includes(`data-turn="-1"`));
	assert.ok(html.includes(`data-turn="1"`));
});

test("B5 how the card works is listed step by step, in catalog order", () =>
{
	const html = reader_html(BOT, false);
	const lines = [...html.matchAll(/<li>(.*?)<\/li>/g)].map((one) => one[1]);

	assert.ok(html.includes(`<ol class="steps"`));
	assert.deepEqual(lines, BOT.steps.map((step) => step.words));
	assert.ok(lines.length >= 3);
});
