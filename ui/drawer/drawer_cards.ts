/* ui/drawer/drawer_cards.ts: builds the rack: one tray per kind of card, and
   per card its picture, its name, its mark and a button to read about it. */

import type { t_card, t_card_kind } from "#shared";
import { catalog_cards, catalog_mark_words } from "#catalog";
import { carve_draw } from "#core/carve";

/* The trays, in order. A new kind of card is a new row here (FLOW-4). */
const TRAYS: readonly (readonly [t_card_kind, string])[] =
	[["map", "Maps"], ["bot", "Bots"], ["chip", "Chips"]];
const THUMB_WIDE = 9;
const THUMB_HIGH = 6;

/* A small real maze drawn by the card's own method, so the picture shows
   the texture that method leaves. */
function map_picture(card: t_card): string
{
	const carving = carve_draw(card.id,
	{
		width: THUMB_WIDE, height: THUMB_HIGH, seed: 5, engraved: false,
		entry: 0, exit: THUMB_WIDE * THUMB_HIGH - 1,
	});
	let path = "";

	if (carving === null)
		return "";
	carving.maze.walls.forEach((wall, cell) =>
	{
		const x = cell % THUMB_WIDE;
		const y = Math.floor(cell / THUMB_WIDE);

		if ((wall & 1) !== 0)
			path += `M${x} ${y}h1`;
		if ((wall & 8) !== 0)
			path += `M${x} ${y}v1`;
		if ((wall & 2) !== 0 && x === THUMB_WIDE - 1)
			path += `M${x + 1} ${y}v1`;
		if ((wall & 4) !== 0 && y === THUMB_HIGH - 1)
			path += `M${x} ${y + 1}h1`;
	});
	return `<svg viewBox="-0.3 -0.3 ${THUMB_WIDE + 0.6} ${THUMB_HIGH + 0.6}"`
		+ ` aria-hidden="true"><path d="${path}"/></svg>`;
}

function card_picture(card: t_card): string
{
	if (card.kind === "map")
		return map_picture(card);
	if (card.symbol !== "")
		return `<svg class="sign" viewBox="0 0 24 24" aria-hidden="true">`
			+ `<path d="${card.symbol}"/></svg>`;
	return `<span class="stamp">42</span>`;
}

/* A card is two buttons side by side in one place of the rack: the card
   itself, which plays it, and a small one that only tells about it. */
function card_html(card: t_card): string
{
	return `<div class="place" data-kind="${card.kind}">`
		+ `<button type="button" class="card" data-card="${card.id}"`
		+ ` data-kind="${card.kind}" aria-pressed="false">`
		+ `<span class="picture">${card_picture(card)}</span>`
		+ `<span class="name">${card.name}</span>`
		+ `<span class="mark" data-mark="${card.mark}">`
		+ `${catalog_mark_words(card.mark, false)}</span></button>`
		+ `<button type="button" class="about" data-about="${card.id}"`
		+ ` aria-label="About ${card.name}">?</button></div>`;
}

function tray_html(kind: t_card_kind, title: string): string
{
	const cards = catalog_cards(kind);

	return `<section class="tray" data-tray="${kind}"`
		+ ` style="--cards: ${cards.length}">`
		+ `<h2>${title} <span class="count">${cards.length}</span></h2>`
		+ `<div class="shelf">`
		+ `<button type="button" class="scroll" data-scroll="-1"`
		+ ` aria-label="Earlier ${title.toLowerCase()}" hidden>&lsaquo;</button>`
		+ `<div class="cards">${cards.map(card_html).join("")}</div>`
		+ `<button type="button" class="scroll" data-scroll="1"`
		+ ` aria-label="More ${title.toLowerCase()}" hidden>&rsaquo;</button>`
		+ `</div></section>`;
}

/* The whole rack as HTML. */
export function drawer_html(): string
{
	return TRAYS.map(([kind, title]) => tray_html(kind, title)).join("");
}
