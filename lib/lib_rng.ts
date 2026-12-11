/* lib/lib_rng.ts: a small seeded random generator (mulberry32). The same seed
   always gives the same numbers, so a maze can be drawn again exactly. */

export type t_rng =
{
	/* a whole number from 0 to below `below` */
	readonly below: (below: number) => number;
};

export function lib_rng_create(seed: number): t_rng
{
	let state = seed | 0;

	function below(limit: number): number
	{
		let mixed: number;

		state = (state + 0x6d2b79f5) | 0;
		mixed = Math.imul(state ^ (state >>> 15), 1 | state);
		mixed = (mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)) ^ mixed;
		return Math.floor(
			(((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296) * limit);
	}
	return { below };
}

/* Shuffles `list` in place and returns it. */
export function lib_rng_shuffle<T>(rng: t_rng, list: T[]): T[]
{
	for (let last = list.length - 1; last > 0; last--)
	{
		const other = rng.below(last + 1);
		const held = list[last];

		list[last] = list[other];
		list[other] = held;
	}
	return list;
}
