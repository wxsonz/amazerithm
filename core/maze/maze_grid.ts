/* core/maze/maze_grid.ts: the grid of cells and the walls between them.
   A wall between two cells is kept on both sides, and both always agree. */

import type { t_maze, t_maze_request } from "#shared";
import { maze_engraving_cells } from "./maze_engraving.ts";

const SIDE_DX = [0, 1, 0, -1];
const SIDE_DY = [-1, 0, 1, 0];
const SIDE_BIT = [1, 2, 4, 8];
const SIDE_BACK = [2, 3, 0, 1];
const ALL_CLOSED = 15;

/* A maze with every wall closed, and the 42 marked when asked for. */
export function maze_closed(request: t_maze_request): t_maze
{
	const cells = request.width * request.height;
	const blocked = new Uint8Array(cells);

	if (request.engraved)
	{
		for (const cell of maze_engraving_cells(request.width, request.height))
			blocked[cell] = 1;
	}
	return {
		width: request.width,
		height: request.height,
		walls: new Uint8Array(cells).fill(ALL_CLOSED),
		blocked,
		entry: request.entry,
		exit: request.exit,
	};
}

/* A maze with every wall between two free cells open: the border and the
   walls of the 42 are all there is. */
export function maze_open_grid(request: t_maze_request): t_maze
{
	const maze = maze_closed(request);

	for (let cell = 0; cell < maze.walls.length; cell++)
	{
		for (const side of [1, 2])
		{
			if (maze_is_free(maze, cell)
				&& maze_is_free(maze, maze_step(maze, cell, side)))
				maze_open(maze, cell, side);
		}
	}
	return maze;
}

/* The cell next to `cell` on `side`, or -1 past the edge of the grid. */
export function maze_step(maze: t_maze, cell: number, side: number): number
{
	const x = (cell % maze.width) + SIDE_DX[side];
	const y = Math.floor(cell / maze.width) + SIDE_DY[side];

	if (x < 0 || y < 0 || x >= maze.width || y >= maze.height)
		return -1;
	return y * maze.width + x;
}

/* Is `cell` on the grid and not a closed cell of the 42? */
export function maze_is_free(maze: t_maze, cell: number): boolean
{
	return cell >= 0 && maze.blocked[cell] === 0;
}

export function maze_is_open(maze: t_maze, cell: number, side: number): boolean
{
	return (maze.walls[cell] & SIDE_BIT[side]) === 0;
}

/* Takes down the wall on `side` of `cell`, on both sides of it. Only the
   carver that is drawing the maze calls this (FLOW-1). */
export function maze_open(maze: t_maze, cell: number, side: number): void
{
	const other = maze_step(maze, cell, side);

	maze.walls[cell] &= ~SIDE_BIT[side];
	maze.walls[other] &= ~SIDE_BIT[SIDE_BACK[side]];
}

/* Puts the wall on `side` of `cell` back up, on both sides of it. The same
   single writer as `maze_open`. */
export function maze_shut(maze: t_maze, cell: number, side: number): void
{
	const other = maze_step(maze, cell, side);

	maze.walls[cell] |= SIDE_BIT[side];
	maze.walls[other] |= SIDE_BIT[SIDE_BACK[side]];
}

/* How many sides of `cell` are open. */
export function maze_exits(maze: t_maze, cell: number): number
{
	let count = 0;

	for (let side = 0; side < 4; side++)
	{
		if (maze_is_open(maze, cell, side))
			count++;
	}
	return count;
}

/* The cells a walker can step to from `cell`, north first, then clockwise. */
export function maze_ways(maze: t_maze, cell: number): number[]
{
	const ways: number[] = [];

	for (let side = 0; side < 4; side++)
	{
		if (maze_is_open(maze, cell, side))
			ways.push(maze_step(maze, cell, side));
	}
	return ways;
}

/* The id of one wall: its cell and its side in one number. */
export function maze_wall_id(cell: number, side: number): number
{
	return cell * 4 + side;
}
