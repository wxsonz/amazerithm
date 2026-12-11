/* ui/stage/index.ts: what the stage folder publishes. */

export type { t_stage, t_stage_drop } from "./stage.ts";
export {
	STAGE_MAPS_MAX, STAGE_ALL, STAGE_BESIDE, stage_create, stage_desk,
	stage_targets, stage_desk_cards, stage_loaded, stage_pick, stage_add,
	stage_close, stage_clear, stage_play, stage_remove_bot, stage_move_end,
	stage_reseed, stage_place_file, stage_is_in, stage_offer,
} from "./stage.ts";
export {
	stage_is_drawn, stage_settle, stage_is_moving, stage_tick, stage_lead,
	stage_position, stage_length, stage_draw_steps, stage_seek, stage_step,
	stage_restart, stage_pause, stage_set_pace, stage_finish_drawing,
} from "./stage_clock.ts";
