/* ui/desk/desk_trace.ts: what a card on the desk is doing right now, as the
   tags of core/trace: the map or a chip while the drawing is at its
   steps, a bot while it searches. */

import {
	TRACE_SETUP, trace_carve, trace_solve,
} from "#core/trace";
import { desk_bot_status, desk_carve_time } from "./desk_clock.ts";
import type { t_desk } from "./desk_state.ts";

/* The tags of this moment for card `card_id`; none when the card is not
   on the desk or has no steps of its own there. */
export function desk_trace(desk: t_desk, card_id: string): string[]
{
	const part = desk.parts.find((one) => one.card_id === card_id);
	const bot = desk.bots.find((one) => one.id === card_id);

	if (desk.carving === null)
		return [];
	if (part !== undefined)
		return trace_carve(desk.carving,
			{ from: part.from, to: part.to, time: desk_carve_time(desk) });
	if (bot !== undefined)
	{
		const status = desk_bot_status(desk, bot);

		if (status.phase === "waiting")
			return [TRACE_SETUP];
		return trace_solve(bot.solving, desk.carving.maze,
		{
			looking: status.looking, walked: status.walked,
			over: status.phase === "arrived" || status.phase === "lost",
		});
	}
	return [];
}
