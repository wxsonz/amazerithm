/* core/judge/index.ts: what the judge folder publishes. */

export type { t_judging } from "./judge_facts.ts";
export { judge_maze } from "./judge_facts.ts";
export type { t_verdict } from "./judge_words.ts";
export {
	JUDGE_DEAD_ENDS_MAX, JUDGE_LOOPS_MIN, judge_board, judge_perfect,
} from "./judge_words.ts";
