/* ui/scene/scene.ts: draws the screen in 3D: one grid floor and, on it, up
   to four boards side by side, each with its walls, its 42, the lights and
   trails of its bots and their balls. Draws only when asked. */

import type { t_carving } from "#shared";
import { MAZE_HEIGHT, MAZE_WIDTH } from "#shared";
import {
	DOT_FLOATS, SOLID_FLOATS, scene_build_balls, scene_build_dots,
	scene_build_ghost, scene_build_routes, scene_build_solids,
	type t_scene_bot, type t_scene_palette, type t_scene_place,
} from "./scene_build.ts";
import {
	scene_gl_buffer, scene_gl_instanced, scene_gl_program, scene_gl_refill,
	type t_gl_attribute,
} from "./scene_gl.ts";
import {
	PITCH_MIN, PITCH_START, PITCH_TOP, YAW_START, scene_camera_at,
	scene_camera_far, scene_camera_floor, scene_camera_focus,
	scene_camera_top_zoom, type t_board, type t_lens,
} from "./scene_camera.ts";
import { scene_colour, type t_vec3 } from "./scene_math.ts";
import {
	MESH_FLOATS, scene_mesh_ball, scene_mesh_cube, scene_mesh_square,
} from "./scene_mesh.ts";
import {
	DOT_FRAGMENT, DOT_VERTEX, FLOOR_FRAGMENT, FLOOR_VERTEX, SOLID_FRAGMENT,
	SOLID_VERTEX,
} from "./scene_shaders.ts";

/* how far the floor reaches from the middle, in cells */
const FLOOR_REACH = 280;
/* how far the glow reaches round a trail and round a ball */
const TRAIL_GLOW = 0.07;
const BALL_GLOW = 0.34;
const ZOOM_MIN = 0.45;
const ZOOM_MAX = 2.4;

const MESH_LAYOUT: readonly t_gl_attribute[] = [[0, 3], [1, 3]];
const SOLID_LAYOUT: readonly t_gl_attribute[] =
	[[2, 3], [3, 3], [4, 3], [5, 2]];
const SQUARE_LAYOUT: readonly t_gl_attribute[] = [[0, 2]];
const DOT_LAYOUT: readonly t_gl_attribute[] = [[1, 3], [2, 1], [3, 3], [4, 1]];

/* One list of instances and the vertex array that draws it. */
/* the floor between two boards, in cells */
const BOARD_GAP = 4;
/* how close to a board a point of the floor still counts as that board's */
const BOARD_REACH = 1.5;
/* how bright the line round a board is: empty, with a map, picked out */
const LIVE_EMPTY = 0;
const LIVE_MAP = 1;
const LIVE_LIT = 2.1;

type t_batch =
{
	readonly buffer: WebGLBuffer;
	readonly array: WebGLVertexArrayObject;
	readonly corners: number;
	count: number;
};

/* What one board shows. */
export type t_scene_show =
{
	readonly carving: t_carving | null;
	readonly bots: readonly t_scene_bot[];
};

/* One board on the floor: what it shows, where its middle is, and its own
   lists of things to draw. */
type t_scene_board =
{
	readonly walls: t_batch;
	readonly routes: t_batch;
	readonly ghost: t_batch;
	readonly balls: t_batch;
	readonly dots: t_batch;
	show: t_scene_show;
	/* its middle, counted from the point the camera looks at */
	at: readonly [x: number, z: number];
};

export type t_scene =
{
	readonly canvas: HTMLCanvasElement;
	readonly gl: WebGL2RenderingContext;
	readonly solid: WebGLProgram;
	readonly dot: WebGLProgram;
	readonly floor: WebGLProgram;
	readonly floor_array: WebGLVertexArrayObject;
	/* every board made so far; the first `count` of them are on show */
	readonly boards: t_scene_board[];
	count: number;
	/* the boards whose line is lit */
	lit: readonly number[];
	palette: t_scene_palette;
	yaw: number;
	pitch: number;
	zoom: number;
	/* how far right of the middle of the picture the boards sit */
	shift: number;
	/* the point of the floor the camera looks at, from the middle of the
	   boards: [0, 0] until the visitor zooms in on something */
	focus: readonly [x: number, z: number];
	/* the distance last worked out, and what it was worked out for */
	far: number;
	far_for: string;
};

/* What changes from one frame to the next, for one board. */
export type t_scene_frame =
{
	readonly carve_time: number;
	readonly race_time: number;
	/* where each bot is, in the order of the bots */
	readonly places: readonly t_scene_place[];
};

