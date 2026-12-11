/* ui/stage/stage.ts: the maps on the screen (up to four desks), which of
   them the next card goes to, and the requests that change that. Each desk
   keeps its own map, chips and bots; the stage is the only one that sends
   them requests (FLOW-1). */

import type { t_maze } from "#shared";
import { catalog_card } from "#catalog";
import {
	DESK_FILE_MAP, desk_clear, desk_create, desk_move_end, desk_place_bot,
	desk_place_file, desk_place_map, desk_remove_bot, desk_reseed,
	desk_toggle_chip, type t_desk,
} from "#ui/desk";
import { stage_settle } from "./stage_clock.ts";

export const STAGE_MAPS_MAX = 4;
/* in place of the number of a map: every map, and the floor beside them
   (there a map card makes one more map, any other card goes to every
   map) */
export const STAGE_ALL = -1;
export const STAGE_BESIDE = -2;

export type t_stage =
{
	desks: t_desk[];
	/* the map the next clicked card goes to; STAGE_ALL for every one */
	picked: number;
	/* one clock for every map: row of DESK_PACES, and whether time
	   stands still */
	pace: number;
	paused: boolean;
	/* the last request that was refused, in words; "" when none */
	refused: string;
};

/* Where a played card goes: the number of a map, STAGE_ALL or
   STAGE_BESIDE, and whether it was dropped there by hand (a dropped card
   only goes in). */
export type t_stage_drop =
{
	readonly at: number;
	readonly dropped: boolean;
};

export function stage_create(seed: number): t_stage
{
	return { desks: [desk_create(seed)], picked: 0, pace: 1, paused: false,
		refused: "" };
}

/* The map a single thing is shown for or done to: the picked one, or
   the first when every map is picked. */
export function stage_desk(stage: t_stage): t_desk
{
	return stage.desks[stage.picked] ?? stage.desks[0];
}

/* The maps the next clicked card goes to. */
export function stage_targets(stage: t_stage): t_desk[]
{
	return stage.picked === STAGE_ALL ? stage.desks : [stage_desk(stage)];
}

/* Every card on one desk, with its place there (-1: it has none). */
export function stage_desk_cards(desk: t_desk): Map<string, number>
{
	const cards = new Map<string, number>();

	if (desk.map_id !== "")
		cards.set(desk.map_id, -1);
	for (const chip of desk.chips)
		cards.set(chip, -1);
	for (const bot of desk.bots)
		cards.set(bot.id, bot.slot);
	return cards;
}

/* Every card that is on the screen, on any map, with its place there: the
   place it has on the picked map when it is on it, else on the first map
   that has it. The rack shows these as out of the drawer. */
export function stage_loaded(stage: t_stage): Map<string, number>
{
	const picked = stage_desk(stage);
	const desks = [...stage.desks.filter((desk) => desk !== picked), picked];

	return new Map(desks.flatMap((desk) => [...stage_desk_cards(desk)]));
}

/* Would a click take this card out? It is "in" when it is on every map
   the next clicked card goes to. */
export function stage_is_in(stage: t_stage, card_id: string): boolean
{
	return stage_targets(stage).every(
		(desk) => stage_desk_cards(desk).has(card_id));
}

/* Ends a request: the refusal of the first desk that refused becomes the
   stage's, and every map keeps the one clock. */
function done(stage: t_stage, asked: readonly t_desk[]): void
{
	stage.refused = asked.find((desk) => desk.refused !== "")?.refused
		?? stage.refused;
	stage_settle(stage);
}

export function stage_pick(stage: t_stage, at: number): void
{
	if (at === STAGE_ALL || (at >= 0 && at < stage.desks.length))
		stage.picked = at;
}

/* Adds an empty place for a map, like the picked one (same seed, same
   entry and exit), and picks it. Gives its number, or -1 when the screen
   is full. */
export function stage_add(stage: t_stage): number
{
	const like = stage_desk(stage);
	const desk = desk_create(like.seed);

	stage.refused = "";
	if (stage.desks.length >= STAGE_MAPS_MAX)
	{
		stage.refused = `The screen holds ${STAGE_MAPS_MAX} maps.`
			+ " Take one away first.";
		return -1;
	}
	/* the exit first and again last: one of the two may be in the way of
	   the other until it has moved */
	desk_move_end(desk, 1, like.exit);
	desk_move_end(desk, 0, like.entry);
	desk_move_end(desk, 1, like.exit);
	stage.desks.push(desk);
	stage.picked = stage.desks.length - 1;
	stage_settle(stage);
	return stage.picked;
}

/* Takes a map away, with its chips and its bots. The last place is never
   taken away: it is emptied. */
export function stage_close(stage: t_stage, at: number): void
{
	stage.refused = "";
	if (at < 0 || at >= stage.desks.length)
		return;
	if (stage.desks.length === 1)
		desk_clear(stage.desks[0]);
	else
	{
		stage.desks.splice(at, 1);
		if (stage.picked > at || stage.picked >= stage.desks.length)
			stage.picked--;
	}
	stage_settle(stage);
}

