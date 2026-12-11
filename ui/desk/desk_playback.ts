/* ui/desk/desk_playback.ts: the whole show as one line of steps (the map
   being drawn, then the race) and the requests that stop it, step it and
   move it to any point. Time is counted in whole numbers. */

import { desk_bot_steps, desk_carve_time, desk_is_drawn, desk_race_time }
	from "./desk_clock.ts";
import { DESK_PPM_FULL, type t_desk } from "./desk_state.ts";

/* The steps it takes to draw the map on the desk; 0 with no map. */
export function desk_draw_steps(desk: t_desk): number
{
	return desk.carving === null ? 0 : desk.carving.steps.length;
}

/* The steps of the race: those of the bot that needs the most. */
function race_steps(desk: t_desk): number
{
	return desk.bots.reduce(
		(most, bot) => Math.max(most, desk_bot_steps(bot)), 0);
}

/* The steps of the whole show: the drawing, then the race. */
export function desk_length(desk: t_desk): number
{
	return desk_draw_steps(desk) + race_steps(desk);
}

/* Where the show is now, in steps from its start, as a fraction. */
export function desk_position(desk: t_desk): number
{
	if (!desk_is_drawn(desk))
		return desk_carve_time(desk);
	return desk_draw_steps(desk)
		+ Math.min(desk_race_time(desk), race_steps(desk));
}

/* Moves the show to `position` steps from its start. A position outside
   the show is brought to its nearest end. */
export function desk_seek(desk: t_desk, position: number): void
{
	const draw = desk_draw_steps(desk);
	const to = Math.min(desk_length(desk), Math.max(0, position));

	if (desk.carving === null)
		return;
	if (to < draw)
	{
		/* rounded up, so the drawing is never short of the step asked for */
		desk.carve_ppm = Math.ceil((to * DESK_PPM_FULL) / draw);
		desk.race_msteps = 0;
		return;
	}
	desk.carve_ppm = DESK_PPM_FULL;
	desk.race_msteps = Math.round((to - draw) * 1000);
}

/* Stops time and moves one whole step on (`way` 1) or back (`way` -1). */
export function desk_step(desk: t_desk, way: number): void
{
	/* parts per million do not land on a whole step exactly: a position
	   within a hundredth of one is taken to be on it */
	const position = Math.round(desk_position(desk) * 100) / 100;

	desk.paused = true;
	desk_seek(desk, way > 0
		? Math.floor(position) + 1 : Math.ceil(position) - 1);
}

/* Stops time, or lets it run again. Letting it run at the end of the show
   starts the race again, since there is nothing left to play. */
export function desk_pause(desk: t_desk, paused: boolean): void
{
	desk.paused = paused;
	if (!paused && desk_position(desk) >= desk_length(desk)
		&& desk.bots.length > 0)
		desk.race_msteps = 0;
}

/* Keeps time with a clock outside the desk: its speed, and whether it
   stands still. Nothing on the desk is moved. */
export function desk_keep_pace(desk: t_desk, pace: number, paused: boolean)
	: void
{
	desk.pace = pace;
	desk.paused = paused;
}

/* Puts the race at `msteps` thousandths of a step. */
export function desk_race_to(desk: t_desk, msteps: number): void
{
	desk.race_msteps = Math.max(0, Math.round(msteps));
}

/* Brings the desk to where `lead` is: as much of its map drawn, as far
   into the race. A desk with no map stays as it is. */
export function desk_follow(desk: t_desk, lead: t_desk): void
{
	if (desk.carving === null)
		return;
	desk.carve_ppm = lead.carve_ppm;
	desk.race_msteps = lead.race_msteps;
}
