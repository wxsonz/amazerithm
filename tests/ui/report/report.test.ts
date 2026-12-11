/* tests/ui/report/report.test.ts: the behaviours of ui/report/CONTRACT.md. */

import { test } from "node:test";
import assert from "node:assert/strict";
import type { t_finding } from "#core/detect";
import { report_headline, report_html } from "#ui/report";

const PRIM: t_finding =
{
	part: "draw", card_id: "map.prim", grade: "shape",
	evidence: [{ file: "<b>.py", line: 12, words: "takes a wall down" }],
};
const NO_SEED: t_finding =
	{ part: "seed", card_id: "", grade: "none", evidence: [] };

test("B1 a finding that names a card says so and offers to load it", () =>
{
	const html = report_html([PRIM]);

	assert.equal(report_headline(PRIM), "Looks like Prim");
	assert.match(html, /<h3>Drawing the maze<\/h3>/);
	assert.match(html, /Going by the shape of the code\./);
	assert.match(html, /<button type="button" data-load="map.prim">Load Prim</);
});

test("B2 a part not found says so, and what the subject asks", () =>
{
	const html = report_html([NO_SEED]);

	assert.equal(report_headline(NO_SEED), "Not found");
	assert.match(html, /drawn again from a seed/);
	assert.doesNotMatch(html, /data-load/);
});

test("B3 evidence names its file and line; a file name is text", () =>
{
	const html = report_html([PRIM]);

	assert.match(html, /<b>&#60;b&#62;\.py line 12<\/b> takes a wall down/);
});

test("B4 the report says it is a guess", () =>
{
	assert.match(report_html([]), /This is a guess/);
});
