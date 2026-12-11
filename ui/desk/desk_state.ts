/* ui/desk/desk_state.ts: what is on the desk (one map, its chips, its bots)
   and the requests that change it. Nothing else writes a t_desk (FLOW-1). */

import type { t_carving, t_maze, t_solving } from "#shared";
import { BOTS_MAX, MAZE_HEIGHT, MAZE_WIDTH } from "#shared";
import { carve_draw } from "#core/carve";
import { finish_apply, finish_ids } from "#core/finish";
import { maze_engraving_cells } from "#core/maze";
import { solve_run, solve_shortest_steps } from "#core/solve";

export type t_desk_bot =
{
	readonly id: string;
	/* its place on the screen, 0 to BOTS_MAX - 1: it keeps it, and the
	   colour that goes with it, until it is taken off */
	readonly slot: number;
	readonly solving: t_solving;
	/* steps its route is longer than a shortest one; -1 when it has none */
	readonly extra_steps: number;
};

/* The steps of the drawing one card made: from step `from` up to and not
   including step `to`. */
export type t_desk_part =
{
	readonly card_id: string;
	readonly from: number;
	readonly to: number;
};

export type t_desk =
{
	/* the map card on the desk; "" when the desk is empty; DESK_FILE_MAP
	   when the maze was read from a visitor's file */
	map_id: string;
	seed: number;
	/* the chip cards on the desk */
	chips: string[];
	/* the cells the next map is drawn from and to */
	entry: number;
	exit: number;
	carving: t_carving | null;
	/* who drew which steps of the carving: the map first, then each chip
	   that changes a drawn map */
	parts: t_desk_part[];
	bots: t_desk_bot[];
	/* how much of the map is drawn, in parts per million */
	carve_ppm: number;
	/* how far the race has run, in thousandths of a step */
	race_msteps: number;
	/* row of DESK_PACES */
	pace: number;
	/* true while time stands still */
	paused: boolean;
	/* the last request the desk refused, in words; "" when none */
	refused: string;
};

export const DESK_PPM_FULL = 1000000;
export const DESK_FILE_MAP = "file";
export const DESK_CHIP_42 = "chip.42";

/* The speeds someone can pick (FLOW-4). */
export const DESK_PACES =
[
	{ name: "Slow", draw_ms: 9000, steps_per_s: 10 },
	{ name: "Normal", draw_ms: 4500, steps_per_s: 36 },
	{ name: "Fast", draw_ms: 1200, steps_per_s: 150 },
] as const;

export function desk_create(seed: number): t_desk
{
	return {
		map_id: "", seed, chips: [], entry: 0,
		exit: MAZE_WIDTH * MAZE_HEIGHT - 1, carving: null, parts: [],
		bots: [],
		carve_ppm: 0, race_msteps: 0, pace: 1, paused: false, refused: "",
	};
}

/* The bot `id` in place `slot`, with its run through this maze. */
function bot_solve(carving: t_carving, seed: number,
	place: readonly [id: string, slot: number]): t_desk_bot | null
{
	const [id, slot] = place;
	const solving = solve_run(id, carving.maze, seed);
	const shortest = solve_shortest_steps(carving.maze);

	if (solving === null)
		return null;
	if (solving.route.length === 0)
		return { id, slot, solving, extra_steps: -1 };
	return {
		id, slot, solving,
		extra_steps: solving.route.length - 1 - shortest,
	};
}

/* The lowest place no bot holds. */
function slot_free(desk: t_desk): number
{
	let slot = 0;

	while (desk.bots.some((bot) => bot.slot === slot))
		slot++;
	return slot;
}

/* The map of the desk's card, drawn from its settings, with every chip on
   the desk applied. A maze from a file stays as it was read. */
function desk_draw(desk: t_desk): t_carving | null
{
	let carving = carve_draw(desk.map_id,
	{
		width: MAZE_WIDTH, height: MAZE_HEIGHT, seed: desk.seed,
		engraved: desk.chips.includes(DESK_CHIP_42), entry: desk.entry,
		exit: desk.exit,
	});

	if (desk.map_id === DESK_FILE_MAP)
		return desk.carving;
	desk.parts = carving === null ? [] : [
		{ card_id: desk.map_id, from: 0, to: carving.steps.length }];
	for (const chip of finish_ids())
	{
		const from = carving?.steps.length ?? 0;

		if (carving === null || !desk.chips.includes(chip))
			continue;
		carving = finish_apply(chip, carving, desk.seed);
		desk.parts.push({ card_id: chip, from,
			to: carving?.steps.length ?? from });
	}
	return carving;
}

/* Draws the map again from the desk's settings and sends every bot back to
   the entry. */
function desk_redraw(desk: t_desk): void
{
	const bots: t_desk_bot[] = [];

	/* 1. the map; one with no steps is there at once */
	desk.carving = desk_draw(desk);
	desk.carve_ppm = desk.carving?.steps.length === 0 ? DESK_PPM_FULL : 0;
	desk.race_msteps = 0;
	/* 2. the bots solve the new maze */
	if (desk.carving !== null)
	{
		for (const old of desk.bots)
		{
			const bot = bot_solve(desk.carving, desk.seed,
				[old.id, old.slot]);

			if (bot !== null)
				bots.push(bot);
		}
	}
	desk.bots = bots;
}

