/* core/trace/trace.ts: says, for one moment of a drawing or of a search,
   what kind of step is being done there, as tags. The steps of a card
   (catalog) name the tag they belong to, so the line being done can be
   lit. Nothing is guessed: a tag is read off the recorded steps. */

import type { t_carving, t_maze, t_solving } from "#shared";
import { maze_is_open } from "#core/maze";

export const TRACE_SETUP = "setup";
export const TRACE_DONE = "done";
export const TRACE_LOST = "lost";
export const TRACE_ROUTE = "route";
export const TRACE_MEND = "mend";

const SIDES = ["north", "east", "south", "west"] as const;
const TURNS = ["straight", "right", "back", "left"] as const;

/* Which way cell `to` lies from the cell `from` beside it: 0 north, 1
   east, 2 south, 3 west; -1 when they are not side by side. */
function heading(width: number, from: number, to: number): number
{
	if (to === from - width)
		return 0;
	if (to === from + 1 && to % width !== 0)
		return 1;
	if (to === from + width)
		return 2;
	if (to === from - 1 && from % width !== 0)
		return 3;
	return -1;
}

/* The steps of a drawing from `from` up to and not including `to`, and
   the moment in question, counted in steps from the start of the whole
   drawing (a fraction). */
export type t_trace_span =
{
	readonly from: number;
	readonly to: number;
	readonly time: number;
};

/* The tags of one moment of a drawing, for the part of it in `span`:
   - before the part: none; at its very start: "setup"; after it: "done"
   - a step of the mending pass: "mend"
   - any other step: "open" (a wall comes down), "build" (one goes up) or
     "move" (the pen moves and no wall changes); the side of the wall,
     "north" to "west"; and "near" when the pen went to a cell beside the
     one it was on, "jump" when it went anywhere else. */
export function trace_carve(carving: t_carving, span: t_trace_span): string[]
{
	const steps = carving.steps;
	const at = Math.floor(span.time);
	const step = steps[at];
	const before = steps[at - 1];
	let changes = 0;

	if (span.time < span.from || span.to <= span.from)
		return [];
	if (at >= span.to || step === undefined)
		return [TRACE_DONE];
	if (at === 0 || before === undefined)
		return [TRACE_SETUP];
	if (at >= carving.mended_from && span.from < carving.mended_from)
		return [TRACE_MEND];
	if (step.wall === -1)
		return ["move", heading(carving.maze.width, before.cell, step.cell)
			=== -1 ? "jump" : "near"];
	/* a wall changes each time it is named: it stands at the start unless
	   the drawing starts open */
	for (let nth = 0; nth < at; nth++)
		changes += steps[nth].wall === step.wall ? 1 : 0;
	return [
		(changes % 2 === 0) === carving.starts_open ? "build" : "open",
		SIDES[step.wall % 4],
		heading(carving.maze.width, before.cell, step.cell) === -1
			&& before.cell !== step.cell ? "jump" : "near",
	];
}

/* Where a bot is in its race: `looking` is how far down its looks it is,
   `walked` how far along its route (both fractions); `over` says the race
   of this bot has ended. */
export type t_trace_place =
{
	readonly looking: number;
	readonly walked: number;
	readonly over: boolean;
};

/* The tags of a bot that walks to search, on its way from look `at`:
   which way it turns there, and whether the cell it goes to is new to
   it. */
function walk_tags(solving: t_solving, maze: t_maze, at: number): string[]
{
	const looks = solving.looks;
	const tags = ["look"];
	const came = at === 0 ? -1 : heading(maze.width, looks[at - 1], looks[at]);
	const goes = at + 1 >= looks.length
		? -1 : heading(maze.width, looks[at], looks[at + 1]);

	if (came !== -1 && goes !== -1)
		tags.push(TURNS[(goes - came + 4) % 4]);
	if (at + 1 < looks.length)
		tags.push(looks.indexOf(looks[at + 1]) === at + 1 ? "new" : "again");
	return tags;
}

/* The tags of one moment of a bot's race:
   - before its first look: "setup"
   - a look: "look", and "near" when the cell is joined to the one looked
     at before, else "jump"; for a bot that walks, the turn it takes
     ("left", "straight", "right", "back") and "new" or "again" for the
     cell it steps to
   - walking the route it found: "route"
   - the race over: "done", or "lost" when it found no way. */
export function trace_solve(solving: t_solving, maze: t_maze,
	place: t_trace_place): string[]
{
	const looks = solving.looks;
	const at = Math.floor(place.looking);
	const steps = solving.walks ? looks.length - 1 : looks.length;

	if (place.over)
		return [solving.route.length === 0 ? TRACE_LOST : TRACE_DONE];
	if (place.looking <= 0 && place.walked <= 0)
		return [TRACE_SETUP];
	if (at >= steps)
		return [TRACE_ROUTE];
	if (solving.walks)
		return walk_tags(solving, maze, at);
	return ["look", at > 0 && heading(maze.width, looks[at - 1], looks[at])
		!== -1 && maze_is_open(maze, looks[at - 1],
			heading(maze.width, looks[at - 1], looks[at])) ? "near" : "jump"];
}

/* Which lines of a card are the ones being done at a moment with these
   tags. */
export function trace_lit(steps: readonly { readonly on: string }[],
	tags: readonly string[]): boolean[]
{
	return steps.map((step) => step.on !== "" && tags.includes(step.on));
}

/* Every tag a drawing can give, and every tag a search can give. */
export const TRACE_CARVE_TAGS: readonly string[] = [TRACE_SETUP, TRACE_DONE,
	TRACE_MEND, "open", "build", "move", "near", "jump", ...SIDES];
export const TRACE_SOLVE_TAGS: readonly string[] = [TRACE_SETUP, TRACE_DONE,
	TRACE_LOST, TRACE_ROUTE, "look", "near", "jump", "new", "again",
	...TURNS];
