/* core/detect/detect.ts: names the approach a visitor's Python files take
   for each part of the subject, with the evidence in words. It reads; it
   never runs anything. */

import {
	detect_blocks, type t_block, type t_detect_file,
} from "./detect_lines.ts";
import { DETECT_RULES, type t_detect_part, type t_rule }
	from "./detect_rules.ts";
import {
	DETECT_SIGNALS, detect_calls_itself, detect_signal_line,
} from "./detect_signals.ts";

export type t_evidence =
{
	readonly file: string;
	readonly line: number;
	readonly words: string;
};

/* How sure a finding is: the shape of the code and its name agree; the
   shape alone; the name alone; something asked for is simply there; or
   nothing was found. */
export type t_detect_grade = "both" | "shape" | "name" | "there" | "none";

export type t_finding =
{
	readonly part: t_detect_part | "the42" | "output" | "seed";
	/* the card of the catalog it looks like; "" when there is none */
	readonly card_id: string;
	readonly grade: t_detect_grade;
	readonly evidence: readonly t_evidence[];
};

export type t_detecting =
{
	readonly findings: readonly t_finding[];
	/* why the files could not be read; "" when they were */
	readonly refused: string;
};

const SIZE_MAX = 2000000;
const HOPS = 2;
const WRITES_WORDS = "takes walls down, through a function it calls";

/* What was seen in one function: per signal, the line it shows on. */
type t_seen = Map<string, number>;

/* The signals of every block. "writes" spreads from the functions that
   take a wall down to those that call them, two calls deep. */
function seen_all(blocks: readonly t_block[]): t_seen[]
{
	const seen = blocks.map((block) =>
	{
		const here: t_seen = new Map();

		for (const signal of DETECT_SIGNALS)
			here.set(signal.id, detect_signal_line(block, signal));
		here.set("itself", detect_calls_itself(block));
		here.set("writes", here.get("wall_open") ?? 0);
		return here;
	});

	for (let hop = 0; hop < HOPS; hop++)
	{
		const writers = blocks.filter((block, at) => block.name !== ""
			&& (seen[at].get("writes") ?? 0) > 0).map((block) => block.name);
		const call = new RegExp(`\\b(${writers.join("|")})\\(`);

		blocks.forEach((block, at) =>
		{
			if (writers.length > 0 && (seen[at].get("writes") ?? 0) === 0)
				seen[at].set("writes", block.lines.find(
					(line) => call.test(line.text))?.line ?? 0);
		});
	}
	return seen;
}

function signal_words(id: string, direct: boolean): string
{
	if (id === "itself")
		return "calls itself";
	if (id === "writes")
		return direct ? "takes a wall down" : WRITES_WORDS;
	return DETECT_SIGNALS.find((signal) => signal.id === id)?.words ?? id;
}

/* How one rule fits one block: 0 not at all, 1 by name, 2 by shape, 3 by
   both; and the evidence for it. */
function rule_fit(rule: t_rule, block: t_block, seen: t_seen)
	: readonly [fit: number, evidence: t_evidence[]]
{
	const has = (id: string): boolean => (seen.get(id) ?? 0) > 0;
	const clear = rule.never.every((id) => !has(id));
	const shape = clear ? rule.shapes.find((ids) => ids.every(has)) : undefined;
	const named = rule.named.test(block.names)
		&& (rule.part !== "solve" || !has("writes"));
	const evidence: t_evidence[] = (shape ?? []).map((id) => ({
		file: block.file, line: seen.get(id) ?? 0,
		words: signal_words(id, has("wall_open")),
	}));

	if (named)
		evidence.push({
			file: block.file, line: block.line,
			words: block.name === "" ? "the file is named for it"
				: `the function is named ${block.name}`,
		});
	evidence.sort((one, other) => one.line - other.line);
	return [(shape === undefined ? 0 : 2) + (named ? 1 : 0), evidence];
}

const GRADES: readonly t_detect_grade[] = ["none", "name", "shape", "both"];

/* The best fit among the rules of one part, over every function. */
function part_finding(part: t_detect_part, blocks: readonly t_block[],
	seen: readonly t_seen[]): t_finding
{
	let best: t_finding = { part, card_id: "", grade: "none", evidence: [] };
	let best_fit = 0;

	for (const rule of DETECT_RULES.filter((one) => one.part === part))
	{
		blocks.forEach((block, at) =>
		{
			const [fit, evidence] = rule_fit(rule, block, seen[at]);

			if (fit > best_fit)
			{
				best_fit = fit;
				best = { part, card_id: rule.card_id, grade: GRADES[fit],
					evidence };
			}
		});
	}
	return best;
}

/* Something the subject asks for that is either there or not: found by a
   signal anywhere, or by a name. */
function there_finding(part: "the42" | "output" | "seed",
	blocks: readonly t_block[], seen: readonly t_seen[]): t_finding
{
	const by_name = /42|forty|pattern|logo/;
	const evidence: t_evidence[] = [];

	blocks.forEach((block, at) =>
	{
		const line = seen[at].get(part === "output" ? "hex" : "seed") ?? 0;

		if (part === "the42" && block.name !== "" && by_name.test(block.name))
			evidence.push({ file: block.file, line: block.line,
				words: `the function is named ${block.name}` });
		else if (part !== "the42" && line > 0)
			evidence.push({ file: block.file, line,
				words: signal_words(part === "output" ? "hex" : "seed", true) });
	});
	return {
		part, card_id: part === "the42" && evidence.length > 0 ? "chip.42" : "",
		grade: evidence.length > 0 ? "there" : "none",
		evidence: evidence.slice(0, 3),
	};
}

export function detect_files(files: readonly t_detect_file[]): t_detecting
{
	const size = files.reduce((sum, file) => sum + file.text.length, 0);
	let blocks: t_block[];
	let seen: t_seen[];

	if (size === 0)
		return { findings: [], refused: "Nothing to read. Pick the .py files"
			+ " of your project, or paste one." };
	if (size > SIZE_MAX)
		return { findings: [], refused: "That is more than two million"
			+ " characters. Pick only the files that draw and solve the"
			+ " maze." };
	try
	{
		blocks = files.flatMap(detect_blocks);
		seen = seen_all(blocks);
	}
	catch
	{
		return { findings: [], refused: "These files could not be read as"
			+ " Python." };
	}
	if (blocks.every((block) => block.name === ""))
		return { findings: [], refused: "No Python function was found in"
			+ " these files." };
	return {
		refused: "",
		findings: [
			part_finding("draw", blocks, seen),
			part_finding("solve", blocks, seen),
			part_finding("loops", blocks, seen),
			there_finding("the42", blocks, seen),
			there_finding("output", blocks, seen),
			there_finding("seed", blocks, seen),
		],
	};
}
