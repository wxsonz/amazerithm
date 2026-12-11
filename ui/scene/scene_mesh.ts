/* ui/scene/scene_mesh.ts: the three shapes everything is drawn from: a cube,
   a ball and a flat square. Position and normal per corner, as triangles. */

/* floats per corner of a solid mesh: position 3, normal 3 */
export const MESH_FLOATS = 6;

/* A cube from -1 to 1. */
export function scene_mesh_cube(): Float32Array
{
	const out: number[] = [];
	const faces =
	[
		[[1, 0, 0], [0, 1, 0], [0, 0, 1]],
		[[-1, 0, 0], [0, 0, 1], [0, 1, 0]],
		[[0, 1, 0], [0, 0, 1], [1, 0, 0]],
		[[0, -1, 0], [1, 0, 0], [0, 0, 1]],
		[[0, 0, 1], [1, 0, 0], [0, 1, 0]],
		[[0, 0, -1], [0, 1, 0], [1, 0, 0]],
	];

	for (const [normal, right, up] of faces)
	{
		for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1],
			[-1, 1]])
		{
			for (let axis = 0; axis < 3; axis++)
				out.push(normal[axis] + right[axis] * a + up[axis] * b);
			out.push(...normal);
		}
	}
	return new Float32Array(out);
}

/* A ball of radius 1. On a ball the normal is the position. */
export function scene_mesh_ball(): Float32Array
{
	const out: number[] = [];
	const rings = 14;
	const slices = 20;

	function corner(ring: number, slice: number): void
	{
		const tilt = (ring / rings) * Math.PI;
		const turn = (slice / slices) * Math.PI * 2;
		const x = Math.sin(tilt) * Math.cos(turn);
		const y = Math.cos(tilt);
		const z = Math.sin(tilt) * Math.sin(turn);

		out.push(x, y, z, x, y, z);
	}
	for (let ring = 0; ring < rings; ring++)
	{
		for (let slice = 0; slice < slices; slice++)
		{
			corner(ring, slice);
			corner(ring + 1, slice);
			corner(ring + 1, slice + 1);
			corner(ring, slice);
			corner(ring + 1, slice + 1);
			corner(ring, slice + 1);
		}
	}
	return new Float32Array(out);
}

/* A flat square from -1 to 1, two floats per corner. */
export function scene_mesh_square(): Float32Array
{
	return new Float32Array([-1, -1, 1, -1, 1, 1, -1, -1, 1, 1, -1, 1]);
}
