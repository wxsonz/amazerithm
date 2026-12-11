/* ui/desk/desk_clock.ts: moves the desk forward in time and reads where the
   drawing and each bot have got to. Time is counted in whole numbers. */

import {
	DESK_PACES, DESK_PPM_FULL, type t_desk, type t_desk_bot,
} from "./desk_state.ts";

export type t_bot_phase =
	"waiting" | "looking" | "walking" | "arrived" | "lost";

export type t_bot_status =
{
	readonly phase: t_bot_phase;
	/* cells looked at so far (for a walking bot: steps taken) */
	readonly looked: number;
	/* how far down its list of looks the bot is, as a fraction */
	readonly looking: number;
	/* steps walked along the route so far, as a fraction */
	readonly walked: number;
	/* steps of the whole race for this bot: looking, then walking */
	readonly total_steps: number;
};

/* The steps of the drawing done so far, as a fraction. */
export function desk_carve_time(desk: t_desk): number
{
	if (desk.carving === null)
		return 0;
	return (desk.carving.steps.length * desk.carve_ppm) / DESK_PPM_FULL;
}

export function desk_is_drawn(desk: t_desk): boolean
{
	return desk.carving !== null && desk.carve_ppm >= DESK_PPM_FULL;
}

/* The steps of the race run so far, as a fraction. */
export function desk_race_time(desk: t_desk): number
{
	return desk.race_msteps / 1000;
}

/* The steps of the whole race for one bot. A bot that searches from where
   it stands looks first and then walks its route. A bot that walks to search
   is on the exit when its walk ends. */
export function desk_bot_steps(bot: t_desk_bot): number
{
	if (bot.solving.walks)
		return Math.max(0, bot.solving.looks.length - 1);
	return bot.solving.looks.length
		+ Math.max(0, bot.solving.route.length - 1);
}

export function desk_bot_status(desk: t_desk, bot: t_desk_bot): t_bot_status
{
	const time = desk_race_time(desk);
	const walks = bot.solving.walks;
	const total_steps = desk_bot_steps(bot);
	/* the looks take this long; a walker's first look is where it stands */
	const looks = walks ? total_steps : bot.solving.looks.length;
	const route_steps = Math.max(0, bot.solving.route.length - 1);
	let phase: t_bot_phase = "walking";

	if (!desk_is_drawn(desk))
		phase = "waiting";
	else if (time < looks)
		phase = "looking";
	else if (bot.solving.route.length === 0)
		phase = "lost";
	else if (time >= total_steps)
		phase = "arrived";
	return {
		phase,
		looked: Math.min(looks, Math.floor(time) + (walks ? 0 : 1)),
		looking: Math.min(time, looks),
		walked: walks ? (time >= looks ? route_steps : 0)
			: Math.min(Math.max(0, time - looks), route_steps),
		total_steps,
	};
}

/* Is anything on the desk still moving? When not, no frame needs drawing.
   Nothing moves while time stands still. */
export function desk_is_moving(desk: t_desk): boolean
{
	if (desk.carving === null || desk.paused)
		return false;
	if (!desk_is_drawn(desk))
		return true;
	return desk.bots.some(
		(bot) => desk_race_time(desk) < desk_bot_steps(bot) + 1);
}

/* Moves the desk forward by `elapsed_ms`. The map is drawn first; the race
   starts when the drawing is done. */
export function desk_tick(desk: t_desk, elapsed_ms: number): void
{
	const pace = DESK_PACES[desk.pace];
	const whole_ms = Math.max(0, Math.round(elapsed_ms));

	if (desk.carving === null || desk.paused)
		return;
	if (!desk_is_drawn(desk))
	{
		desk.carve_ppm = Math.min(DESK_PPM_FULL, desk.carve_ppm
			+ Math.round((whole_ms * DESK_PPM_FULL) / pace.draw_ms));
		return;
	}
	if (desk_is_moving(desk))
		desk.race_msteps += whole_ms * pace.steps_per_s;
}