function batch_create(gl: WebGL2RenderingContext, mesh: Float32Array,
	solid: boolean): t_batch
{
	const buffer = scene_gl_buffer(gl, new Float32Array(0));
	const mesh_buffer = scene_gl_buffer(gl, mesh);

	if (solid)
		return {
			buffer, count: 0, corners: mesh.length / MESH_FLOATS,
			array: scene_gl_instanced(gl, [mesh_buffer, MESH_LAYOUT],
				[buffer, SOLID_LAYOUT]),
		};
	return {
		buffer, count: 0, corners: mesh.length / 2,
		array: scene_gl_instanced(gl, [mesh_buffer, SQUARE_LAYOUT],
			[buffer, DOT_LAYOUT]),
	};
}

function batch_fill(gl: WebGL2RenderingContext, batch: t_batch,
	data: Float32Array, floats: number): void
{
	scene_gl_refill(gl, batch.buffer, data);
	batch.count = data.length / floats;
}

function board_create(gl: WebGL2RenderingContext): t_scene_board
{
	return {
		walls: batch_create(gl, scene_mesh_cube(), true),
		routes: batch_create(gl, scene_mesh_cube(), true),
		ghost: batch_create(gl, scene_mesh_cube(), true),
		balls: batch_create(gl, scene_mesh_ball(), true),
		dots: batch_create(gl, scene_mesh_square(), false),
		show: { carving: null, bots: [] }, at: [0, 0],
	};
}

/* The scene on `canvas`, or null when the browser has no WebGL 2. */
export function scene_create(canvas: HTMLCanvasElement,
	palette: t_scene_palette): t_scene | null
{
	const gl = canvas.getContext("webgl2", { antialias: true, alpha: false });
	let floor_array: WebGLVertexArrayObject;

	if (gl === null)
		return null;
	/* 1. the floor is one square, drawn once */
	floor_array = gl.createVertexArray();
	gl.bindVertexArray(floor_array);
	gl.bindBuffer(gl.ARRAY_BUFFER, scene_gl_buffer(gl, scene_mesh_square()));
	gl.enableVertexAttribArray(0);
	gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
	gl.bindVertexArray(null);
	/* 2. everything else is a mesh drawn once per instance, per board */
	return {
		canvas, gl, palette, floor_array,
		solid: scene_gl_program(gl, SOLID_VERTEX, SOLID_FRAGMENT),
		dot: scene_gl_program(gl, DOT_VERTEX, DOT_FRAGMENT),
		floor: scene_gl_program(gl, FLOOR_VERTEX, FLOOR_FRAGMENT),
		boards: [board_create(gl)], count: 1, lit: [],
		yaw: YAW_START, pitch: PITCH_START, zoom: 1, shift: 0,
		focus: [0, 0], far: 0, far_for: "",
	};
}

/* The cells of one board, across and down: those of its maze, or of the
   usual maze while it is empty. */
function board_size(board: t_scene_board): t_board
{
	return [board.show.carving?.maze.width ?? MAZE_WIDTH,
		board.show.carving?.maze.height ?? MAZE_HEIGHT];
}

/* Where the middle of each of `sizes` boards goes on the floor, and the
   size of the whole they make. They stand in one column or in two,
   whichever makes the whole shorter from corner to corner, so the camera
   can stay near: for the usual maze one is in the middle, two stand one
   behind the other, three or four make a square. Every place is as big as
   the biggest board, and a board is put so that the lines of its cells
   meet those of the floor. */
export function scene_layout(sizes: readonly t_board[])
	: readonly [places: (readonly [number, number])[], whole: t_board]
{
	const wide = Math.max(...sizes.map((size) => size[0]));
	const deep = Math.max(...sizes.map((size) => size[1]));
	const whole_in = (columns: number): t_board => [
		columns * (wide + BOARD_GAP) - BOARD_GAP,
		Math.ceil(sizes.length / columns) * (deep + BOARD_GAP) - BOARD_GAP];
	const columns = sizes.length > 1 && Math.hypot(...whole_in(2))
		< Math.hypot(...whole_in(1)) ? 2 : 1;
	const whole = whole_in(columns);

	return [sizes.map((size, at) =>
	{
		const x = ((at % columns) + 0.5) * (wide + BOARD_GAP)
			- (whole[0] + BOARD_GAP) / 2;
		const z = (Math.floor(at / columns) + 0.5) * (deep + BOARD_GAP)
			- (whole[1] + BOARD_GAP) / 2;

		/* whole cells from the first board's lines */
		return [Math.round(x) + ((sizes[0][0] - size[0]) % 2) / 2,
			Math.round(z) + ((sizes[0][1] - size[1]) % 2) / 2] as const;
	}), whole];
}

