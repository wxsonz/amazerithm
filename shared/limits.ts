/* shared/limits.ts: the fixed limits (FLOW-3) and the numbers someone tunes
   (FLOW-4). Running into a limit is refused and said, never a crash. */

export const MAZE_WIDTH = 20;
export const MAZE_HEIGHT = 15;

/* the 42 needs seven cells by five, plus one free cell all round */
export const ENGRAVING_MIN_WIDTH = 9;
export const ENGRAVING_MIN_HEIGHT = 7;

/* the longest side of a maze read from a visitor's file */
export const FILE_SIDE_MAX = 80;

/* how many bots race on the desk at once */
export const BOTS_MAX = 4;

/* wall sides, in the bit order of the subject */
export const SIDE_NORTH = 0;
export const SIDE_EAST = 1;
export const SIDE_SOUTH = 2;
export const SIDE_WEST = 3;
