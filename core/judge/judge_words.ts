/* core/judge/judge_words.ts: the verdict on a maze, in words, for each of
   the two modes of the subject: PERFECT on, and PERFECT off (a board with
   loops, as for a Pac-Man game). */

import type { t_judging } from "./judge_facts.ts";

export type t_verdict =
{
	readonly fits: boolean;
	/* when it fits: what is good about it. When not: every fault. */
	readonly why: string;
};

/* a couple of dead ends are let through when PERFECT is off */
export const JUDGE_DEAD_ENDS_MAX = 2;
export const JUDGE_LOOPS_MIN = 2;

function count(n: number, one: string, many: string): string
{
	return `${n} ${n === 1 ? one : many}`;
}

/* The faults that fail a maze whatever the mode. */
function faults_common(judging: t_judging): string[]
{
	const faults: string[] = [];

	if (!judging.coherent)
		faults.push("neighbours disagree about a wall");
	if (!judging.border_closed)
		faults.push("the border has a gap");
	if (!judging.ends_ok)
		faults.push("entry or exit is misplaced");
	else if (judging.cut_off > 0)
		faults.push(`${count(judging.cut_off, "cell is", "cells are")}`
			+ " cut off");
	if (judging.open_areas > 0)
		faults.push("an open area of 3 x 3");
	if (judging.fits_42 && !judging.has_42)
		faults.push(judging.closed_cells === 0 ? "no 42"
			: "closed cells that don't spell the subject's 42");
	return faults;
}

function verdict(faults: string[], good: string): t_verdict
{
	return {
		fits: faults.length === 0,
		why: faults.length === 0 ? good : faults.join(", "),
	};
}

/* The maze as an answer to PERFECT=True. */
export function judge_perfect(judging: t_judging): t_verdict
{
	const faults = faults_common(judging);

	if (judging.loops > 0)
		faults.push(count(judging.loops, "loop", "loops"));
	return verdict(faults, "one path between any two cells");
}

/* The maze as an answer to PERFECT=False. */
export function judge_board(judging: t_judging): t_verdict
{
	const faults = faults_common(judging);

	if (judging.loops === 0)
		faults.push("no loop");
	else if (judging.loops < JUDGE_LOOPS_MIN)
		faults.push("only one loop");
	if (judging.dead_ends > JUDGE_DEAD_ENDS_MAX)
		faults.push(count(judging.dead_ends, "dead end", "dead ends"));
	if (!judging.corners_open)
		faults.push("a corner or the centre is closed");
	return verdict(faults, judging.dead_ends === 0
		? "loops and no dead end at all: the bonus"
		: `loops, and only ${count(judging.dead_ends, "dead end",
			"dead ends")}`);
}
