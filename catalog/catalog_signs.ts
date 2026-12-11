/* catalog/catalog_signs.ts: the signs of the bots and the chips, each one a
   stroke on a grid of 24 x 24. A sign hints at how the method goes about
   it, so a bot can be told from the others without its colour. */

/* A circle as two arcs. */
function ring(x: number, y: number, r: number): string
{
	return `M${x - r} ${y}a${r} ${r} 0 1 0 ${r * 2} 0`
		+ `a${r} ${r} 0 1 0 ${-r * 2} 0`;
}

export const CATALOG_SIGNS =
{
	/* rings: it spreads evenly */
	breadth: ring(12, 12, 2.5) + ring(12, 12, 6.5) + ring(12, 12, 10.5),
	/* two sets of rings that touch */
	both: ring(7, 12, 1.5) + ring(7, 12, 5) + ring(17, 12, 1.5)
		+ ring(17, 12, 5),
	/* stairs: it walks downhill */
	flood: "M2 4h5v5h5v5h5v5h5",
	/* a balance: it weighs every cell */
	dijkstra: "M12 3v18M7 21h10M4 7h16M4 7l-2 7h4zM20 7l-2 7h4z",
	/* a star */
	astar: "M12 2l2.9 6.6 7.1.7-5.4 4.8 1.6 7-6.2-3.7-6.2 3.7 1.6-7"
		+ "L2 9.3l7.1-.7z",
	/* an arrow straight at the target */
	greedy: "M3 21L20 4M10 4h10v10",
	/* a square spiral: it follows one way in as far as it goes */
	depth: "M2 4h20v17H6V8h12v9h-8v-5h4",
	/* marks left on the way */
	tremaux: "M3 3l5 5M8 3l-5 5M16 16l5 5M21 16l-5 5M10 10l4 4",
	/* an arrow that turns left, and one that turns right */
	hand_left: "M17 21V9H5M9 5L5 9l4 4",
	hand_right: "M7 21V9h12M15 5l4 4-4 4",
	/* a blind alley being filled */
	fill: "M5 3v18h14V3M5 16h14M5 11h14",
	/* a die */
	mouse: "M4 4h16v16H4z" + ring(8.5, 8.5, 0.6) + ring(15.5, 15.5, 0.6)
		+ ring(12, 12, 0.6),
	/* two loops joined */
	braid: ring(8, 12, 5) + ring(16, 12, 5),
	/* walls with gaps */
	holes: "M2 7h5M11 7h3M18 7h4M2 17h2M8 17h6M18 17h4M2 12h9M15 12h7",
} as const;
