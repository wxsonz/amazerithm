/* core/finish/index.ts: what the finish folder publishes. One row per chip
   that changes a drawn maze (FLOW-4), in the order they are applied. */

import type { t_carving, t_maze } from "#shared";
import { lib_rng_create } from "#lib";
import { finish_braid, finish_holes, type t_finishing }
	from "./finish_passes.ts";

/* Holes come before the braid, so the braid also sees the dead ends that
   are left when both are asked for. */
const FINISH_PASSES: Readonly<Record<string, (job: t_finishing) => void>> =
{
	"chip.holes": finish_holes,
	"chip.braid": finish_braid,
};
/* keeps a chip's dice apart from those that drew the map */
const SEED_TWIST = 0x5bd1e995;

function maze_copy(maze: t_maze): t_maze
{
	return { ...maze, walls: maze.walls.slice() };
}

/* The carving with chip `chip_id` applied: a new maze and the old steps
   followed by the chip's own. Null when `chip_id` names no pass. */
export function finish_apply(chip_id: string, carving: t_carving,
	seed: number): t_carving | null
{
	const steps = [...carving.steps];
	const maze = maze_copy(carving.maze);

	if (!Object.hasOwn(FINISH_PASSES, chip_id))
		return null;
	FINISH_PASSES[chip_id]({
		maze, rng: lib_rng_create(seed ^ SEED_TWIST), steps,
	});
	return { maze, steps, starts_open: carving.starts_open,
		mended_from: carving.mended_from };
}

/* The ids of every chip that changes a drawn maze, in the order they are
   to be applied. */
export function finish_ids(): string[]
{
	return Object.keys(FINISH_PASSES);
}
