/* ui/scene/scene_camera.ts: where the camera stands. It keeps one distance
   for a board, whatever way the board is turned: turning never zooms. */

import {
	scene_look_at, scene_multiply, scene_perspective, scene_ray,
	type t_vec3,
} from "./scene_math.ts";

/* The cells of a board, across and down. */
export type t_board = readonly [wide: number, deep: number];
/* Which way the camera looks from: round the board, and how high. */
export type t_pose = readonly [yaw: number, pitch: number];
/* The lens: the shape of the picture (wide / high), and how far the
   middle of what is looked at sits right of the middle of the picture, as
   a part of half its width (0: in the middle). A shift leaves the left of
   the picture free for what is written there. */
export type t_lens = readonly [aspect: number, shift: number];

export const FOV_RAD = 0.56;
export const PITCH_MIN = 0.3;
export const PITCH_TOP = 1.5607;
export const PITCH_START = 0.98;
export const YAW_START = -0.32;

const BOARD_MARGIN = 0.6;
/* the tallest thing on the board: the beacon on the exit */
const BOARD_TALLEST = 1.0;
/* how much of the picture the board may fill, from the middle outwards */
const VIEW_FILL = 0.93;
/* less of it upwards: the hint line sits over the top of the screen */
const VIEW_FILL_UP = 0.78;
/* the ways round the board that are tried to find the one distance */
const YAWS = 24;

/* The camera at distance `far` from the middle of the board. */
export function scene_camera_at(pose: t_pose, lens: t_lens, far: number)
	: readonly [eye: t_vec3, view: Float32Array]
{

	const eye: t_vec3 = [
		far * Math.cos(pose[1]) * Math.sin(pose[0]),
		far * Math.sin(pose[1]),
		far * Math.cos(pose[1]) * Math.cos(pose[0]),
	];

	/* the shift: every point moves right by `shift` of its own depth, so
	   row 0 of the matrix gets `shift` times row 3 */
	const view = scene_multiply(
		scene_perspective(FOV_RAD, lens[0], 0.5, 900),
		scene_look_at(eye, [0, 0, 0]));

	for (let column = 0; column < 4; column++)
		view[column * 4] += lens[1] * view[column * 4 + 3];
	return [eye, view];
}

/* Is every corner of the board, and of the walls on it, inside the
   picture? */
export function scene_camera_sees(view: Float32Array, board: t_board,
	shift: number): boolean
{
	const half_wide = board[0] / 2 + BOARD_MARGIN;
	const half_deep = board[1] / 2 + BOARD_MARGIN;

	for (const x of [-half_wide, half_wide])
	{
		for (const z of [-half_deep, half_deep])
		{
			for (const y of [0, BOARD_TALLEST])
			{
				const depth = view[3] * x + view[7] * y + view[11] * z
					+ view[15];
				const across = view[0] * x + view[4] * y + view[8] * z
					+ view[12];
				const up = view[1] * x + view[5] * y + view[9] * z + view[13];

				if (depth <= 0 || Math.abs(across - shift * depth)
					> depth * (1 - Math.abs(shift)) * VIEW_FILL
					|| up > depth * VIEW_FILL_UP || up < -depth * VIEW_FILL)
					return false;
			}
		}
	}
	return true;
}

/* The nearest distance from which one pose shows the whole board. */
function near_for(pose: t_pose, lens: t_lens, board: t_board): number
{
	let near = 4;
	let far = 400;

	for (let halving = 0; halving < 22; halving++)
	{
		const middle = (near + far) / 2;

		if (scene_camera_sees(scene_camera_at(pose, lens, middle)[1], board,
			lens[1]))
			far = middle;
		else
			near = middle;
	}
	return far;
}

/* The one distance of a board: the nearest from which the whole board is
   in the picture at the starting tilt whichever way it is turned. */
export function scene_camera_far(board: t_board, lens: t_lens): number
{
	let far = 0;

	for (let turn = 0; turn < YAWS; turn++)
		far = Math.max(far, near_for(
			[YAW_START + (turn * Math.PI * 2) / YAWS, PITCH_START], lens,
			board));
	return far;
}

/* How much nearer than that the camera may come when it looks straight
   down with the board square to the picture: the zoom of the top view. */
export function scene_camera_top_zoom(board: t_board, lens: t_lens): number
{
	return near_for([0, PITCH_TOP], lens, board)
		/ scene_camera_far(board, lens);
}

/* The point of the floor under a point of the picture, counted from what
   the camera looks at. The point of the picture is given from its middle:
   -1 to 1 across, -1 to 1 upwards. Null above the horizon. */
export function scene_camera_floor(eye: t_vec3, lens: t_lens,
	point: readonly [x: number, y: number])
	: readonly [x: number, z: number] | null
{
	const ray = scene_ray(eye, [FOV_RAD, lens[0]],
		[point[0] - lens[1], point[1]]);
	const reach = -eye[1] / ray[1];

	if (ray[1] >= 0)
		return null;
	return [eye[0] + ray[0] * reach, eye[2] + ray[2] * reach];
}

/* Where the camera looks after its distance is multiplied by `factor`, so
   that the point of the floor that was under the pointer (`floor`, from
   scene_camera_floor before the zoom) is still under it. */
export function scene_camera_focus(focus: readonly [number, number],
	floor: readonly [number, number], factor: number)
	: readonly [x: number, z: number]
{
	return [focus[0] + (1 - factor) * floor[0],
		focus[1] + (1 - factor) * floor[1]];
}
