/* tests/ui/stamp/stamp.test.ts: the behaviours of ui/stamp/CONTRACT.md. */

import { test } from "node:test";
import assert from "node:assert/strict";
import type { t_maze } from "#shared";
import { carve_draw } from "#core/carve";
import { stamp_html, stamp_rows } from "#ui/stamp";

function drawn(): t_maze
{
	return carve_draw("map.prim", {
		width: 20, height: 15, seed: 2, engraved: true, entry: 0, exit: 299,
	})!.maze;
}

test("B1 a perfect maze fits the first mode and fails the second", () =>
{
	const rows = stamp_rows(drawn(), null);

	assert.deepEqual(rows.map((row) => [row.label, row.fits]),
		[["PERFECT=True", true], ["PERFECT=False", false]]);
	assert.match(rows[1].why, /no loop/);
});

test("B2 a maze from a file gets a row for its path line", () =>
{
	const rows = stamp_rows(drawn(), "EESW");

	assert.equal(rows.length, 3);
	assert.equal(rows[2].label, "Path");
	assert.equal(rows[2].fits, false);
});

test("B3 a row shows its label, the verdict and the reason", () =>
{
	const html = stamp_html(stamp_rows(drawn(), null));

	assert.match(html, /data-fits="true"><dt>PERFECT=True<\/dt>/);
	assert.match(html, /<b>Fits<\/b> one path between any two cells/);
	assert.match(html, /data-fits="false"><dt>PERFECT=False<\/dt>/);
	assert.match(html, /<b>Fails<\/b> no loop/);
});
