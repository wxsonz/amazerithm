/* catalog/catalog_cards.ts: every card of the rack, one row each (FLOW-4).
   The words here are all a visitor reads about a method. */

import type { t_card, t_card_mark } from "#shared";
import { CATALOG_SIGNS } from "./catalog_signs.ts";
import { catalog_steps } from "./catalog_steps.ts";

const PERFECT = "A valid perfect maze: one path between any two cells.";
const SECOND_PASS = " a second pass has to join it.";
const SHORTEST = "Always the shortest route, which is what the subject asks"
	+ " for.";

/* What each mark says, short for a card and whole for a sentence. */
export const CATALOG_MARKS: Readonly<Record<t_card_mark,
	readonly [short: string, whole: string]>> =
{
	pass: ["Fits", "Fits the subject"],
	partly: ["In part", "Fits the subject in part"],
	fails: ["Fails", "Fails the subject"],
};

/* Every card but for its steps, which have a table of their own. */
const ROWS: readonly Omit<t_card, "steps">[] =
[
	{
		id: "map.backtracker",
		kind: "map",
		name: "Recursive backtracker",
		text: "One cursor walks into any cell it has not visited and"
			+ " steps back along its trail when it is stuck. Long winding"
			+ " corridors, few dead ends.",
		verdict: PERFECT,
		mark: "pass",
		symbol: "",
	},
	{
		id: "map.prim",
		kind: "map",
		name: "Prim",
		text: "One region grows from the entry by opening a random wall"
			+ " on its rim. Short branches everywhere and an almost direct"
			+ " way through.",
		verdict: PERFECT,
		mark: "pass",
		symbol: "",
	},
	{
		id: "map.kruskal",
		kind: "map",
		name: "Kruskal",
		text: "Looks at every wall once, in random order, and takes it"
			+ " down when the cells on its two sides are not joined yet."
			+ " The maze appears everywhere at once.",
		verdict: PERFECT,
		mark: "pass",
		symbol: "",
	},
	{
		id: "map.hunt",
		kind: "map",
		name: "Hunt-and-kill",
		text: "Walks into fresh cells until it is stuck, then searches"
			+ " the grid from the top for a fresh cell beside the maze and"
			+ " starts again there. No trail to keep.",
		verdict: PERFECT,
		mark: "pass",
		symbol: "",
	},
	{
		id: "map.growing",
		kind: "map",
		name: "Growing tree",
		text: "Keeps a list of cells that can still grow. Taking the"
			+ " newest gives the backtracker, taking any gives Prim; this"
			+ " one tosses a coin each turn.",
		verdict: PERFECT,
		mark: "pass",
		symbol: "",
	},
	{
		id: "map.wilson",
		kind: "map",
		name: "Wilson",
		text: "A walker wanders from a fresh cell until it bumps into the"
			+ " maze; its way there, loops forgotten, is carved in. Every"
			+ " perfect maze is as likely as any other.",
		verdict: PERFECT,
		mark: "pass",
		symbol: "",
	},
	{
		id: "map.aldous",
		kind: "map",
		name: "Aldous-Broder",
		text: "One walker steps to a random neighbour and opens a wall"
			+ " only when the cell is new to it. As fair as Wilson and far"
			+ " slower: the last cells take most of the walk.",
		verdict: "A valid perfect maze. Nothing limits how long the walk"
			+ " takes, so a big maze can keep you waiting.",
		mark: "pass",
		symbol: "",
	},
	{
		id: "map.eller",
		kind: "map",
		name: "Eller",
		text: "Row by row: neighbours are joined by a coin, then every"
			+ " group sends at least one cell down. It only ever remembers"
			+ " one row.",
		verdict: PERFECT
			+ " A group that sits on the 42 has no way down:" + SECOND_PASS,
		mark: "pass",
		symbol: "",
	},
	{
		id: "map.sidewinder",
		kind: "map",
		name: "Sidewinder",
		text: "Row by row it runs east, and now and then ends the run by"
			+ " opening one of its cells to the north. The top row is"
			+ " always one corridor.",
		verdict: PERFECT
			+ " A run under the 42 can have no way north:" + SECOND_PASS,
		mark: "pass",
		symbol: "",
	},
	{
		id: "map.binary",
		kind: "map",
		name: "Binary tree",
		text: "Every cell opens its north wall or its east wall, by a"
			+ " coin, knowing nothing of the rest. The top row and the"
			+ " right column are always one corridor.",
		verdict: PERFECT
			+ " A cell below and left of the 42 can have neither:" + SECOND_PASS,
		mark: "pass",
		symbol: "",
	},
	{
		id: "map.division",
		kind: "map",
		name: "Recursive division",
		text: "Starts with an empty room and builds walls: one wall with"
			+ " one gap cuts the room in two, then each half, until every"
			+ " room is one cell wide.",
		verdict: PERFECT
			+ " A wall that runs into the 42 can leave a pocket with no gap:"
			+ SECOND_PASS,
		mark: "pass",
		symbol: "",
	},
	{
		id: "bot.breadth",
		kind: "bot",
		name: "Breadth-first",
		text: "Floods out from the entry one ring at a time: every cell"
			+ " five steps away is seen before any cell six steps away.",
		verdict: SHORTEST,
		mark: "pass",
		symbol: CATALOG_SIGNS.breadth,
	},
	{
		id: "bot.both",
		kind: "bot",
		name: "Bidirectional",
		text: "Two floods, one from the entry and one from the exit, a"
			+ " ring each in turn. Where they touch, the two halves are"
			+ " joined.",
		verdict: "Always the shortest route, and most often with fewer cells"
			+ " looked at than one flood alone.",
		mark: "pass",
		symbol: CATALOG_SIGNS.both,
	},
	{
		id: "bot.flood",
		kind: "bot",
		name: "Distance map",
		text: "Numbers every cell with its steps to the exit, flooding"
			+ " out from the exit, then walks downhill from the entry.",
		verdict: "Always the shortest route. It numbers the whole maze"
			+ " before it takes one step.",
		mark: "pass",
		symbol: CATALOG_SIGNS.flood,
	},
	{
		id: "bot.dijkstra",
		kind: "bot",
		name: "Dijkstra",
		text: "Keeps a sorted list and always takes the cell with the"
			+ " fewest steps from the entry next.",
		verdict: "Always the shortest route. Every step of a maze costs the"
			+ " same, so it sees the same cells as breadth-first and keeps"
			+ " a sorted list it has no need for.",
		mark: "pass",
		symbol: CATALOG_SIGNS.dijkstra,
	},
	{
		id: "bot.astar",
		kind: "bot",
		name: "A*",
		text: "Sorts its list by the steps taken plus the straight-line"
			+ " distance still to go, so it leans towards the exit.",
		verdict: "Always the shortest route. In a winding maze the lean"
			+ " saves little; on an open board it saves a lot.",
		mark: "pass",
		symbol: CATALOG_SIGNS.astar,
	},
	{
		id: "bot.greedy",
		kind: "bot",
		name: "Greedy best-first",
		text: "Always takes the cell nearest the exit in a straight line,"
			+ " and never asks how far it has come.",
		verdict: "Always finds a route, and fast. On a board with loops it"
			+ " is often not the shortest.",
		mark: "partly",
		symbol: CATALOG_SIGNS.greedy,
	},
	{
		id: "bot.depth",
		kind: "bot",
		name: "Depth-first",
		text: "Follows one corridor as far as it goes and only then comes"
			+ " back for the next turn.",
		verdict: "Always finds a route. On a board with loops it is rarely"
			+ " the shortest.",
		mark: "partly",
		symbol: CATALOG_SIGNS.depth,
	},
	{
		id: "bot.tremaux",
		kind: "bot",
		name: "Tremaux",
		text: "A walker marks every cell it enters, takes any way not"
			+ " marked, and walks back when none is left.",
		verdict: "Always finds a route, and walks every step back out of"
			+ " each dead end. On a board with loops the route is rarely"
			+ " the shortest.",
		mark: "partly",
		symbol: CATALOG_SIGNS.tremaux,
	},
	{
		id: "bot.hand_left",
		kind: "bot",
		name: "Left-hand rule",
		text: "Puts its left hand on the wall and walks, never letting"
			+ " go.",
		verdict: "On a perfect maze it always arrives, and its walk with the"
			+ " detours cut out is the one path there is. On a board with"
			+ " loops it can circle for ever.",
		mark: "partly",
		symbol: CATALOG_SIGNS.hand_left,
	},
	{
		id: "bot.hand_right",
		kind: "bot",
		name: "Right-hand rule",
		text: "Puts its right hand on the wall and walks, never letting"
			+ " go.",
		verdict: "The same as the left hand, by the other side: which of the"
			+ " two arrives first is luck. On a board with loops it can"
			+ " circle for ever.",
		mark: "partly",
		symbol: CATALOG_SIGNS.hand_right,
	},
	{
		id: "bot.fill",
		kind: "bot",
		name: "Dead-end filling",
		text: "Fills in every dead end, then every cell that became one,"
			+ " until none is left. What stays open is the way through.",
		verdict: "On a perfect maze what stays open is the one path. On a"
			+ " board with loops every loop stays open, and something else"
			+ " has to choose a route.",
		mark: "partly",
		symbol: CATALOG_SIGNS.fill,
	},
	{
		id: "bot.mouse",
		kind: "bot",
		name: "Random mouse",
		text: "Walks on, rolls a die at every junction, and turns round"
			+ " only in a dead end. It remembers nothing.",
		verdict: "Arrives by luck, if at all: this one gives up after 2500"
			+ " steps. Not a way to find a shortest path.",
		mark: "fails",
		symbol: CATALOG_SIGNS.mouse,
	},
	{
		id: "chip.42",
		kind: "chip",
		name: "The 42",
		text: "Eighteen closed cells in the middle that spell 42. The map"
			+ " is drawn again around them.",
		verdict: "The subject wants it on every maze of 9 x 7 cells or more.",
		mark: "pass",
		symbol: "",
	},
	{
		id: "chip.braid",
		kind: "chip",
		name: "Braid",
		text: "After the map is drawn, every dead end gets a second way"
			+ " out: one more wall comes down. Corridors only, loops"
			+ " everywhere.",
		verdict: "What PERFECT=False asks for. No dead end at all is the"
			+ " subject's bonus; the two that the 42 closes in don't"
			+ " count.",
		mark: "pass",
		symbol: CATALOG_SIGNS.braid,
	},
	{
		id: "chip.holes",
		kind: "chip",
		name: "Random holes",
		text: "After the map is drawn, a handful of walls come down"
			+ " anywhere, never opening an area of 3 x 3.",
		verdict: "Makes the loops PERFECT=False asks for, but the dead ends"
			+ " stay, and the subject lets only a couple through.",
		mark: "partly",
		symbol: CATALOG_SIGNS.holes,
	},
];

export const CATALOG_CARDS: readonly t_card[] = ROWS.map(
	(row) => ({ ...row, steps: catalog_steps(row.id) }));
