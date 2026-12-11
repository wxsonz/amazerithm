/* ui/scene/scene_build.ts: turns a carving and its bots into the lists of
   boxes and dots the scene draws. Pure: numbers in, numbers out. */

import type { t_carving, t_maze, t_solving } from "#shared";
import { scene_colour, type t_vec3 } from "./scene_math.ts";

/* floats per solid: centre 3, half size 3, colour 3, born, gone */
export const SOLID_FLOATS = 11;
/* floats per dot: centre 3, radius, colour 3, born */
export const DOT_FLOATS = 8;

const ALWAYS = -1e9;
const NEVER = 1e9;
const WALL_HALF_THICK = 0.06;
const WALL_HALF_HIGH = 0.21;
const BLOCK_HALF_HIGH = 0.16;
const ROUTE_HALF_WIDE = 0.06;
const BALL_RADIUS = 0.27;
const PEN_RADIUS = 0.2;
const PAD_HALF = 0.3;
const PAD_HALF_THICK = 0.03;
const BEACON_HALF_HIGH = 0.5;

/* The colours of the screen, as "#rrggbb". */
export type t_scene_palette =
{
	/* the dark of the screen itself */
	readonly screen: string;
	/* the lines of the floor */
	readonly grid: string;
	/* the walls of the maze */
	readonly wall: string;
	/* the line round the board, and the exit */
	readonly frame: string;
	/* the closed cells of the 42 */
	readonly chip: string;
	/* the entry, and the cursor that draws the map */
	readonly beam: string;
};

/* One bot as the scene needs it. */
export type t_scene_bot =
{
	readonly colour: string;
	readonly solving: t_solving;
};

/* Where each bot sits inside a cell, so their marks don't cover each other:
   [x offset, z offset, dot radius] per bot. */
const SLOTS: readonly (readonly (readonly number[])[])[] =
[
	[],
	[[0, 0, 0.2]],
	[[-0.2, 0, 0.15], [0.2, 0, 0.15]],
	[[-0.2, -0.2, 0.14], [0.2, -0.2, 0.14], [0, 0.2, 0.14]],
	[[-0.2, -0.2, 0.14], [0.2, -0.2, 0.14], [-0.2, 0.2, 0.14],
		[0.2, 0.2, 0.14]],
];

export function scene_cell_x(maze: t_maze, cell: number): number
{
	return (cell % maze.width) + 0.5 - maze.width / 2;
}

export function scene_cell_z(maze: t_maze, cell: number): number
{
	return Math.floor(cell / maze.width) + 0.5 - maze.height / 2;
}

function solid_push(out: number[], centre: t_vec3, half: t_vec3,
	colour: t_vec3, life: readonly [number, number]): void
{
	out.push(...centre, ...half, ...colour, ...life);
}

/* The steps at which each wall changed, by wall id. A wall has two ids, one
   from each side; the north or west one is used for both. */
function walls_changes(carving: t_carving): Map<number, number[]>
{
	const changes = new Map<number, number[]>();
	const width = carving.maze.width;

	carving.steps.forEach((step, index) =>
	{
		const cell = Math.floor(step.wall / 4);
		const side = step.wall % 4;
		let id = step.wall;

		if (step.wall === -1)
			return;
		if (side === 1)
			id = (cell + 1) * 4 + 3;
		else if (side === 2)
			id = (cell + width) * 4;
		changes.set(id, [...(changes.get(id) ?? []), index]);
	});
	return changes;
}

/* From which step to which a wall stands, or null when it never does. A
   wall that changed an even number of times started as it ended. */
function wall_life(carving: t_carving, changes: Map<number, number[]>,
	id: number): readonly [number, number] | null
{
	const at = changes.get(id) ?? [];
	const ends_closed = (carving.maze.walls[Math.floor(id / 4)]
		& (id % 4 === 0 ? 1 : 8)) !== 0;

	if (ends_closed === (at.length % 2 === 0))
		return [ALWAYS, at[0] ?? NEVER];
	if (at.length === 0)
		return null;
	return [at[0], at[1] ?? NEVER];
}

