/* ui/tutorial/tutorial_hint.ts: the one line that tells a visitor what to do
   next. Pure: what is on the desk in, words out. */

export type t_tutorial_facts =
{
	readonly has_map: boolean;
	readonly is_drawn: boolean;
	readonly bots: number;
	/* what the desk last refused, "" when nothing */
	readonly refused: string;
	/* the end of the maze picked up to be moved: "entry", "exit" or "" */
	readonly holding: string;
};

export type t_tutorial_hint =
{
	readonly text: string;
	/* the tray to pick from next: "map", "bot" or "" */
	readonly wanted_tray: string;
	/* true when the text reports a refusal */
	readonly is_refusal: boolean;
};

/* With the hints off, only an empty desk, a refusal and an end picked up
   still speak: those are not a tutorial, the page would be mute without
   them. */
export function tutorial_hint(facts: t_tutorial_facts, hints_on: boolean)
	: t_tutorial_hint
{
	if (facts.refused !== "")
		return { text: facts.refused, wanted_tray: facts.has_map ? "" : "map",
			is_refusal: true };
	if (facts.holding !== "")
		return {
			text: `Click the cell the ${facts.holding} should move to.`,
			wanted_tray: "", is_refusal: false,
		};
	if (!facts.has_map)
		return {
			text: "Load a map. Click a tape, or drag it onto the screen.",
			wanted_tray: "map", is_refusal: false,
		};
	if (!hints_on)
		return { text: "", wanted_tray: "", is_refusal: false };
	if (facts.bots === 0)
		return {
			text: facts.is_drawn
				? "Now load a bot to solve it."
				: "The map is being drawn. Load a bot to solve it.",
			wanted_tray: "bot", is_refusal: false,
		};
	if (facts.bots === 1)
		return {
			text: "Load a second bot and watch them race.",
			wanted_tray: "bot", is_refusal: false,
		};
	return { text: "", wanted_tray: "", is_refusal: false };
}