/* Puts a map card on the desk, in place of the one there. */
export function desk_place_map(desk: t_desk, map_id: string): void
{
	const before = desk.map_id;
	const held = desk.carving;

	desk.refused = "";
	desk.map_id = map_id;
	desk_redraw(desk);
	if (desk.carving === null)
	{
		desk.map_id = before;
		desk.carving = held;
		desk_redraw(desk);
		desk.refused = "That card can't draw a map yet.";
	}
}

/* Puts a maze read from a visitor's file on the desk, as it is: no chip
   changes it and nothing is drawn step by step. */
export function desk_place_file(desk: t_desk, maze: t_maze): void
{
	desk.refused = "";
	desk.map_id = DESK_FILE_MAP;
	desk.chips = [];
	desk.carving = { maze, steps: [], starts_open: false,
		mended_from: 0 };
	desk.parts = [];
	desk_redraw(desk);
}

/* Sends a bot in. Every bot on the desk starts again from the entry, so they
   race from the same moment. A bot that is already there only restarts the
   race. */
export function desk_place_bot(desk: t_desk, bot_id: string): void
{
	let bot: t_desk_bot | null;

	desk.refused = "";
	/* 1. the cases the desk refuses */
	if (desk.carving === null)
	{
		desk.refused = "Load a map first. A bot needs a maze to solve.";
		return;
	}
	if (desk.bots.some((on_desk) => on_desk.id === bot_id))
	{
		desk.race_msteps = 0;
		return;
	}
	if (desk.bots.length >= BOTS_MAX)
	{
		desk.refused = `A map holds ${BOTS_MAX} bots. Eject one first.`;
		return;
	}
	bot = bot_solve(desk.carving, desk.seed, [bot_id, slot_free(desk)]);
	if (bot === null)
	{
		desk.refused = "That bot can't solve yet.";
		return;
	}
	/* 2. in it goes, and the race starts over */
	desk.bots.push(bot);
	desk.race_msteps = 0;
}

export function desk_remove_bot(desk: t_desk, bot_id: string): void
{
	desk.refused = "";
	desk.bots = desk.bots.filter((bot) => bot.id !== bot_id);
}

/* Why chip `chip_id` can't go on the desk now; "" when it can. */
function chip_fault(desk: t_desk, chip_id: string): string
{
	const cells = maze_engraving_cells(MAZE_WIDTH, MAZE_HEIGHT);

	if (desk.carving === null)
		return "Load a map first. A chip changes a map.";
	if (desk.map_id === DESK_FILE_MAP)
		return "A chip changes a map drawn here. This maze came from a file.";
	if (chip_id !== DESK_CHIP_42 && !finish_ids().includes(chip_id))
		return "That chip does nothing yet.";
	if (chip_id === DESK_CHIP_42
		&& (cells.includes(desk.entry) || cells.includes(desk.exit)))
		return "The entry or the exit is where the 42 goes. Move it first.";
	return "";
}

/* Puts a chip on, or takes it off when it is there. The map is drawn
   again. */
export function desk_toggle_chip(desk: t_desk, chip_id: string): void
{
	const is_on = desk.chips.includes(chip_id);

	desk.refused = is_on ? "" : chip_fault(desk, chip_id);
	if (desk.refused !== "")
		return;
	desk.chips = is_on ? desk.chips.filter((chip) => chip !== chip_id)
		: [...desk.chips, chip_id];
	desk_redraw(desk);
}

/* Moves the entry (`which` 0) or the exit (`which` 1) to `cell`. The map
   is drawn again from there. */
export function desk_move_end(desk: t_desk, which: number, cell: number)
	: void
{
	const other = which === 0 ? desk.exit : desk.entry;

	desk.refused = "";
	if (desk.map_id === DESK_FILE_MAP)
		desk.refused = "The entry and the exit of this maze come from its"
			+ " file.";
	else if (cell < 0 || cell >= MAZE_WIDTH * MAZE_HEIGHT)
		desk.refused = "That is outside the maze.";
	else if (cell === other)
		desk.refused = "Entry and exit can't be the same cell.";
	else if (desk.chips.includes(DESK_CHIP_42)
		&& maze_engraving_cells(MAZE_WIDTH, MAZE_HEIGHT).includes(cell))
		desk.refused = "That cell is part of the 42.";
	if (desk.refused !== "" || cell === (which === 0 ? desk.entry : desk.exit))
		return;
	if (which === 0)
		desk.entry = cell;
	else
		desk.exit = cell;
	if (desk.carving !== null)
		desk_redraw(desk);
}

/* Draws the same kind of map from another seed. */
export function desk_reseed(desk: t_desk, seed: number): void
{
	desk.refused = "";
	if (desk.map_id === DESK_FILE_MAP)
	{
		desk.refused = "A maze from a file is not drawn again. Load a map"
			+ " for a new one.";
		return;
	}
	desk.seed = seed;
	if (desk.carving !== null)
		desk_redraw(desk);
}

export function desk_restart_race(desk: t_desk): void
{
	desk.refused = "";
	desk.race_msteps = 0;
}

/* Skips to the finished map. */
export function desk_finish_drawing(desk: t_desk): void
{
	desk.carve_ppm = DESK_PPM_FULL;
}

export function desk_set_pace(desk: t_desk, pace: number): void
{
	if (pace >= 0 && pace < DESK_PACES.length)
		desk.pace = pace;
}

/* Takes everything off the desk. */
export function desk_clear(desk: t_desk): void
{
	desk.refused = "";
	desk.map_id = "";
	desk.paused = false;
	desk.carving = null;
	desk.parts = [];
	desk.bots = [];
	desk.chips = [];
	desk.carve_ppm = 0;
	desk.race_msteps = 0;
}
