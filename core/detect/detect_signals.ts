/* core/detect/detect_signals.ts: the shapes looked for in a function, one
   row each (FLOW-4). A signal is a shape of code, not a name: it is found
   whatever the function is called. The words are what the visitor reads as
   evidence, so they say what the code does, never show it. */

import type { t_block } from "./detect_lines.ts";

export type t_signal =
{
	readonly id: string;
	readonly words: string;
	readonly shape: RegExp;
};

/* One shape that is any of several, so that a long one can be written a
   line at a time. */
export function detect_any(parts: readonly RegExp[], flags = ""): RegExp
{
	return new RegExp(parts.map((part) => part.source).join("|"), flags);
}

export const DETECT_SIGNALS: readonly t_signal[] =
[
	{ id: "pop_end", words: "takes the newest item off a list (a stack)",
		shape: /\.pop\(\s*(-1)?\s*\)/ },
	{ id: "pop_front", words: "takes the oldest item off a list (a queue)",
		shape: /\.pop\(\s*0\s*\)|\.popleft\(|\bqueue\.get\(|\.get_nowait\(/ },
	{ id: "pop_random", words: "takes a random item off a list",
		shape: /\.pop\(\s*[\w.]*rand\w*\(|\.pop\(\s*[\w.]*(index|idx|pick)\w*\s*\)/ },
	{ id: "heap", words: "keeps its list sorted, cheapest first (a heap)",
		shape: /heapq\.|heappush\(|heappop\(|PriorityQueue\(/ },
	{ id: "shuffle", words: "puts a list in random order",
		shape: /shuffle\(/ },
	{ id: "choice", words: "picks one of several at random",
		shape: /choice\(|rand(int|range)\(|\.sample\(/ },
	{ id: "groups", words: "keeps track of which cells are already joined"
		+ " (union-find)",
		shape: /\bparent\[|\bfind\(|\bunion\(|\broot\[|\bsets?\[[^\]]+\]\s*=/ },
	{ id: "wall_open", words: "takes a wall down",
		shape: detect_any([/&=|\^=/,
			/walls?\b[^=\n]*[^=!<>]=\s*(False|0)\b/,
			/walls?\.(remove|discard)\(|\bdel\s+\w*walls?/]) },
	{ id: "wall_build", words: "puts a wall up",
		shape: /\|=|walls?\b[^=\n]*[^=!<>]=\s*(True|1)\b|walls?\.(add|append)\(/ },
	{ id: "guess", words: "adds up how far the target is in a straight line",
		shape: /abs\([^)]*\)\s*\+\s*abs\(/ },
	{ id: "turn", words: "turns left or right from the way it is facing",
		shape: /[+-]\s*[13]\s*\)\s*%\s*4|%\s*4\s*\]/ },
	{ id: "visited", words: "remembers the cells it has been to",
		shape: /\b(visited|seen|explored|marked|done)\b/ },
	{ id: "rows", words: "goes through the grid row by row",
		shape: detect_any([/for\s+\w+\s+in\s+range\([^)]*(height|rows|\bh\b)/,
			/for\s+(y|row|r)\s+in\s/]) },
	{ id: "one_way", words: "counts the open sides of a cell to find dead"
		+ " ends",
		shape: /==\s*1\b|==\s*3\b|==\s*(0b)?(0111|1011|1101|1110)\b/ },
	{ id: "hex", words: "writes a number as a hex digit",
		shape: detect_any([/format\([^)]*,\s*"|%[xX]|\bhex\(|:[xX]\}/,
			/"\.join\([^)]*[xX]|0123456789ABCDEF/], "i") },
	{ id: "seed", words: "starts its random numbers from a seed",
		shape: /\.seed\(|\bRandom\(\s*\w/ },
	{ id: "halves", words: "cuts an area in two and works on each half",
		shape: /\b(horizontal|vertical|orientation)\b|\/\/\s*2/ },
	{ id: "frontier", words: "keeps a list of the walls or cells on the rim"
		+ " of what is carved",
		shape: /\b(frontier|wall_?list|walls_to|candidates|border|edges?)\b/ },
	{ id: "run", words: "keeps the cells of the current run",
		shape: /\brun\b|\brun_\w+|\bcurrent_run\b/ },
];

/* The line of `block` where a signal shows first; 0 when it does not. */
export function detect_signal_line(block: t_block, signal: t_signal): number
{
	return block.lines.find((line) => signal.shape.test(line.text))?.line ?? 0;
}

/* Does the function call itself? */
export function detect_calls_itself(block: t_block): number
{
	const call = new RegExp(`\\b${block.name}\\(`);

	if (block.name === "")
		return 0;
	return block.lines.find((line) => call.test(line.text))?.line ?? 0;
}