function boards_on_show(scene: t_scene): t_scene_board[]
{
	return scene.boards.slice(0, scene.count);
}

/* Puts every board in its place, as seen from where the camera looks. */
function places_fit(scene: t_scene): void
{
	const places = scene_layout(boards_on_show(scene).map(board_size))[0];

	boards_on_show(scene).forEach((board, at) =>
	{
		board.at = [places[at][0] - scene.focus[0],
			places[at][1] - scene.focus[1]];
	});
}

/* Shows these maps and their bots, one board each, in these colours. Call
   it when any of them changes; a frame only moves the clocks. */
export function scene_show(scene: t_scene, shows: readonly t_scene_show[],
	palette: t_scene_palette): void
{
	const gl = scene.gl;
	const none = new Float32Array(0);
	const changed = Math.max(1, shows.length) !== scene.count;

	scene.count = Math.max(1, shows.length);
	while (scene.boards.length < scene.count)
		scene.boards.push(board_create(gl));
	const same_look = JSON.stringify(palette) === JSON.stringify(scene.palette);

	scene.palette = palette;
	boards_on_show(scene).forEach((board, at) =>
	{
		const show = shows[at] ?? { carving: null, bots: [] };
		const was = board.show;
		/* a board that shows what it showed is left as it is: one card
		   going in on one map does not build every map again */
		const same_map = same_look && was.carving === show.carving;
		const same_bots = same_map && was.bots.length === show.bots.length
			&& was.bots.every((bot, nth) =>
				bot.solving === show.bots[nth].solving
				&& bot.colour === show.bots[nth].colour);

		board.show = show;
		if (!same_map)
			batch_fill(gl, board.walls, show.carving === null ? none
				: scene_build_solids(show.carving, palette), SOLID_FLOATS);
		if (!same_bots)
		{
			batch_fill(gl, board.routes, show.carving === null ? none
				: scene_build_routes(show.carving.maze, show.bots),
				SOLID_FLOATS);
			batch_fill(gl, board.dots, show.carving === null ? none
				: scene_build_dots(show.carving.maze, show.bots), DOT_FLOATS);
		}
		if (show.carving === null)
			batch_fill(gl, board.ghost, none, SOLID_FLOATS);
	});
	/* another number of boards: the camera looks at them all again */
	if (changed)
	{
		scene.focus = [0, 0];
		scene.zoom = !scene_is_from_top(scene) ? 1
			: scene_camera_top_zoom(whole_of(scene), lens_of(scene));
	}
	places_fit(scene);
}

/* Shows the cells of the 42 on board `at` as a see-through hint; no
   cells, no hint. */
export function scene_show_ghost(scene: t_scene, at: number,
	cells: readonly number[]): void
{
	const board = scene.boards[at];
	const maze = board?.show.carving?.maze ?? null;

	if (board !== undefined && maze !== null)
		batch_fill(scene.gl, board.ghost,
			scene_build_ghost(maze, cells, scene.palette), SOLID_FLOATS);
}

/* Lights the line round these boards, to pick them out. */
export function scene_light(scene: t_scene, boards: readonly number[]): void
{
	scene.lit = boards;
}

/* Leaves the left of the picture free: the boards sit `shift` of half its
   width right of the middle. */
export function scene_shift(scene: t_scene, shift: number): void
{
	scene.shift = Math.max(0, Math.min(0.6, shift));
}

/* Turns the camera round the boards; angles in radians. */
export function scene_turn(scene: t_scene, yaw_rad: number, pitch_rad: number)
	: void
{
	scene.yaw += yaw_rad;
	scene.pitch = Math.min(PITCH_TOP,
		Math.max(PITCH_MIN, scene.pitch + pitch_rad));
}

/* Brings the camera nearer (`factor` under 1) or farther. Nearer, the
   point of the floor under `at` (CSS pixels from the top left corner of
   the canvas) stays under it, so a visitor zooms in on what they point
   at; farther, the camera goes back to looking at the middle. */
