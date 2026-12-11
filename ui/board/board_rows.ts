/* ui/board/board_rows.ts: what the scoreboard says about each bot on the
   desk, in words. Pure: reads the desk, returns rows. */

import { catalog_card } from "#catalog";
import { desk_bot_status, type t_desk, type t_desk_bot } from "#ui/desk";

export type t_board_row =
{
	readonly id: string;
	readonly name: string;
	/* the bot's place on the screen, which gives it its colour */
	readonly slot: number;
	/* the bot's sign, as the catalog draws it */
	readonly symbol: string;
	/* 1 for the first to arrive, 2 for the second...; 0 while not arrived */
	readonly place: number;
	readonly headline: string;
	readonly detail: string;
};

function count(n: number, word: string): string
{
	return `${n} ${word}${n === 1 ? "" : "s"}`;
}

function route_words(bot: t_desk_bot): string
{
	const steps = count(bot.solving.route.length - 1, "step");

	if (bot.extra_steps === 0)
		return `Route of ${steps}, the shortest there is.`;
	return `Route of ${steps}, ${bot.extra_steps} longer than the shortest.`;
}

function row_words(desk: t_desk, bot: t_desk_bot)
	: readonly [headline: string, detail: string]
{
	const status = desk_bot_status(desk, bot);
	const walks = bot.solving.walks;
	const looked = walks ? `Walked ${count(status.looked, "step")}.`
		: `${count(status.looked, "look")}.`;

	if (status.phase === "waiting")
		return ["Waiting for the map", ""];
	if (status.phase === "looking")
		return [walks ? "Walking the maze" : "Looking for the exit", looked];
	if (status.phase === "lost")
		return ["Never reached the exit", looked];
	if (status.phase === "walking")
		return ["Found it, walking there", `${looked} ${route_words(bot)}`];
	return [`Arrived after ${count(status.total_steps, "move")}`,
		`${looked} ${walks ? "Detours cut out: r" : "R"}`
			+ `${route_words(bot).slice(1)}`];
}

/* One row per bot, in the order they were sent in. The place counts the bots
   that have arrived: fewest moves first. */
export function board_rows(desk: t_desk): t_board_row[]
{
	const arrived = desk.bots
		.filter((bot) => desk_bot_status(desk, bot).phase === "arrived")
		.map((bot) => desk_bot_status(desk, bot).total_steps)
		.sort((a, b) => a - b);

	return desk.bots.map((bot) =>
	{
		const card = catalog_card(bot.id);
		const status = desk_bot_status(desk, bot);
		const words = row_words(desk, bot);

		return {
			id: bot.id,
			name: card?.name ?? bot.id,
			slot: bot.slot,
			symbol: card?.symbol ?? "",
			place: status.phase === "arrived"
				? arrived.indexOf(status.total_steps) + 1 : 0,
			headline: words[0],
			detail: words[1],
		};
	});
}