/* A square of four low bars on the floor of a cell. */
function pad_push(out: number[], maze: t_maze, cell: number, colour: t_vec3)
	: void
{
	const x = scene_cell_x(maze, cell);
	const z = scene_cell_z(maze, cell);
	const long: t_vec3 = [PAD_HALF + PAD_HALF_THICK, PAD_HALF_THICK,
		PAD_HALF_THICK];
	const deep: t_vec3 = [PAD_HALF_THICK, PAD_HALF_THICK,
		PAD_HALF + PAD_HALF_THICK];

	solid_push(out, [x, PAD_HALF_THICK, z - PAD_HALF], long, colour,
		[ALWAYS, NEVER]);
	solid_push(out, [x, PAD_HALF_THICK, z + PAD_HALF], long, colour,
		[ALWAYS, NEVER]);
	solid_push(out, [x - PAD_HALF, PAD_HALF_THICK, z], deep, colour,
		[ALWAYS, NEVER]);
	solid_push(out, [x + PAD_HALF, PAD_HALF_THICK, z], deep, colour,
		[ALWAYS, NEVER]);
}

/* Every wall as a box that stands from the step it goes up to the step it
   comes down (most stand from the start and sink when their step comes), the
   cells of the 42 as blocks, a square on the entry and one on the exit, and
   a beacon on the exit. */
export function scene_build_solids(carving: t_carving,
	palette: t_scene_palette): Float32Array
{
	const maze = carving.maze;
	const { width, height, blocked } = maze;
	const changes = walls_changes(carving);
	const wall = scene_colour(palette.wall);
	const chip = scene_colour(palette.chip);
	const along: t_vec3 = [0.5 + WALL_HALF_THICK, WALL_HALF_HIGH,
		WALL_HALF_THICK];
	const across: t_vec3 = [WALL_HALF_THICK, WALL_HALF_HIGH,
		0.5 + WALL_HALF_THICK];
	const out: number[] = [];

	for (let cell = 0; cell < width * height; cell++)
	{
		const x = scene_cell_x(maze, cell);
		const z = scene_cell_z(maze, cell);
		const col = cell % width;
		const row = Math.floor(cell / width);
		const inside_north = row > 0 && blocked[cell] + blocked[cell - width] === 2;
		const inside_west = col > 0 && blocked[cell] + blocked[cell - 1] === 2;
		const north = wall_life(carving, changes, cell * 4);
		const west = wall_life(carving, changes, cell * 4 + 3);

		/* 1. the north and west walls of every cell */
		if (!inside_north && north !== null)
			solid_push(out, [x, WALL_HALF_HIGH, z - 0.5], along, wall, north);
		if (!inside_west && west !== null)
			solid_push(out, [x - 0.5, WALL_HALF_HIGH, z], across, wall, west);
		/* 2. the border on the east and south */
		if (col === width - 1)
			solid_push(out, [x + 0.5, WALL_HALF_HIGH, z], across, wall,
				[ALWAYS, NEVER]);
		if (row === height - 1)
			solid_push(out, [x, WALL_HALF_HIGH, z + 0.5], along, wall,
				[ALWAYS, NEVER]);
		/* 3. a closed cell of the 42 */
		if (blocked[cell] === 1)
			solid_push(out, [x, BLOCK_HALF_HIGH, z],
				[0.5, BLOCK_HALF_HIGH, 0.5], chip, [ALWAYS, NEVER]);
	}
	/* 4. the marks on the entry and the exit */
	pad_push(out, maze, maze.entry, scene_colour(palette.beam));
	pad_push(out, maze, maze.exit, scene_colour(palette.frame));
	solid_push(out, [scene_cell_x(maze, maze.exit), BEACON_HALF_HIGH,
		scene_cell_z(maze, maze.exit)], [0.06, BEACON_HALF_HIGH, 0.06],
		scene_colour(palette.frame), [ALWAYS, NEVER]);
	return new Float32Array(out);
}

/* The cells of the 42 as blocks, for the hint shown before it is engraved. */
export function scene_build_ghost(maze: t_maze, cells: readonly number[],
	palette: t_scene_palette): Float32Array
{
	const out: number[] = [];

	for (const cell of cells)
		solid_push(out, [scene_cell_x(maze, cell), BLOCK_HALF_HIGH,
			scene_cell_z(maze, cell)], [0.46, BLOCK_HALF_HIGH, 0.46],
			scene_colour(palette.chip), [ALWAYS, NEVER]);
	return new Float32Array(out);
}

