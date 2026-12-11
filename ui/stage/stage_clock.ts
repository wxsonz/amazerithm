/* ui/stage/stage_clock.ts: one clock for every map. Each map is drawn at
   its own pace of steps; the races wait until every map is drawn and then
   run from the same moment, step for step. Time is counted in whole
   numbers. */

import {
	DESK_PACES, desk_draw_steps, desk_finish_drawing, desk_follow,
	desk_is_drawn, desk_is_moving, desk_keep_pace, desk_length, desk_position,
	desk_race_to, desk_restart_race, desk_seek, desk_step, desk_tick,
	type t_desk,
} from "#ui/desk";
import type { t_stage } from "./stage.ts";

function with_map(stage: t_stage): t_desk[]
{
	return stage.desks.filter((desk) => desk.carving !== null);
}

/* Is every map on the stage drawn? */
export function stage_is_drawn(stage: t_stage): boolean
{
	return with_map(stage).every(desk_is_drawn);
}

/* Every map takes the stage's speed and stillness, and the races are
   brought to the one that is least far on: a race that starts over on one
   map starts over on all. */
export function stage_settle(stage: t_stage): void
{
	const least = Math.min(...with_map(stage).map(
		(desk) => (desk_is_drawn(desk) ? desk.race_msteps : 0)));

	for (const desk of stage.desks)
	{
		desk_keep_pace(desk, stage.pace, stage.paused);
		if (desk.carving !== null)
			desk_race_to(desk, least);
	}
}

export function stage_is_moving(stage: t_stage): boolean
{
	return !stage.paused && (!stage_is_drawn(stage)
		|| stage.desks.some(desk_is_moving));
}

/* Moves every map forward by `elapsed_ms`. */
export function stage_tick(stage: t_stage, elapsed_ms: number): void
{
	const drawing = with_map(stage).filter((desk) => !desk_is_drawn(desk));
	const run = with_map(stage)[0]?.race_msteps ?? 0;

	if (!stage_is_moving(stage))
		return;
	/* 1. the maps first, each on its own */
	for (const desk of drawing)
		desk_tick(desk, elapsed_ms);
	if (drawing.length > 0)
		return;
	/* 2. then one race clock for all */
	for (const desk of with_map(stage))
		desk_race_to(desk, run + Math.max(0, Math.round(elapsed_ms))
			* DESK_PACES[stage.pace].steps_per_s);
}

/* The map whose show is the longest: the slider runs along it, and the
   other maps follow. */
export function stage_lead(stage: t_stage): t_desk | null
{
	return with_map(stage).reduce<t_desk | null>((lead, desk) =>
		(lead === null || desk_length(desk) > desk_length(lead) ? desk : lead),
		null);
}

export function stage_position(stage: t_stage): number
{
	const lead = stage_lead(stage);

	return lead === null ? 0 : desk_position(lead);
}

export function stage_length(stage: t_stage): number
{
	const lead = stage_lead(stage);

	return lead === null ? 0 : desk_length(lead);
}

export function stage_draw_steps(stage: t_stage): number
{
	const lead = stage_lead(stage);

	return lead === null ? 0 : desk_draw_steps(lead);
}

function follow(stage: t_stage, lead: t_desk): void
{
	for (const desk of stage.desks)
	{
		desk_keep_pace(desk, stage.pace, stage.paused);
		if (desk !== lead)
			desk_follow(desk, lead);
	}
}

/* Stops time and moves every map to `position` steps of the longest
   show. */
export function stage_seek(stage: t_stage, position: number): void
{
	const lead = stage_lead(stage);

	stage.paused = true;
	if (lead === null)
		return;
	desk_seek(lead, position);
	follow(stage, lead);
}

/* Stops time and moves one whole step on (`way` 1) or back (-1). */
export function stage_step(stage: t_stage, way: number): void
{
	const lead = stage_lead(stage);

	stage.paused = true;
	if (lead === null)
		return;
	desk_step(lead, way);
	follow(stage, lead);
}

/* Starts every race over, from the same moment. */
export function stage_restart(stage: t_stage): void
{
	stage.paused = false;
	for (const desk of stage.desks)
		desk_restart_race(desk);
	stage_settle(stage);
}

/* Stops time, or lets it run again. Letting it run at the end of the show
   starts the races again, since there is nothing left to play. */
export function stage_pause(stage: t_stage, paused: boolean): void
{
	stage.paused = paused;
	if (!paused && stage_position(stage) >= stage_length(stage)
		&& stage.desks.some((desk) => desk.bots.length > 0))
		stage_restart(stage);
	stage_settle(stage);
}

export function stage_set_pace(stage: t_stage, pace: number): void
{
	if (pace >= 0 && pace < DESK_PACES.length)
		stage.pace = pace;
	stage_settle(stage);
}

/* Skips to the finished maps. */
export function stage_finish_drawing(stage: t_stage): void
{
	for (const desk of stage.desks)
		desk_finish_drawing(desk);
}
