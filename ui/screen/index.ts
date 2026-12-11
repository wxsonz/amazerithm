/* ui/screen/index.ts: what the screen folder publishes. */

export type {
	t_screen, t_screen_handlers, t_screen_mark,
} from "./screen.ts";
export {
	SCREEN_FLOOR, SCREEN_OUTSIDE, screen_create, screen_show, screen_ghost,
	screen_draw, screen_mark, screen_at, screen_slot, screen_offer,
	screen_turn, screen_zoom, screen_view, screen_is_from_top,
	screen_part_html, screen_flash, screen_fold,
} from "./screen.ts";