/* Each bot's route as a low ribbon that grows while the bot walks it. */
export function scene_build_routes(maze: t_maze,
	bots: readonly t_scene_bot[]): Float32Array
{
	const out: number[] = [];

	bots.forEach((bot, index) =>
	{
		const slot = SLOTS[bots.length][index];
		const route = bot.solving.route;

		for (let i = 0; i + 1 < route.length; i++)
		{
			const ax = scene_cell_x(maze, route[i]);
			const az = scene_cell_z(maze, route[i]);
			const bx = scene_cell_x(maze, route[i + 1]);
			const bz = scene_cell_z(maze, route[i + 1]);

			solid_push(out,
				[(ax + bx) / 2 + slot[0], 0.03 + index * 0.004,
					(az + bz) / 2 + slot[1]],
				[Math.abs(bx - ax) / 2 + ROUTE_HALF_WIDE, 0.03,
					Math.abs(bz - az) / 2 + ROUTE_HALF_WIDE],
				scene_colour(bot.colour),
				/* a walker's route shows when its walk ends; the others
				   lay theirs down as they walk it */
				[bot.solving.walks ? bot.solving.looks.length - 1
					: bot.solving.looks.length + i, NEVER]);
		}
	});
	return new Float32Array(out);
}

function dot_push(out: number[], centre: t_vec3, radius: number,
	colour: t_vec3, born: number): void
{
	out.push(...centre, radius, ...colour, born);
}

/* One light per cell each bot looked at, in its own corner of the cell, on
   from the first time the bot looked there. */
export function scene_build_dots(maze: t_maze, bots: readonly t_scene_bot[])
	: Float32Array
{
	const out: number[] = [];

	bots.forEach((bot, index) =>
	{
		const slot = SLOTS[bots.length][index];
		const lit = new Set<number>();

		bot.solving.looks.forEach((cell, order) =>
		{
			if (lit.has(cell))
				return;
			lit.add(cell);
			dot_push(out, [scene_cell_x(maze, cell) + slot[0],
				0.012 + index * 0.002, scene_cell_z(maze, cell) + slot[1]],
				slot[2], scene_colour(bot.colour), order);
		});
	});
	return new Float32Array(out);
}

/* A point `along` steps down a list of cells, between two of them. */
function cells_point(maze: t_maze, cells: readonly number[], along: number)
	: readonly [number, number]
{
	const last = cells.length - 1;
	const from = cells[Math.min(last, Math.floor(along))];
	const to = cells[Math.min(last, Math.floor(along) + 1)];
	const part = along - Math.floor(along);

	return [
		scene_cell_x(maze, from) * (1 - part) + scene_cell_x(maze, to) * part,
		scene_cell_z(maze, from) * (1 - part) + scene_cell_z(maze, to) * part,
	];
}

/* Where a bot is: how far down its looks, and how far down its route. */
export type t_scene_place = readonly [looked: number, walked: number];

/* The cell a bot's ball is at, or between. A walker is where its looks
   have taken it until they end; then, like the others, on its route. */
function bot_point(maze: t_maze, bot: t_scene_bot, place: t_scene_place)
	: readonly [number, number]
{
	const { looks, route, walks } = bot.solving;

	if (walks && (place[0] < looks.length - 1 || route.length === 0))
		return cells_point(maze, looks, place[0]);
	return cells_point(maze, route.length > 0 ? route : [maze.entry],
		place[1]);
}

/* The balls of this moment: the cursor while the map is drawn, then one
   ball per bot, at `places[i]`. */
export function scene_build_balls(carving: t_carving,
	bots: readonly t_scene_bot[], places: readonly t_scene_place[],
	carve_time: number, palette: t_scene_palette): Float32Array
{
	const maze = carving.maze;
	const out: number[] = [];

	/* 1. the cursor that draws the map */
	if (carve_time < carving.steps.length)
	{
		const at = cells_point(maze,
			carving.steps.map((step) => step.cell), carve_time);

		solid_push(out, [at[0], PEN_RADIUS, at[1]],
			[PEN_RADIUS, PEN_RADIUS, PEN_RADIUS], scene_colour(palette.beam),
			[ALWAYS, NEVER]);
		return new Float32Array(out);
	}
	/* 2. the bots */
	bots.forEach((bot, index) =>
	{
		const slot = SLOTS[bots.length][index];
		const at = bot_point(maze, bot, places[index] ?? [0, 0]);

		solid_push(out, [at[0] + slot[0], BALL_RADIUS, at[1] + slot[1]],
			[BALL_RADIUS, BALL_RADIUS, BALL_RADIUS], scene_colour(bot.colour),
			[ALWAYS, NEVER]);
	});
	return new Float32Array(out);
}