export function scene_zoom(scene: t_scene, factor: number,
	at?: readonly [x: number, y: number]): void
{
	const { clientWidth: wide, clientHeight: high } = scene.canvas;
	const whole = whole_of(scene);
	const fit = scene_is_from_top(scene)
		? scene_camera_top_zoom(whole, lens_of(scene)) : 1;
	const before = scene.zoom;
	const floor = at === undefined ? null : scene_camera_floor(
		camera_fit(scene)[0], lens_of(scene),
		[(at[0] / wide) * 2 - 1, 1 - (at[1] / high) * 2]);
	let focus = scene.focus;

	scene.zoom = Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, before * factor));
	if (scene.zoom >= fit)
		focus = [0, 0];
	else if (scene.zoom > before)
		/* farther: back towards the middle, there when all is in sight */
		focus = [focus[0] * (fit - scene.zoom) / (fit - before),
			focus[1] * (fit - scene.zoom) / (fit - before)];
	else if (floor !== null)
		focus = scene_camera_focus(focus, floor, scene.zoom / before);
	/* never past the edge of what there is to look at */
	scene.focus = [
		Math.max(-whole[0] / 2, Math.min(whole[0] / 2, focus[0])),
		Math.max(-whole[1] / 2, Math.min(whole[1] / 2, focus[1]))];
	places_fit(scene);
}

function lens_of(scene: t_scene): t_lens
{
	const { clientWidth: wide, clientHeight: high } = scene.canvas;

	return [Math.max(1, wide) / Math.max(1, high), scene.shift];
}

/* The size of everything on show, as one board. */
function whole_of(scene: t_scene): t_board
{
	return scene_layout(boards_on_show(scene).map(board_size))[1];
}

/* Looks straight down, or goes back to the tilted view. From the top the
   camera comes as near as the boards, square to the picture, let it. */
export function scene_view(scene: t_scene, from_top: boolean): void
{
	scene.yaw = from_top ? 0 : YAW_START;
	scene.pitch = from_top ? PITCH_TOP : PITCH_START;
	scene.zoom = from_top
		? scene_camera_top_zoom(whole_of(scene), lens_of(scene)) : 1;
	scene.focus = [0, 0];
	places_fit(scene);
}

export function scene_is_from_top(scene: t_scene): boolean
{
	return scene.pitch >= PITCH_TOP;
}

function canvas_fit(scene: t_scene): void
{
	const canvas = scene.canvas;
	const ratio = Math.min(2, window.devicePixelRatio || 1);
	const width = Math.max(1, Math.round(canvas.clientWidth * ratio));
	const height = Math.max(1, Math.round(canvas.clientHeight * ratio));

	if (canvas.width !== width || canvas.height !== height)
	{
		canvas.width = width;
		canvas.height = height;
	}
	scene.gl.viewport(0, 0, width, height);
}

/* The camera: at the one distance of what is on show in this picture,
   times the zoom. Turning does not move it nearer or farther. */
function camera_fit(scene: t_scene)
	: readonly [eye: t_vec3, view: Float32Array]
{
	const whole = whole_of(scene);
	const lens = lens_of(scene);
	const far_for = `${whole[0]}x${whole[1]}@${lens[0].toFixed(3)}`
		+ `+${lens[1].toFixed(3)}`;

	if (scene.far_for !== far_for)
	{
		scene.far = scene_camera_far(whole, lens);
		scene.far_for = far_for;
	}
	return scene_camera_at([scene.yaw, scene.pitch], lens,
		scene.far * scene.zoom);
}

/* What is under a point of the canvas, given in CSS pixels from its top
   left corner: the board (-1 when the point is on none) and the cell of
   its maze (-1 when it is on no cell). A ray from the eye through the
   point is followed down to the floor. */
export function scene_cell_at(scene: t_scene, x: number, y: number)
	: readonly [board: number, cell: number]
{
	const { clientWidth: wide, clientHeight: high } = scene.canvas;
	const floor = scene_camera_floor(camera_fit(scene)[0], lens_of(scene),
		[(x / wide) * 2 - 1, 1 - (y / high) * 2]);
	const at = floor === null ? -1 : boards_on_show(scene).findIndex(
		(board) => Math.abs(floor[0] - board.at[0])
			<= board_size(board)[0] / 2 + BOARD_REACH
			&& Math.abs(floor[1] - board.at[1])
			<= board_size(board)[1] / 2 + BOARD_REACH);
	const board = scene.boards[at];
	const maze = board?.show.carving?.maze ?? null;

	if (floor === null || board === undefined || maze === null)
		return [at, -1];
	const col = Math.floor(floor[0] - board.at[0] + maze.width / 2);
	const row = Math.floor(floor[1] - board.at[1] + maze.height / 2);

	if (col < 0 || row < 0 || col >= maze.width || row >= maze.height)
		return [at, -1];
	return [at, row * maze.width + col];
}

