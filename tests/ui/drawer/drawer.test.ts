/* tests/ui/drawer/drawer.test.ts: B1, B2, B5 and B6 of
   ui/drawer/CONTRACT.md. B3, B4 and B7 need a browser:
   tests/ui/smoke.test.ts. */

import { test } from "node:test";
import assert from "node:assert/strict";
import { catalog_cards, catalog_mark_words } from "#catalog";
import { drawer_flight_frames, drawer_html } from "#ui/drawer";

test("B1 one tray per kind, one button per card", () =>
{
	const html = drawer_html();

	assert.deepEqual([...html.matchAll(/data-tray="(\w+)"/g)].map((m) => m[1]),
		["map", "bot", "chip"]);
	for (const kind of ["map", "bot", "chip"] as const)
	{
		for (const card of catalog_cards(kind))
		{
			assert.ok(html.includes(`data-card="${card.id}"`), card.id);
			assert.ok(html.includes(`<span class="name">${card.name}</span>`));
		}
	}
	for (const kind of ["map", "bot", "chip"] as const)
		assert.ok(html.includes(`data-tray="${kind}"`)
			&& html.includes(
				`<span class="count">${catalog_cards(kind).length}</span>`));
	assert.equal([...html.matchAll(/data-card=/g)].length,
		catalog_cards("map").length + catalog_cards("bot").length
			+ catalog_cards("chip").length);
});

test("B2 each map card shows a maze drawn by its own method", () =>
{
	const pictures = [...drawer_html().matchAll(
		/<svg viewBox="-0.3[^>]+><path d="([^"]+)"/g)].map((m) => m[1]);

	assert.equal(pictures.length, catalog_cards("map").length);
	assert.equal(new Set(pictures).size, pictures.length);
	for (const picture of pictures)
		assert.ok(picture.length > 100);
});

test("B5 a card shows its mark in a word, a bot shows its sign", () =>
{
	const html = drawer_html();

	for (const kind of ["map", "bot", "chip"] as const)
	{
		for (const card of catalog_cards(kind))
			assert.ok(html.includes(`data-mark="${card.mark}">`
				+ catalog_mark_words(card.mark, false)), card.id);
	}
	for (const bot of catalog_cards("bot"))
		assert.ok(html.includes(`<path d="${bot.symbol}"/>`), bot.id);
});

test("B6 beside every card a button asks about it", () =>
{
	const html = drawer_html();

	for (const kind of ["map", "bot", "chip"] as const)
	{
		for (const card of catalog_cards(kind))
			assert.ok(html.includes(`data-about="${card.id}"`
				+ ` aria-label="About ${card.name}"`), card.id);
	}
});

test("B9 a card flies in from full size to small and flat at the screen,"
	+ " out the other way round, and a dropped card does not travel", () =>
{
	const rack = [100, 700, 120, 140] as const;
	const screen = [500, 300, 80, 80] as const;
	const into = drawer_flight_frames("in", rack, screen);
	const out = drawer_flight_frames("out", screen, rack);
	const drop = drawer_flight_frames("in", screen, screen);

	/* the card is placed by its corner: its middle starts on the rack's */
	assert.equal(into.across[0].transform, "translateX(100px)");
	assert.equal(into.across.at(-1)!.transform, "translateX(480px)");
	assert.match(String(into.up[0].transform), /^translateY\(700px\) scale\(1\)/);
	assert.match(String(into.up.at(-1)!.transform), /scale\(0\.46, 0\.03\)/);
	assert.equal(into.up.at(-1)!.opacity, 0);
	assert.match(String(out.up[0].transform), /scale\(0\.46, 0\.03\)/);
	assert.equal(out.up[0].opacity, 0);
	assert.equal(out.across.at(-1)!.transform, "translateX(100px)");
	assert.match(String(out.up.at(-1)!.transform),
		/^translateY\(700px\) scale\(1\) rotate\(0deg\)$/);
	assert.equal(drop.across[0].transform, drop.across.at(-1)!.transform);
	assert.ok(drop.ms < into.ms);
});
