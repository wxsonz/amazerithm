/* core/solve/index.ts: what the solve folder publishes. One row per bot card
   (FLOW-4): a new bot is a new file and a new row. */

import type { t_maze, t_solve_fn, t_solving } from "#shared";
import { solve_astar, solve_dijkstra, solve_greedy } from "./solve_best.ts";
import { solve_both } from "./solve_both.ts";
import { solve_breadth } from "./solve_breadth.ts";
import { solve_depth } from "./solve_depth.ts";
import { solve_fill } from "./solve_fill.ts";
import { solve_flood } from "./solve_flood.ts";
import {
	solve_hand_left, solve_hand_right, solve_mouse, solve_tremaux,
} from "./solve_walk.ts";

const SOLVE_BOTS: Readonly<Record<string, t_solve_fn>> =
{
	"bot.breadth": solve_breadth,
	"bot.both": solve_both,
	"bot.flood": solve_flood,
	"bot.dijkstra": solve_dijkstra,
	"bot.astar": solve_astar,
	"bot.greedy": solve_greedy,
	"bot.depth": solve_depth,
	"bot.tremaux": solve_tremaux,
	"bot.hand_left": solve_hand_left,
	"bot.hand_right": solve_hand_right,
	"bot.fill": solve_fill,
	"bot.mouse": solve_mouse,
};

/* How bot `bot_id` solves the maze, or null when no such bot exists. */
export function solve_run(bot_id: string, maze: t_maze, seed: number)
	: t_solving | null
{
	if (!Object.hasOwn(SOLVE_BOTS, bot_id))
		return null;
	return SOLVE_BOTS[bot_id](maze, seed);
}

/* The bots whose route is a shortest one on any maze. */
const SOLVE_SHORTEST: readonly string[] = ["bot.breadth", "bot.both",
	"bot.flood", "bot.dijkstra", "bot.astar"];
/* The bots that find a route whenever there is one. */
const SOLVE_SURE: readonly string[] = [...SOLVE_SHORTEST, "bot.greedy",
	"bot.depth", "bot.tremaux", "bot.fill"];

/* Does this bot always come back with a shortest route? */
export function solve_is_shortest(bot_id: string): boolean
{
	return SOLVE_SHORTEST.includes(bot_id);
}

/* Does this bot find a route whenever the maze has one? */
export function solve_is_sure(bot_id: string): boolean
{
	return SOLVE_SURE.includes(bot_id);
}

/* The ids of every bot card that can solve. */
export function solve_ids(): string[]
{
	return Object.keys(SOLVE_BOTS);
}

/* A shortest route from the entry to the exit; empty when there is none. */
export function solve_shortest_route(maze: t_maze): readonly number[]
{
	return solve_breadth(maze).route;
}

/* The number of steps of a shortest route, or -1 when the exit can't be
   reached. Every bot's route is measured against this. */
export function solve_shortest_steps(maze: t_maze): number
{
	return solve_breadth(maze).route.length - 1;
}
