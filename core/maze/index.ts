/* core/maze/index.ts: what the maze folder publishes. */

export {
	maze_closed, maze_open_grid, maze_step, maze_is_free, maze_is_open,
	maze_open, maze_shut,
	maze_exits, maze_ways, maze_wall_id,
} from "./maze_grid.ts";
export { maze_dead_ends, maze_open_areas } from "./maze_facts.ts";
export {
	maze_engraving_cells, maze_engraving_fits,
} from "./maze_engraving.ts";
