/* ui/scene/scene_shaders.ts: the three small programs the scene draws with:
   solids (walls, blocks, trails, balls), lights on the floor, and the floor
   itself, a laser grid that runs to the horizon. */

/* Solids. An instance rises between `born` and `born + 1` and sinks between
   `gone` and `gone + 1`, on the clock in u_time. u_look picks the material:
   0 glass with a lit top, 1 plain light, 2 a ball, 3 the halo round a ball.
   u_swell makes the shape bigger, for the glow drawn round a light. */
export const SOLID_VERTEX = `#version 300 es
precision highp float;
layout(location = 0) in vec3 a_pos;
layout(location = 1) in vec3 a_normal;
layout(location = 2) in vec3 i_centre;
layout(location = 3) in vec3 i_half;
layout(location = 4) in vec3 i_colour;
layout(location = 5) in vec2 i_life;
uniform mat4 u_view;
uniform float u_time;
uniform int u_look;
uniform float u_swell;
out vec3 v_normal;
out vec3 v_colour;
out vec3 v_world;
out float v_up;
void main()
{
	float up = clamp(u_time - i_life.x, 0.0, 1.0)
		* (1.0 - clamp(u_time - i_life.y, 0.0, 1.0));
	vec3 half_size = i_half
		+ (u_look == 3 ? vec3(u_swell) : vec3(u_swell, 0.0, u_swell));
	vec3 world = i_centre + a_pos * half_size;
	world.y *= up;
	v_normal = a_normal;
	v_colour = i_colour;
	v_world = world;
	v_up = a_pos.y * 0.5 + 0.5;
	gl_Position = up <= 0.0
		? vec4(2.0, 2.0, 2.0, 1.0) : u_view * vec4(world, 1.0);
}`;

export const SOLID_FRAGMENT = `#version 300 es
precision highp float;
precision highp int;
in vec3 v_normal;
in vec3 v_colour;
in vec3 v_world;
in float v_up;
uniform vec3 u_eye;
uniform int u_look;
uniform float u_alpha;
out vec4 o_colour;
void main()
{
	vec3 normal = normalize(v_normal);
	float facing = max(dot(normal, normalize(u_eye - v_world)), 0.0);
	vec3 colour = v_colour;
	float alpha = u_alpha;
	if (u_look == 0)
	{
		float side = mix(0.14, 0.62, v_up * v_up);
		colour *= mix(side, 1.0, step(0.5, normal.y));
	}
	else if (u_look == 2)
		colour = colour * (0.6 + 0.4 * facing) + 0.55 * pow(facing, 10.0);
	else if (u_look == 3)
		alpha *= pow(facing, 3.0);
	o_colour = vec4(colour, alpha);
}`;

/* Lights on the floor: one per cell a bot looked at. A light shows from
   `born` on, bigger while it is new, so the eye finds where a bot is
   looking. They are added to the floor, so two lights make a brighter one. */
export const DOT_VERTEX = `#version 300 es
precision highp float;
layout(location = 0) in vec2 a_pos;
layout(location = 1) in vec3 i_centre;
layout(location = 2) in float i_radius;
layout(location = 3) in vec3 i_colour;
layout(location = 4) in float i_born;
uniform mat4 u_view;
uniform float u_time;
out vec2 v_uv;
out vec3 v_colour;
out float v_new;
void main()
{
	float age = u_time - i_born;
	v_new = clamp(1.0 - age / 2.5, 0.0, 1.0);
	float size = i_radius * (1.7 + 1.5 * v_new);
	vec3 world = i_centre + vec3(a_pos.x, 0.0, a_pos.y) * size;
	v_uv = a_pos;
	v_colour = i_colour;
	gl_Position = age < 0.0
		? vec4(2.0, 2.0, 2.0, 1.0) : u_view * vec4(world, 1.0);
}`;

export const DOT_FRAGMENT = `#version 300 es
precision highp float;
in vec2 v_uv;
in vec3 v_colour;
in float v_new;
out vec4 o_colour;
void main()
{
	float soft = clamp(1.0 - length(v_uv), 0.0, 1.0);
	float alpha = soft * soft * (0.62 + 0.38 * v_new);
	if (alpha <= 0.0)
		discard;
	o_colour = vec4(v_colour, alpha);
}`;

/* The floor: a grid of one line per cell edge, fading with distance. It is
   drawn once whole (u_patch 0), then once for each board (u_patch 1): only
   the floor near that board, lighter where the maze goes and with a bright
   line round it. u_origin is where the board's middle is on the whole
   floor. u_live is 0 while the board is empty, and the line round it is
   dim; above 1 it is brighter: the board is picked. */
export const FLOOR_VERTEX = `#version 300 es
precision highp float;
layout(location = 0) in vec2 a_pos;
uniform mat4 u_view;
uniform float u_reach;
out vec2 v_at;
void main()
{
	v_at = a_pos * u_reach;
	gl_Position = u_view * vec4(v_at.x, -0.004, v_at.y, 1.0);
}`;

export const FLOOR_FRAGMENT = `#version 300 es
precision highp float;
in vec2 v_at;
uniform vec2 u_board;
uniform vec2 u_origin;
uniform float u_patch;
uniform float u_live;
uniform vec3 u_screen;
uniform vec3 u_grid;
uniform vec3 u_frame;
out vec4 o_colour;
void main()
{
	vec2 cells = v_at - u_board;
	vec2 pixel = max(fwidth(cells), vec2(0.0001));
	vec2 to_line = abs(fract(cells - 0.5) - 0.5) / (pixel * 1.3);
	float line = 1.0 - min(min(to_line.x, to_line.y), 1.0);
	line *= 1.0 - clamp(max(pixel.x, pixel.y) * 1.8, 0.0, 1.0);
	float fade = exp(-length(v_at + u_origin) * 0.032);
	vec2 outside = abs(v_at) - u_board;
	float away = max(outside.x, outside.y);
	if (u_patch > 0.5 && away > 1.4)
		discard;
	float inside = (1.0 - smoothstep(-0.02, 0.02, away)) * u_patch;
	vec3 colour = u_screen + u_grid * line * mix(0.75 * fade, 0.30, inside);
	colour += u_grid * 0.07 * inside;
	float edge = fwidth(away);
	float frame = smoothstep(0.30 - edge, 0.30, away)
		- smoothstep(0.38, 0.38 + edge, away);
	float glow = exp(-abs(away - 0.34) * 4.5) * 0.30;
	colour += u_frame * (frame + glow) * mix(0.22, 1.0, u_live) * u_patch;
	o_colour = vec4(colour, 1.0);
}`;
