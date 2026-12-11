/* catalog/index.ts: what the catalog folder publishes. */

import type { t_card, t_card_kind, t_card_mark } from "#shared";
import { CATALOG_CARDS, CATALOG_MARKS } from "./catalog_cards.ts";

/* Every card of one kind, in rack order. */
export function catalog_cards(kind: t_card_kind): readonly t_card[]
{
	return CATALOG_CARDS.filter((card) => card.kind === kind);
}

/* The card with this id, or null. */
export function catalog_card(id: string): t_card | null
{
	return CATALOG_CARDS.find((card) => card.id === id) ?? null;
}

/* The card `step` places after this one in the whole catalog, going round
   at the ends; null when the id is unknown. */
export function catalog_neighbour(id: string, step: number): t_card | null
{
	const at = CATALOG_CARDS.findIndex((card) => card.id === id);
	const count = CATALOG_CARDS.length;

	if (at < 0)
		return null;
	return CATALOG_CARDS[(((at + step) % count) + count) % count];
}

/* A mark in words: `whole` false gives the word for a card ("Fits"), true
   the sentence ("Fits the subject"). */
export function catalog_mark_words(mark: t_card_mark, whole: boolean): string
{
	return CATALOG_MARKS[mark][whole ? 1 : 0];
}
