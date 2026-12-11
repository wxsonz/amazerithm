/* shared/index.ts: what the shared folder publishes. */

export type {
	t_maze, t_maze_request, t_carve_step, t_carving, t_solving,
	t_carve_fn, t_solve_fn, t_card, t_card_kind, t_card_mark,
	t_card_step,
} from "./types.ts";
export {
	MAZE_WIDTH, MAZE_HEIGHT, ENGRAVING_MIN_WIDTH, ENGRAVING_MIN_HEIGHT,
	BOTS_MAX, FILE_SIDE_MAX, SIDE_NORTH, SIDE_EAST, SIDE_SOUTH, SIDE_WEST,
} from "./limits.ts";
