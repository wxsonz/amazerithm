/* ui/scene/index.ts: what the scene folder publishes. */

export type { t_scene, t_scene_frame, t_scene_show } from "./scene.ts";
export {
	scene_create, scene_show, scene_show_ghost, scene_draw, scene_turn,
	scene_zoom, scene_view, scene_is_from_top, scene_cell_at, scene_layout,
	scene_light, scene_shift, scene_point_at, scene_board_top,
} from "./scene.ts";
export type { t_board, t_lens, t_pose } from "./scene_camera.ts";
export {
	PITCH_START, PITCH_TOP, YAW_START, scene_camera_at, scene_camera_far,
	scene_camera_sees, scene_camera_top_zoom, scene_camera_floor,
	scene_camera_focus,
} from "./scene_camera.ts";
export type {
	t_scene_bot, t_scene_palette, t_scene_place,
} from "./scene_build.ts";
export {
	SOLID_FLOATS, DOT_FLOATS, scene_build_solids, scene_build_ghost,
	scene_build_routes, scene_build_dots, scene_build_balls,
} from "./scene_build.ts";
