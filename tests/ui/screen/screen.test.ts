/* tests/ui/screen/screen.test.ts: the behaviours of
   ui/screen/CONTRACT.md that need no browser. */

import { test } from "node:test";
import assert from "node:assert/strict";
import { screen_part_html } from "#ui/screen";

test("B1 a map's part has its number, its name, a key that takes it away,"
	+ " a verdict that waits for the drawing, and its race", () =>
{
	const mark = { name: "Prim", picked: true, drawn: false,
		verdict: "<div>v</div>", race: "<ol>r</ol>" };
	const [head, verdict, race] = screen_part_html(2, mark);

	assert.match(head, /^<b>3<\/b><span>Prim<\/span><button[^>]*data-shut="2"/);
	assert.match(head, /aria-label="Take away map 3"/);
	assert.match(verdict, /^<dl id="stamp-2" class="verdicts"[^>]* hidden>/);
	assert.match(verdict, /<div>v<\/div><\/dl>$/);
	assert.doesNotMatch(screen_part_html(2, { ...mark, drawn: true })[1],
		/hidden/);
	assert.equal(race, "<ol>r</ol>");
});