/* Where a point of board `at` is in the picture, in CSS pixels from the
   top left corner of the canvas. The point is given from the middle of
   the board, in cells across and down, on the floor. */
export function scene_point_at(scene: t_scene, at: number,
	point: readonly [x: number, z: number]): readonly [x: number, y: number]
{
	const { clientWidth: wide, clientHeight: high } = scene.canvas;
	const board = scene.boards[at] ?? scene.boards[0];
	const view = camera_fit(scene)[1];
	const x = board.at[0] + point[0];
	const z = board.at[1] + point[1];
	const depth = Math.max(0.001, view[3] * x + view[11] * z + view[15]);

	return [((view[0] * x + view[8] * z + view[12]) / depth + 1) * wide / 2,
		(1 - (view[1] * x + view[9] * z + view[13]) / depth) * high / 2];
}

/* The corner of board `at` that is highest in the picture, in CSS pixels:
   where its name goes. */
export function scene_board_top(scene: t_scene, at: number)
	: readonly [x: number, y: number]
{
	const size = board_size(scene.boards[at] ?? scene.boards[0]);
	const corners = [[-1, -1], [1, -1], [-1, 1], [1, 1]].map((corner) =>
		scene_point_at(scene, at,
			[(corner[0] * size[0]) / 2, (corner[1] * size[1]) / 2]));

	return corners.reduce((top, corner) => (corner[1] < top[1] ? corner : top));
}

/* How one list of solids is drawn: the material (see scene_shaders.ts), how
   see-through, and how much bigger than the shape itself. */
type t_look = readonly [look: number, alpha: number, swell: number];

const LOOK_GLASS: t_look = [0, 1, 0];
const LOOK_LIGHT: t_look = [1, 1, 0];
const LOOK_BALL: t_look = [2, 1, 0];
const LOOK_TRAIL_GLOW: t_look = [1, 0.22, TRAIL_GLOW];
const LOOK_BALL_GLOW: t_look = [3, 0.75, BALL_GLOW];
const LOOK_GHOST: t_look = [0, 0.4, 0];

function solids_draw(scene: t_scene, batch: t_batch, time: number,
	look: t_look): void
{
	const gl = scene.gl;

	if (batch.count === 0)
		return;
	gl.uniform1f(gl.getUniformLocation(scene.solid, "u_time"), time);
	gl.uniform1i(gl.getUniformLocation(scene.solid, "u_look"), look[0]);
	gl.uniform1f(gl.getUniformLocation(scene.solid, "u_alpha"), look[1]);
	gl.uniform1f(gl.getUniformLocation(scene.solid, "u_swell"), look[2]);
	gl.bindVertexArray(batch.array);
	gl.drawArraysInstanced(gl.TRIANGLES, 0, batch.corners, batch.count);
}

/* The camera as one board sees it: the whole view moved to where the
   board's middle is, and the eye counted from there. */
function board_camera(board: t_scene_board,
	camera: readonly [eye: t_vec3, view: Float32Array])
	: readonly [eye: t_vec3, view: Float32Array]
{
	const view = camera[1].slice();

	for (let row = 0; row < 4; row++)
		view[12 + row] += view[row] * board.at[0] + view[8 + row] * board.at[1];
	return [[camera[0][0] - board.at[0], camera[0][1],
		camera[0][2] - board.at[1]], view];
}

/* The grid floor, whole, then the patch of each board on it. The floor is
   under everything, so it leaves the depth alone. */
