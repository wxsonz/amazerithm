/* ui/scene/scene_math.ts: the little matrix arithmetic a camera needs.
   Matrices are 16 numbers, column by column, as WebGL reads them. */

export type t_vec3 = readonly [number, number, number];

export function scene_perspective(fov_rad: number, aspect: number,
	near: number, far: number): Float32Array
{
	const out = new Float32Array(16);
	const scale = 1 / Math.tan(fov_rad / 2);

	out[0] = scale / aspect;
	out[5] = scale;
	out[10] = (far + near) / (near - far);
	out[11] = -1;
	out[14] = (2 * far * near) / (near - far);
	return out;
}

function normalised(v: t_vec3): t_vec3
{
	const length = Math.hypot(v[0], v[1], v[2]);

	return [v[0] / length, v[1] / length, v[2] / length];
}

function cross(a: t_vec3, b: t_vec3): t_vec3
{
	return [
		a[1] * b[2] - a[2] * b[1],
		a[2] * b[0] - a[0] * b[2],
		a[0] * b[1] - a[1] * b[0],
	];
}

function dot(a: t_vec3, b: t_vec3): number
{
	return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
}

/* The matrix of a camera at `eye` looking at `target`, y up. */
export function scene_look_at(eye: t_vec3, target: t_vec3): Float32Array
{
	const back = normalised(
		[eye[0] - target[0], eye[1] - target[1], eye[2] - target[2]]);
	const right = normalised(cross([0, 1, 0], back));
	const up = cross(back, right);

	return new Float32Array([
		right[0], up[0], back[0], 0,
		right[1], up[1], back[1], 0,
		right[2], up[2], back[2], 0,
		-dot(right, eye), -dot(up, eye), -dot(back, eye), 1,
	]);
}

/* The direction from a camera at `eye`, looking at the origin, through a
   point of its picture. `lens` is the field of view and the aspect;
   `point` runs from -1 to 1 across and up the picture. */
export function scene_ray(eye: t_vec3, lens: readonly [number, number],
	point: readonly [number, number]): t_vec3
{
	const back = normalised(eye);
	const right = normalised(cross([0, 1, 0], back));
	const up = cross(back, right);
	const reach = Math.tan(lens[0] / 2);
	const across = point[0] * reach * lens[1];
	const high = point[1] * reach;

	return [
		right[0] * across + up[0] * high - back[0],
		right[1] * across + up[1] * high - back[1],
		right[2] * across + up[2] * high - back[2],
	];
}

/* a * b: apply b first, then a. */
export function scene_multiply(a: Float32Array, b: Float32Array): Float32Array
{
	const out = new Float32Array(16);

	for (let col = 0; col < 4; col++)
	{
		for (let row = 0; row < 4; row++)
		{
			let sum = 0;

			for (let k = 0; k < 4; k++)
				sum += a[k * 4 + row] * b[col * 4 + k];
			out[col * 4 + row] = sum;
		}
	}
	return out;
}

/* "#rrggbb" as three numbers from 0 to 1. */
export function scene_colour(hex: string): t_vec3
{
	const value = Number.parseInt(hex.slice(1), 16);

	return [
		((value >> 16) & 255) / 255,
		((value >> 8) & 255) / 255,
		(value & 255) / 255,
	];
}
