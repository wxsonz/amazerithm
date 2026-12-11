/* tests/ui/hexview/hexview.test.ts: the behaviours of
   ui/hexview/CONTRACT.md. */

import { test } from "node:test";
import assert from "node:assert/strict";
import { hexview_decode, hexview_html } from "#ui/hexview";

const LINES = ["9515", "C3A9", "", "0,0", "3,1", "ESEE"];

test("B1 every cell is an element with its digit and its place", () =>
{
	const html = hexview_html(LINES, 2);

	assert.equal(html.match(/data-digit=/g)?.length, 8);
	assert.match(html, /<i data-digit="9" data-at="0,0">9<\/i>/);
	assert.match(html, /<i data-digit="A" data-at="2,1">A<\/i>/);
	assert.equal(html.match(/class="row"/g)?.length, 2);
});

test("B2 the lines after the rows are named", () =>
{
	const html = hexview_html(LINES, 2);

	assert.match(html, /<span>Entry<\/span><code>0,0<\/code>/);
	assert.match(html, /<span>Exit<\/span><code>3,1<\/code>/);
	assert.match(html, /<span>Path<\/span><code>ESEE<\/code>/);
});

test("B3 a digit is read out with its place", () =>
{
	assert.equal(hexview_decode("A", "2,1"),
		"Cell 2,1: A = 1010: east, west closed");
	assert.match(hexview_decode("", ""), /^Point at a digit/);
});