function floor_draw(scene: t_scene, view: Float32Array): void
{
	const gl = scene.gl;
	const uniform = (name: string): WebGLUniformLocation | null =>
		gl.getUniformLocation(scene.floor, name);
	const first = board_size(scene.boards[0]);

	gl.disable(gl.DEPTH_TEST);
	gl.useProgram(scene.floor);
	gl.uniform1f(uniform("u_reach"), FLOOR_REACH);
	gl.uniform3fv(uniform("u_screen"), scene_colour(scene.palette.screen));
	gl.uniform3fv(uniform("u_grid"), scene_colour(scene.palette.grid));
	gl.uniform3fv(uniform("u_frame"), scene_colour(scene.palette.frame));
	gl.bindVertexArray(scene.floor_array);
	/* 1. the whole floor, its lines where the first board's would be */
	gl.uniformMatrix4fv(uniform("u_view"), false,
		board_camera(scene.boards[0], [[0, 0, 0], view])[1]);
	gl.uniform2f(uniform("u_board"), first[0] / 2, first[1] / 2);
	gl.uniform2f(uniform("u_origin"), scene.boards[0].at[0],
		scene.boards[0].at[1]);
	gl.uniform1f(uniform("u_patch"), 0);
	gl.uniform1f(uniform("u_live"), 0);
	gl.drawArrays(gl.TRIANGLES, 0, 6);
	/* 2. each board's own patch, with the line round it */
	gl.uniform1f(uniform("u_patch"), 1);
	boards_on_show(scene).forEach((board, at) =>
	{
		const size = board_size(board);

		gl.uniformMatrix4fv(uniform("u_view"), false,
			board_camera(board, [[0, 0, 0], view])[1]);
		gl.uniform2f(uniform("u_board"), size[0] / 2, size[1] / 2);
		gl.uniform2f(uniform("u_origin"), board.at[0], board.at[1]);
		gl.uniform1f(uniform("u_live"), scene.lit.includes(at) ? LIVE_LIT
			: board.show.carving === null ? LIVE_EMPTY : LIVE_MAP);
		gl.drawArrays(gl.TRIANGLES, 0, 6);
	});
	gl.enable(gl.DEPTH_TEST);
}

/* One board: its lights, its walls, its trails, its balls, its hint. */
function board_draw(scene: t_scene, board: t_scene_board,
	draw: readonly [camera: readonly [t_vec3, Float32Array],
		frame: t_scene_frame]): void
{
	const gl = scene.gl;
	const [eye, view] = board_camera(board, draw[0]);
	const frame = draw[1];
	const carving = board.show.carving;

	if (carving === null)
		return;
	/* 1. the lights on the floor: added to it, and they leave the depth
	   alone */
	gl.enable(gl.BLEND);
	gl.blendFunc(gl.SRC_ALPHA, gl.ONE);
	gl.depthMask(false);
	gl.useProgram(scene.dot);
	gl.uniformMatrix4fv(gl.getUniformLocation(scene.dot, "u_view"), false,
		view);
	gl.uniform1f(gl.getUniformLocation(scene.dot, "u_time"), frame.race_time);
	gl.bindVertexArray(board.dots.array);
	gl.drawArraysInstanced(gl.TRIANGLES, 0, board.dots.corners,
		board.dots.count);
	gl.depthMask(true);
	gl.disable(gl.BLEND);
	/* 2. the solids: walls on the drawing clock, trails on the race clock */
	batch_fill(gl, board.balls, scene_build_balls(carving, board.show.bots,
		frame.places, frame.carve_time, scene.palette), SOLID_FLOATS);
	gl.useProgram(scene.solid);
	gl.uniformMatrix4fv(gl.getUniformLocation(scene.solid, "u_view"), false,
		view);
	gl.uniform3fv(gl.getUniformLocation(scene.solid, "u_eye"), eye);
	solids_draw(scene, board.walls, frame.carve_time, LOOK_GLASS);
	solids_draw(scene, board.routes, frame.race_time, LOOK_LIGHT);
	solids_draw(scene, board.balls, 0, LOOK_BALL);
	/* 3. the glow round the trails and the balls: added on top */
	gl.enable(gl.BLEND);
	gl.depthMask(false);
	solids_draw(scene, board.routes, frame.race_time, LOOK_TRAIL_GLOW);
	solids_draw(scene, board.balls, 0, LOOK_BALL_GLOW);
	/* 4. the hint of the 42, see-through, last */
	gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
	solids_draw(scene, board.ghost, 0, LOOK_GHOST);
	gl.depthMask(true);
	gl.disable(gl.BLEND);
}

/* Draws one frame: `frames` has the clocks of each board on show. */
export function scene_draw(scene: t_scene,
	frames: readonly t_scene_frame[]): void
{
	const gl = scene.gl;
	const screen = scene_colour(scene.palette.screen);
	let camera: readonly [t_vec3, Float32Array];

	canvas_fit(scene);
	camera = camera_fit(scene);
	gl.clearColor(screen[0], screen[1], screen[2], 1);
	gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
	gl.enable(gl.DEPTH_TEST);
	gl.disable(gl.BLEND);
	floor_draw(scene, camera[1]);
	boards_on_show(scene).forEach((board, at) =>
	{
		if (frames[at] !== undefined)
			board_draw(scene, board, [camera, frames[at]]);
	});
	gl.bindVertexArray(null);
}
