/* core/maze/maze_engraving.ts: where the closed cells of the 42 go. The digits
   are drawn as the subject draws them: seven cells wide, five tall. */

import { ENGRAVING_MIN_HEIGHT, ENGRAVING_MIN_WIDTH } from "#shared";

const DIGIT_FOUR = ["X..", "X..", "XXX", "..X", "..X"];
const DIGIT_TWO = ["XXX", "..X", "XXX", "X..", "XXX"];
const DIGIT_WIDTH = 3;
const TWO_OFFSET = 4;

/* Can a grid of this size take the 42 and a free cell all round it? */
export function maze_engraving_fits(width: number, height: number): boolean
{
	return width >= ENGRAVING_MIN_WIDTH && height >= ENGRAVING_MIN_HEIGHT;
}

/* The cells of the 42, or none when the grid is too small. The free column
   between the digits is the centre column, so the centre cell stays open. */
export function maze_engraving_cells(width: number, height: number): number[]
{
	const cells: number[] = [];
	const left = Math.floor(width / 2) - 3;
	const top = Math.floor((height - DIGIT_FOUR.length) / 2);

	if (!maze_engraving_fits(width, height))
		return cells;
	for (let row = 0; row < DIGIT_FOUR.length; row++)
	{
		for (let col = 0; col < DIGIT_WIDTH; col++)
		{
			const cell = (top + row) * width + left + col;

			if (DIGIT_FOUR[row][col] === "X")
				cells.push(cell);
			if (DIGIT_TWO[row][col] === "X")
				cells.push(cell + TWO_OFFSET);
		}
	}
	return cells;
}
