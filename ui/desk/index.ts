/* ui/desk/index.ts: what the desk folder publishes. */

export type { t_desk, t_desk_bot, t_desk_part } from "./desk_state.ts";
export {
	DESK_PACES, DESK_FILE_MAP, DESK_CHIP_42, desk_create, desk_place_map,
	desk_place_file, desk_place_bot, desk_remove_bot, desk_toggle_chip,
	desk_move_end, desk_reseed, desk_restart_race, desk_finish_drawing,
	desk_set_pace, desk_clear,
} from "./desk_state.ts";
export type { t_bot_phase, t_bot_status } from "./desk_clock.ts";
export {
	desk_carve_time, desk_is_drawn, desk_race_time, desk_bot_status,
	desk_bot_steps,
	desk_is_moving, desk_tick,
} from "./desk_clock.ts";
export { desk_trace } from "./desk_trace.ts";
export {
	desk_draw_steps, desk_length, desk_position, desk_seek, desk_step,
	desk_pause, desk_keep_pace, desk_race_to, desk_follow,
} from "./desk_playback.ts";
