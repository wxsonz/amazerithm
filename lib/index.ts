/* lib/index.ts: what lib publishes. Nothing here knows about mazes. */

export type { t_rng } from "./lib_rng.ts";
export { lib_rng_create, lib_rng_shuffle } from "./lib_rng.ts";