/* Takes everything off: one empty place is left. */
export function stage_clear(stage: t_stage): void
{
	stage.refused = "";
	stage.desks = [stage.desks[0]];
	stage.picked = 0;
	stage.paused = false;
	desk_clear(stage.desks[0]);
	stage_settle(stage);
}

/* The desks a card is played on, and the map that is picked for it. */
function drop_desks(stage: t_stage, kind: string, drop: t_stage_drop)
	: t_desk[]
{
	const with_map = stage.desks.filter((desk) => desk.carving !== null);
	const empty = stage.desks.findIndex((desk) => desk.carving === null);

	/* beside the maps: a map card takes an empty place, or makes one */
	if (drop.at === STAGE_BESIDE && kind === "map")
	{
		if (empty === -1)
			return stage_add(stage) === -1 ? [] : [stage_desk(stage)];
		stage.picked = empty;
		return [stage.desks[empty]];
	}
	if (drop.at >= 0 && drop.at < stage.desks.length)
	{
		stage.picked = drop.at;
		return [stage.desks[drop.at]];
	}
	if (drop.at >= 0)
		return [];
	/* every map: a bot or a chip goes to the places that have one */
	return kind === "map" || with_map.length === 0 ? stage.desks : with_map;
}

/* What letting a carried card go at `at` would do, in a few words; ""
   when it would do nothing. */
export function stage_offer(stage: t_stage, card_id: string, at: number)
	: string
{
	const kind = catalog_card(card_id)?.kind ?? "";
	const desk = stage.desks[at];
	const many = stage.desks.length > 1;
	const room = stage.desks.length < STAGE_MAPS_MAX
		|| stage.desks.some((one) => one.carving === null);

	if (kind === "" || (desk === undefined && at >= 0))
		return "";
	if (kind === "map" && desk === undefined)
	{
		if (at === STAGE_ALL)
			return "Draw it on every map";
		if (!room)
			return `The screen holds ${STAGE_MAPS_MAX} maps`;
		return stage.desks.every((one) => one.carving === null)
			? "Draw it here" : "Add as another map";
	}
	if (kind === "map")
	{
		if (desk.map_id === card_id)
			return "Already here";
		if (desk.carving === null)
			return "Draw it here";
		return `Replace ${desk.map_id === DESK_FILE_MAP ? "your maze"
			: catalog_card(desk.map_id)?.name ?? "this map"}`;
	}
	if (desk !== undefined && desk.carving === null)
		return "No map here yet";
	return many ? (desk === undefined ? "Load on every map"
		: `Load on map ${at + 1}`) : "Load";
}

/* Plays a card. One rule for every kind: a card that is out goes in, a
   card that is in comes out. On several maps it is "in" when it is on
   every one of them; else it goes in where it is missing. */
export function stage_play(stage: t_stage, card_id: string,
	drop: t_stage_drop): void
{
	const kind = catalog_card(card_id)?.kind ?? "";
	const desks = kind === "" ? [] : drop_desks(stage, kind, drop);
	const has = (desk: t_desk): boolean =>
		stage_desk_cards(desk).has(card_id);
	const is_in = desks.length > 0 && desks.every(has);

	if (desks.length === 0 || (is_in && drop.dropped && kind !== "bot"))
		return;
	stage.refused = "";
	stage.paused = false;
	for (const desk of desks)
	{
		if (kind === "map" && is_in)
			desk_clear(desk);
		else if (kind === "map" && !has(desk))
			desk_place_map(desk, card_id);
		else if (kind === "bot" && is_in && !drop.dropped)
			desk_remove_bot(desk, card_id);
		else if (kind === "bot")
			desk_place_bot(desk, card_id);
		else if (kind === "chip" && (is_in || !has(desk)))
			desk_toggle_chip(desk, card_id);
	}
	done(stage, desks);
}

export function stage_remove_bot(stage: t_stage, at: number, bot_id: string)
	: void
{
	stage.refused = "";
	if (stage.desks[at] !== undefined)
		desk_remove_bot(stage.desks[at], bot_id);
	stage_settle(stage);
}

/* Moves the entry (`which` 0) or the exit (1) of one map to `cell`. */
export function stage_move_end(stage: t_stage, at: number,
	end: readonly [which: number, cell: number]): void
{
	const desk = stage.desks[at];

	stage.refused = "";
	if (desk === undefined)
		return;
	stage.paused = false;
	desk_move_end(desk, end[0], end[1]);
	done(stage, [desk]);
}

/* Draws the picked maps again from another seed. */
export function stage_reseed(stage: t_stage, seed: number): void
{
	const desks = stage_targets(stage);

	stage.refused = "";
	stage.paused = false;
	for (const desk of desks)
		desk_reseed(desk, seed);
	done(stage, desks);
}

/* Puts a maze read from a visitor's file in the picked place. */
export function stage_place_file(stage: t_stage, maze: t_maze): void
{
	stage.refused = "";
	stage.paused = false;
	stage.picked = stage.desks.indexOf(stage_desk(stage));
	desk_place_file(stage_desk(stage), maze);
	done(stage, [stage_desk(stage)]);
}
