/* ui/scene/scene_gl.ts: the WebGL chores: compile a program, load a buffer,
   tie a mesh to a list of instances. */

/* One attribute of a buffer: its slot in the shader and how many floats. */
export type t_gl_attribute = readonly [location: number, floats: number];

export function scene_gl_program(gl: WebGL2RenderingContext, vertex: string,
	fragment: string): WebGLProgram
{
	const program = gl.createProgram();

	for (const [type, source] of
		[[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]] as const)
	{
		const shader = gl.createShader(type)!;

		gl.shaderSource(shader, source);
		gl.compileShader(shader);
		if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS))
			throw new Error(`shader: ${gl.getShaderInfoLog(shader)}`);
		gl.attachShader(program, shader);
	}
	gl.linkProgram(program);
	if (!gl.getProgramParameter(program, gl.LINK_STATUS))
		throw new Error(`program: ${gl.getProgramInfoLog(program)}`);
	return program;
}

export function scene_gl_buffer(gl: WebGL2RenderingContext,
	data: Float32Array): WebGLBuffer
{
	const buffer = gl.createBuffer();

	gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
	gl.bufferData(gl.ARRAY_BUFFER, data, gl.DYNAMIC_DRAW);
	return buffer;
}

export function scene_gl_refill(gl: WebGL2RenderingContext,
	buffer: WebGLBuffer, data: Float32Array): void
{
	gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
	gl.bufferData(gl.ARRAY_BUFFER, data, gl.DYNAMIC_DRAW);
}

function attributes_bind(gl: WebGL2RenderingContext, buffer: WebGLBuffer,
	attributes: readonly t_gl_attribute[], per_instance: boolean): void
{
	const stride = attributes.reduce((sum, a) => sum + a[1], 0) * 4;
	let offset = 0;

	gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
	for (const [location, floats] of attributes)
	{
		gl.enableVertexAttribArray(location);
		gl.vertexAttribPointer(location, floats, gl.FLOAT, false, stride,
			offset);
		gl.vertexAttribDivisor(location, per_instance ? 1 : 0);
		offset += floats * 4;
	}
}

/* A vertex array that draws `mesh` once per row of `instances`. */
export function scene_gl_instanced(gl: WebGL2RenderingContext,
	mesh: readonly [WebGLBuffer, readonly t_gl_attribute[]],
	instances: readonly [WebGLBuffer, readonly t_gl_attribute[]])
	: WebGLVertexArrayObject
{
	const array = gl.createVertexArray();

	gl.bindVertexArray(array);
	attributes_bind(gl, mesh[0], mesh[1], false);
	attributes_bind(gl, instances[0], instances[1], true);
	gl.bindVertexArray(null);
	return array;
}
