/* core/carve/index.ts: what the carve folder publishes. One row per map card
   (FLOW-4): a new method is a new file and a new row. */

import type { t_carve_fn, t_carving, t_maze_request } from "#shared";
import { carve_aldous } from "./carve_aldous.ts";
import { carve_backtracker } from "./carve_backtracker.ts";
import { carve_binary } from "./carve_binary.ts";
import { carve_division } from "./carve_division.ts";
import { carve_eller } from "./carve_eller.ts";
import { carve_growing } from "./carve_growing.ts";
import { carve_hunt } from "./carve_hunt.ts";
import { carve_kruskal } from "./carve_kruskal.ts";
import { carve_prim } from "./carve_prim.ts";
import { carve_sidewinder } from "./carve_sidewinder.ts";
import { carve_wilson } from "./carve_wilson.ts";

const CARVE_METHODS: Readonly<Record<string, t_carve_fn>> =
{
	"map.backtracker": carve_backtracker,
	"map.prim": carve_prim,
	"map.kruskal": carve_kruskal,
	"map.hunt": carve_hunt,
	"map.growing": carve_growing,
	"map.wilson": carve_wilson,
	"map.aldous": carve_aldous,
	"map.eller": carve_eller,
	"map.sidewinder": carve_sidewinder,
	"map.binary": carve_binary,
	"map.division": carve_division,
};

/* Draws the map of card `map_id`, or null when no such card can draw. */
export function carve_draw(map_id: string, request: t_maze_request)
	: t_carving | null
{
	if (!Object.hasOwn(CARVE_METHODS, map_id))
		return null;
	return CARVE_METHODS[map_id](request);
}

/* The ids of every map card that can draw. */
export function carve_ids(): string[]
{
	return Object.keys(CARVE_METHODS);
}
