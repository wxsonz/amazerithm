/* tests/lib/lib_rng.test.ts: the behaviours of lib/CONTRACT.md. */

import { test } from "node:test";
import assert from "node:assert/strict";
import { lib_rng_create, lib_rng_shuffle } from "#lib";

function draw(seed: number, count: number): number[]
{
	const rng = lib_rng_create(seed);

	return Array.from({ length: count }, () => rng.below(1000));
}

test("B1 same seed, same numbers; another seed, other numbers", () =>
{
	assert.deepEqual(draw(42, 50), draw(42, 50));
	assert.notDeepEqual(draw(42, 50), draw(43, 50));
});

test("B2 below(n) gives whole numbers from 0 to n - 1, all of them", () =>
{
	const rng = lib_rng_create(5);
	const seen = new Set<number>();

	for (let i = 0; i < 2000; i++)
	{
		const value = rng.below(7);

		assert.ok(Number.isInteger(value) && value >= 0 && value < 7);
		seen.add(value);
	}
	assert.equal(seen.size, 7);
});

test("B3 a shuffled list keeps its items", () =>
{
	const list = lib_rng_shuffle(lib_rng_create(9), [1, 2, 3, 4, 5, 6, 7, 8]);

	assert.deepEqual([...list].sort(), [1, 2, 3, 4, 5, 6, 7, 8]);
	assert.notDeepEqual(list, [1, 2, 3, 4, 5, 6, 7, 8]);
});
