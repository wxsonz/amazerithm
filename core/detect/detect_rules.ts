/* core/detect/detect_rules.ts: what tells one method from another, one row
   per method (FLOW-4). A rule holds when every signal of one of its `shapes`
   is in the function and none of `never` is. The name is a second, weaker
   witness: what the author called the function, its class or its file. */

import { detect_any } from "./detect_signals.ts";

export type t_detect_part = "draw" | "solve" | "loops";

export type t_rule =
{
	/* the card of the catalog this method is */
	readonly card_id: string;
	readonly part: t_detect_part;
	/* ways the method can look: each a list of signals all needed */
	readonly shapes: readonly (readonly string[])[];
	readonly never: readonly string[];
	readonly named: RegExp;
};

/* "writes" is a signal the detector adds: the function takes walls down,
   itself or through a function it calls. "itself": it calls itself. */
export const DETECT_RULES: readonly t_rule[] =
[
	{ card_id: "map.kruskal", part: "draw",
		shapes: [["writes", "groups", "shuffle"], ["writes", "groups"]],
		never: [], named: /kruskal/ },
	{ card_id: "map.prim", part: "draw",
		shapes: [["writes", "pop_random"], ["writes", "choice", "frontier"]],
		never: ["groups"], named: /prim/ },
	{ card_id: "map.division", part: "draw",
		shapes: [["itself", "wall_build", "halves"]],
		never: ["visited"], named: /divi[sd]/ },
	{ card_id: "map.backtracker", part: "draw",
		shapes: [["writes", "pop_end", "visited"],
			["writes", "itself", "visited"]],
		never: ["groups", "pop_random", "heap"],
		named: /backtrack|\bdfs|depth_first|recursive_back/ },
	{ card_id: "map.hunt", part: "draw",
		shapes: [["writes", "rows", "visited", "choice"]],
		never: ["pop_end", "itself", "groups", "run"],
		named: /hunt/ },
	{ card_id: "map.sidewinder", part: "draw",
		shapes: [["writes", "rows", "run", "choice"]],
		never: ["visited"], named: /sidewinder/ },
	{ card_id: "map.eller", part: "draw",
		shapes: [["writes", "rows", "groups"]],
		never: ["shuffle"], named: /eller/ },
	{ card_id: "map.binary", part: "draw",
		shapes: [["writes", "rows", "choice"]],
		never: ["visited", "run", "groups", "pop_end", "itself"],
		named: /binary/ },
	{ card_id: "map.aldous", part: "draw",
		shapes: [["writes", "visited", "choice"]],
		never: ["pop_end", "pop_random", "itself", "rows", "groups",
			"frontier"],
		named: /aldous|broder/ },
	{ card_id: "map.wilson", part: "draw", shapes: [], never: [],
		named: /wilson|loop_erased/ },
	{ card_id: "map.growing", part: "draw", shapes: [], never: [],
		named: /growing/ },
	{ card_id: "bot.astar", part: "solve", shapes: [["heap", "guess"]],
		never: ["writes"], named: /a_?star/ },
	{ card_id: "bot.dijkstra", part: "solve", shapes: [["heap"]],
		never: ["writes", "guess"], named: /dijkstra/ },
	{ card_id: "bot.greedy", part: "solve", shapes: [], never: ["writes"],
		named: /greedy|best_first/ },
	{ card_id: "bot.both", part: "solve", shapes: [], never: ["writes"],
		named: /bidirection|two_way|both_ends/ },
	{ card_id: "bot.breadth", part: "solve", shapes: [["pop_front"]],
		never: ["writes", "heap"], named: /\bbfs|breadth/ },
	{ card_id: "bot.hand_left", part: "solve", shapes: [["turn"]],
		never: ["writes", "visited", "pop_front", "heap"],
		named: /wall_follow|left_hand|right_hand|hand_rule|follow_wall/ },
	{ card_id: "bot.fill", part: "solve", shapes: [],
		never: ["writes"], named: /dead_?end_?fill|fill_dead/ },
	{ card_id: "bot.flood", part: "solve", shapes: [], never: ["writes"],
		named: /flood|distance_map|dist_map|wave|lee\b/ },
	{ card_id: "bot.tremaux", part: "solve", shapes: [], never: ["writes"],
		named: /tremaux/ },
	{ card_id: "bot.depth", part: "solve",
		shapes: [["pop_end", "visited"], ["itself", "visited"]],
		never: ["writes", "pop_front", "heap"],
		named: /\bdfs|depth_first|backtrack/ },
	{ card_id: "chip.braid", part: "loops",
		shapes: [["writes", "one_way"]],
		never: ["groups", "pop_end", "itself"],
		named: /braid|dead_?end/ },
	{ card_id: "chip.holes", part: "loops",
		shapes: [["writes", "choice"]],
		never: ["visited", "groups", "pop_end", "itself", "rows", "one_way",
			"frontier"],
		named: detect_any([/imperfect|not_perfect|non_perfect|loops?\b|cycle/,
			/extra_|remove_random|random_wall|pac/]) },
];
