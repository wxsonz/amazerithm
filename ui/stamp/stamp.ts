/* ui/stamp/stamp.ts: the verdict on the maze on the screen, written on the
   screen itself: how it stands as an answer to each mode of the subject,
   and, for a maze from a file, whether its path line holds. */

import type { t_maze } from "#shared";
import { judge_board, judge_maze, judge_perfect } from "#core/judge";
import { output_path_check } from "#core/output";
import { solve_shortest_steps } from "#core/solve";

export type t_stamp_row =
{
	/* what is judged, in the subject's own spelling */
	readonly label: string;
	readonly fits: boolean;
	readonly why: string;
};

/* The rows for this maze. `path` is the path line of the file the maze was
   read from, or null for a maze drawn here. */
export function stamp_rows(maze: t_maze, path: string | null): t_stamp_row[]
{
	const judging = judge_maze(maze);
	const rows: t_stamp_row[] =
	[
		{ label: "PERFECT=True", ...judge_perfect(judging) },
		{ label: "PERFECT=False", ...judge_board(judging) },
	];

	if (path !== null)
		rows.push({ label: "Path", ...output_path_check(maze, path,
			solve_shortest_steps(maze)) });
	return rows;
}

export function stamp_html(rows: readonly t_stamp_row[]): string
{
	return rows.map((row) => `<div class="row" data-fits="${row.fits}">`
		+ `<dt>${row.label}</dt>`
		+ `<dd><b>${row.fits ? "Fits" : "Fails"}</b> ${row.why}</dd></div>`)
		.join("");
}
