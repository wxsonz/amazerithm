/* tests/core/detect/detect.test.ts: the behaviours of
   core/detect/CONTRACT.md. The Python here is fragments that carry one
   shape each: none of them is a working solution. */

import { test } from "node:test";
import assert from "node:assert/strict";
import { detect_files, type t_finding } from "#core/detect";

/* A fragment as a function `name` whose body is `lines`. */
function def(name: string, lines: string[]): string
{
	return [`def ${name}(self, a, b):`, ...lines.map((line) => `    ${line}`),
		""].join("\n");
}

const OPEN = "self.walls[a] &= ~b";
const STACK = def("carve", ["stack = [a]", "visited = set()",
	"while stack:", "    cell = stack.pop()", `    ${OPEN}`]);
const RIM = def("grow", ["frontier = [a]", "while frontier:",
	"    wall = frontier.pop(random.randrange(len(frontier)))",
	`    ${OPEN}`]);
const JOIN = def("join", ["random.shuffle(edges)", "for a, b in edges:",
	"    if find(a) != find(b):", "        parent[find(a)] = find(b)",
	`        ${OPEN}`]);
const CUT = def("cut", ["if w < 2: return", "horizontal = w < h",
	"self.walls[a] |= 4", "cut(self, a, b)"]);
const QUEUE = def("search", ["queue = deque([a])", "while queue:",
	"    cell = queue.popleft()", "    seen.add(cell)"]);
const HEAP = def("cheapest", ["heapq.heappush(todo, (0, a))",
	"while todo:", "    cost, cell = heapq.heappop(todo)"]);
const STAR = def("guided", ["heapq.heappush(todo, (0, a))",
	"h = abs(x - gx) + abs(y - gy)", "heapq.heappop(todo)"]);
const DEEP = def("dive", ["stack = [a]", "visited = {a}", "while stack:",
	"    cell = stack.pop()"]);
const HAND = def("walk", ["while cell != b:",
	"    for turn in (facing + 3) % 4, facing, (facing + 1) % 4:",
	"        pass"]);

function find(text: string, part: string): t_finding
{
	const detecting = detect_files([{ name: "maze.py", text }]);

	assert.equal(detecting.refused, "");
	return detecting.findings.find((one) => one.part === part)!;
}

test("B1 drawing is named by the shape of the function", () =>
{
	assert.equal(find(STACK, "draw").card_id, "map.backtracker");
	assert.equal(find(RIM, "draw").card_id, "map.prim");
	assert.equal(find(JOIN, "draw").card_id, "map.kruskal");
	assert.equal(find(CUT, "draw").card_id, "map.division");
});

test("B2 solving is named by the shape of the function", () =>
{
	assert.equal(find(QUEUE, "solve").card_id, "bot.breadth");
	assert.equal(find(HEAP, "solve").card_id, "bot.dijkstra");
	assert.equal(find(STAR, "solve").card_id, "bot.astar");
	assert.equal(find(DEEP, "solve").card_id, "bot.depth");
	assert.equal(find(HAND, "solve").card_id, "bot.hand_left");
});

test("B3 renamed functions give the same findings, by shape", () =>
{
	const renamed = (STACK + QUEUE).replace("def carve", "def f1")
		.replace("def search", "def f2");

	assert.deepEqual([find(renamed, "draw"), find(renamed, "solve")].map(
		(one) => [one.card_id, one.grade]),
		[["map.backtracker", "shape"], ["bot.breadth", "shape"]]);
});

test("B4 a name alone is a weaker witness; shape and name together the"
	+ " strongest", () =>
{
	const named = def("wilson_walk", ["path = {}", OPEN]);
	const both = STACK.replace("def carve", "def backtracker");

	assert.deepEqual([find(named, "draw").card_id, find(named, "draw").grade],
		["map.wilson", "name"]);
	assert.equal(find(both, "draw").grade, "both");
	assert.match(find(both, "draw").evidence.map((one) => one.words).join(),
		/the function is named backtracker/);
});

test("B5 a drawing function that calls another to open the wall is not"
	+ " taken for a solver", () =>
{
	const text = def("knock", [OPEN]) + def("carve", ["stack = [a]",
		"visited = set()", "while stack:", "    cell = stack.pop()",
		"    self.knock(cell, b)"]);

	assert.equal(find(text, "draw").card_id, "map.backtracker");
	assert.match(find(text, "draw").evidence.map((one) => one.words).join(),
		/through a function it calls/);
	assert.equal(find(text, "solve").grade, "none");
});

test("B6 a comment or a string is not code", () =>
{
	const text = def("idle", ["# queue.popleft() and heapq.heappop(x)",
		"note = \"stack.pop() visited\"",
		"\"\"\"", "parent[find(a)] = b", "\"\"\"", "return a"]);
	const detecting = detect_files([{ name: "x.py", text }]);

	assert.ok(detecting.findings.every((one) => one.grade === "none"));
});

test("B7 hex output, a seed and a function for the 42 are found", () =>
{
	const text = def("write", ["out.write(format(cell, \"X\"))"])
		+ def("setup", ["random.seed(seed)"])
		+ def("place_42_pattern", ["return a"]);

	assert.deepEqual(["the42", "output", "seed"].map(
		(part) => [find(text, part).grade, find(text, part).evidence.length]),
		[["there", 1], ["there", 1], ["there", 1]]);
	assert.equal(find(text, "the42").card_id, "chip.42");
	assert.equal(find(DEEP, "seed").grade, "none");
});

test("B8 walls taken down at dead ends are named the braid", () =>
{
	const text = def("open_up", ["for cell in cells:",
		"    if len(ways(cell)) == 1:", `        ${OPEN}`]);

	assert.equal(find(text, "loops").card_id, "chip.braid");
});

test("B9 empty, function-less and garbage input never throws", () =>
{
	assert.match(detect_files([]).refused, /Nothing to read/);
	assert.match(detect_files([{ name: "a.py", text: "x = 1\n" }]).refused,
		/No Python function/);
	const garbage = detect_files([{ name: "a.py",
		text: "def (((\n\"\"\" never closed\n\u0000\u0001 def x(:\n" }]);

	assert.ok(garbage.refused !== "" || garbage.findings.every(
		(one) => one.grade === "none"));
});

test("B10 every finding with a grade has evidence in words, with a place",
	() =>
{
	const detecting = detect_files([{ name: "maze.py",
		text: STACK + QUEUE + def("write", ["hex(a)"]) }]);

	for (const one of detecting.findings.filter((f) => f.grade !== "none"))
	{
		assert.ok(one.evidence.length > 0, one.part);
		for (const evidence of one.evidence)
		{
			assert.equal(evidence.file, "maze.py");
			assert.ok(evidence.line > 0);
			assert.doesNotMatch(evidence.words, /[=[\]{}]|\w\(/);
		}
	}
});
