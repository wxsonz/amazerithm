/* ui/transport/transport_words.ts: where the show is, in words. Pure: the
   numbers of the desk in, a label and a count out. */

export type t_transport_facts =
{
	/* false when no map is on the screen */
	readonly has_map: boolean;
	readonly paused: boolean;
	/* steps from the start of the show, as a fraction */
	readonly position: number;
	/* steps of the whole show: the drawing, then the race */
	readonly length: number;
	/* steps of the drawing alone */
	readonly draw_steps: number;
	readonly bots: number;
};

export type t_transport_words =
{
	/* which part of the show this is; "" when there is no show */
	readonly part: string;
	/* how far into that part, such as "step 12 of 599"; "" when none */
	readonly count: string;
};

export function transport_words(facts: t_transport_facts): t_transport_words
{
	const race_steps = facts.length - facts.draw_steps;
	const drawn = Math.min(facts.draw_steps, Math.floor(facts.position));
	const raced = Math.floor(facts.position - facts.draw_steps);

	if (!facts.has_map)
		return { part: "", count: "" };
	if (facts.position < facts.draw_steps)
		return {
			part: "Drawing the map",
			count: `step ${drawn} of ${facts.draw_steps}`,
		};
	if (facts.bots === 0)
		return { part: "Map drawn", count: `${facts.draw_steps} steps` };
	if (facts.position >= facts.length)
		return { part: "Race over", count: `${race_steps} moves` };
	return { part: "Race", count: `move ${raced} of ${race_steps}` };
}

/* Can the show go on from here, by play or by a step forward? */
export function transport_can_play(facts: t_transport_facts): boolean
{
	return facts.has_map && (facts.position < facts.length || facts.bots > 0);
}
