/* shared/types.ts: every type more than one folder reads. Reading this file
   means reading all the data that moves between folders (SHAPE-4). */

/* One maze. Cells are numbered row by row: cell = y * width + x. */
export type t_maze =
{
	readonly width: number;
	readonly height: number;
	/* per cell, one bit per closed wall: north 1, east 2, south 4, west 8
	   (the values of the subject's output file) */
	readonly walls: Uint8Array;
	/* per cell, 1 when it is a closed cell of the 42 */
	readonly blocked: Uint8Array;
	readonly entry: number;
	readonly exit: number;
};

/* What to draw a maze from. Same request, same maze. */
export type t_maze_request =
{
	readonly width: number;
	readonly height: number;
	readonly seed: number;
	readonly engraved: boolean;
	readonly entry: number;
	readonly exit: number;
};

/* One moment of a map being drawn. */
export type t_carve_step =
{
	/* where the pen is after the step */
	readonly cell: number;
	/* the wall that changed: cell * 4 + side, or -1 when none did. A closed
	   wall comes down; an open one goes up. */
	readonly wall: number;
};

export type t_carving =
{
	/* the finished maze */
	readonly maze: t_maze;
	readonly steps: readonly t_carve_step[];
	/* false: the drawing starts with every wall closed. True: it starts
	   with every wall between two free cells open, and walls go up. */
	readonly starts_open: boolean;
	/* the first step of the last pass, which joins cells the method left
	   cut off; the number of steps when there was no such pass */
	readonly mended_from: number;
};

/* How one bot solved one maze. */
export type t_solving =
{
	/* cells in the order the bot looked at them */
	readonly looks: readonly number[];
	/* cells from the entry to the exit; empty when the bot found no way */
	readonly route: readonly number[];
	/* true for a bot that walks the maze to search it: its looks are its
	   own steps, and when they end it stands on the exit */
	readonly walks: boolean;
};

/* Draws a map. Never fails: any request inside the limits gives a maze. */
export type t_carve_fn = (request: t_maze_request) => t_carving;

/* Solves a maze. `seed` feeds the bots that roll dice. */
export type t_solve_fn = (maze: t_maze, seed: number) => t_solving;

export type t_card_kind = "map" | "bot" | "chip";

/* How a card stands against the A-Maze-ing subject: it does what the subject
   asks, only part of it, or not. */
export type t_card_mark = "pass" | "partly" | "fails";

/* One line of how a method works. */
export type t_card_step =
{
	/* the moment of the show at which this line is the one being done, as
	   core/trace names it; "" for a line that is never lit */
	readonly on: string;
	readonly words: string;
};

/* One card of the rack. */
export type t_card =
{
	readonly id: string;
	readonly kind: t_card_kind;
	readonly name: string;
	/* what it does, in one or two sentences */
	readonly text: string;
	/* how it stands against the A-Maze-ing subject */
	readonly verdict: string;
	readonly mark: t_card_mark;
	/* for a bot, its own sign: the "d" of an SVG path drawn with a stroke on
	   a 24 x 24 grid; "" for the other kinds */
	readonly symbol: string;
	/* how it works: what it sets up, then what it repeats */
	readonly steps: readonly t_card_step[];
};
