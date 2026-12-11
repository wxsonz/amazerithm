/* ui/main.ts: the wiring file. It builds the parts, sends what the visitor
   does to the stage as requests, and lets the page catch up with it. */

import { catalog_card, catalog_cards, catalog_neighbour } from "#catalog";
import { detect_files } from "#core/detect";
import { maze_engraving_cells } from "#core/maze";
import { output_lines, output_read } from "#core/output";
import { trace_lit } from "#core/trace";
import { solve_shortest_route } from "#core/solve";
import { board_html, board_listen, board_rows } from "#ui/board";
import {
	DESK_CHIP_42, DESK_FILE_MAP, DESK_PACES, desk_bot_status, desk_carve_time,
	desk_is_drawn, desk_race_time, desk_trace, type t_desk,
} from "#ui/desk";
import {
	drawer_fly, drawer_mark, drawer_mount, drawer_open, drawer_reveal,
	type t_box, type t_drawer_drop,
} from "#ui/drawer";
import { hexview_listen, hexview_show } from "#ui/hexview";
import { reader_light, reader_listen, reader_show } from "#ui/reader";
import { report_html, report_listen } from "#ui/report";
import type { t_scene_palette } from "#ui/scene";
import {
	SCREEN_FLOOR, SCREEN_OUTSIDE, screen_at, screen_create, screen_draw,
	screen_flash, screen_ghost, screen_is_from_top, screen_mark,
	screen_fold, screen_offer, screen_show, screen_slot, screen_view,
	type t_screen,
} from "#ui/screen";
import {
	settings_choose, settings_is_first_visit, settings_load, settings_mark,
	settings_mount,
} from "#ui/settings";
import {
	STAGE_ALL, STAGE_BESIDE, STAGE_MAPS_MAX, stage_add, stage_clear,
	stage_close, stage_create, stage_desk, stage_desk_cards,
	stage_draw_steps, stage_finish_drawing, stage_is_in, stage_is_moving,
	stage_lead, stage_length, stage_loaded, stage_move_end, stage_offer,
	stage_pause, stage_pick, stage_place_file, stage_play, stage_position,
	stage_remove_bot, stage_reseed, stage_restart, stage_seek,
	stage_set_pace, stage_step, stage_targets, stage_tick, type t_stage,
} from "#ui/stage";
import { stamp_html, stamp_rows } from "#ui/stamp";
import { transport_mount, transport_show } from "#ui/transport";
import { tutorial_hint } from "#ui/tutorial";

const FRAME_MS_MAX = 100;
const SEED_LIMIT = 1000000;
const END_NAMES = ["entry", "exit"];

function by_id<T extends HTMLElement>(id: string): T
{
	return document.getElementById(id) as T;
}

/* A colour of the style sheet, by its name there, as "#rrggbb". */
function colour_read(name: string): string
{
	return getComputedStyle(document.documentElement)
		.getPropertyValue(name).trim();
}

function palette_read(): t_scene_palette
{
	return {
		screen: colour_read("--screen"), grid: colour_read("--grid"),
		wall: colour_read("--wall"), frame: colour_read("--frame"),
		chip: colour_read("--chip"), beam: colour_read("--beam"),
	};
}

function seed_roll(): number
{
	return Math.floor(Math.random() * SEED_LIMIT);
}

/* the time between two cards that fly out together, in ms */
const FLIGHT_GAP_MS = 70;
/* a map lights up as a card reaches it: flown from the rack, or let go
   over it */
const FLASH_IN_MS = 330;
const FLASH_DROP_MS = 180;
/* where the words about a carried card are, from the pointer, in px */
const OFFER_UNDER_PX = 58;
/* in place of where a card goes: off the screen, so nowhere */
const NOWHERE = -3;

/* What one map shows, and a card let go by hand: which, where it was let
   go on the page, and on what (a map, STAGE_ALL, STAGE_BESIDE or
   NOWHERE). */
type t_shown =
{
	readonly desk: t_desk;
	readonly cards: ReadonlySet<string>;
	readonly slot: t_box;
};
type t_hand = readonly [card_id: string, box: t_box, at: number];

function main(): void
{
	/* 1. the parts */
	const drawer = by_id("drawer");
	const reader = by_id("reader");
	const transport = by_id("transport");
	const hint = by_id("hint");
	const hexview = by_id("hexview");
	const all_key = by_id<HTMLButtonElement>("all");
	const add_key = by_id<HTMLButtonElement>("add");
	const words_key = by_id<HTMLButtonElement>("words");
	const offer = by_id("offer");
	const file_box = by_id<HTMLDialogElement>("file-box");
	const welcome = by_id<HTMLDialogElement>("welcome");
	const settings_box = by_id<HTMLDialogElement>("settings-box");
	/* the look the visitor chose; it is on the page before the scenes read
	   their colours from there */
	const first_visit = settings_is_first_visit();
	const settings = settings_load();
	const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
	const stage: t_stage = stage_create(seed_roll());
	/* the card under the pointer, and the card last asked about or played */
	let pointed_card = "";
	let pinned_card = "";
	/* the end of a maze picked up to be moved: its map, and 0 for the
	   entry or 1 for the exit; null when none is held */
	let holding: readonly [at: number, end: number] | null = null;
	/* the path line of the file a maze was read from, and the verdict on
	   a maze as HTML, by desk */
	const file_paths = new WeakMap<t_desk, string>();
	const verdicts = new WeakMap<t_desk, string>();
	/* the maze each verdict was reached on: a maze is judged once */
	const judged = new WeakMap<t_desk, object>();
	/* the cards last seen on each map, to tell which went in or out */
	let shown: t_shown[] = [];
	/* the card just let go over the page */
	let hand: t_hand | null = null;
	let frame_queued = false;
	let last_frame_ms = 0;
	/* the show waits until then: a card is still on its way in */
	let held_until_ms = 0;

	/* 2. one frame: move the stage on, draw it, let the page catch up */
	function frame(now_ms: number): void
	{
		const elapsed_ms = last_frame_ms === 0
			? 0 : Math.min(FRAME_MS_MAX, now_ms - last_frame_ms);
		const held = now_ms < held_until_ms;

		frame_queued = false;
		if (!held)
			stage_tick(stage, elapsed_ms);
		page_show();
		screen_draw(screen, stage.desks.map((desk) => (
		{
			carve_time: desk_carve_time(desk),
			race_time: desk_race_time(desk),
			places: desk.bots.map((bot) =>
			{
				const status = desk_bot_status(desk, bot);

				return [status.looking, status.walked] as const;
			}),
		})));
		last_frame_ms = stage_is_moving(stage) && !held ? now_ms : 0;
		if (stage_is_moving(stage) || held)
			wake();
	}

	/* nothing is drawn while nothing changes (TS-10) */
	function wake(): void
	{
		if (!frame_queued)
		{
			frame_queued = true;
			requestAnimationFrame(frame);
		}
	}

	const made = screen_create(by_id("screen"),
	{
		wake,
		on_pick: (at) =>
		{
			if (stage.picked === at)
				return;
			/* picking a map does not put down the end that is held */
			stage_pick(stage, at);
			picked_show();
		},
		on_close: (at) =>
		{
			stage_close(stage, at);
			stage_changed();
		},
		end_at: (at, cell) =>
		{
			const desk = stage.desks[at];
			const maze = desk?.carving?.maze ?? null;

			if (maze === null || cell === -1 || desk.map_id === DESK_FILE_MAP)
				return -1;
			return [maze.entry, maze.exit].indexOf(cell);
		},
		/* an end is dragged to a cell, or clicked and then the cell is */
		on_end: (at, end, dragged) =>
		{
			if (dragged && end[1] !== -1)
				end_move(at, end);
			else if (!dragged)
				holding = holding?.[0] === at && holding[1] === end[0]
					? null : [at, end[0]];
			wake();
		},
		on_cell: (at, cell) =>
		{
			if (holding?.[0] === at)
				end_move(at, [holding[1], cell]);
		},
	}, palette_read());

	if (made === null)
	{
		by_id("no-webgl").hidden = false;
		return;
	}
	const screen: t_screen = made;

	/* 3. everything on the page that is not a picture */
	function page_show(): void
	{
		const desk = stage_desk(stage);
		const loaded = stage_loaded(stage);
		const next = tutorial_hint(
		{
			has_map: desk.carving !== null, is_drawn: desk_is_drawn(desk),
			bots: desk.bots.length, refused: stage.refused,
			holding: holding === null ? "" : END_NAMES[holding[1]],
		}, settings.hints !== "off");
		/* the card pointed at; failing that the one last asked about; failing
		   that the map on the screen, or the first card there is */
		const card = catalog_card(pointed_card) ?? catalog_card(pinned_card)
			?? catalog_card(desk.map_id) ?? catalog_cards("map")[0];
		const many = stage.desks.length > 1;

		if (hint.textContent !== next.text)
			hint.textContent = next.text;
		hint.classList.toggle("refusal", next.is_refusal);
		hint.hidden = next.text === "";
		drawer_mark(drawer, loaded, next.wanted_tray);
		reader_show(reader, card, stage_is_in(stage, card.id));
		/* the line of its steps the card is at, on the picked map */
		reader_light(reader, trace_lit(card.steps,
			desk_trace(desk, card.id)));
		transport_show(transport,
		{
			has_map: stage_lead(stage) !== null, paused: stage.paused,
			position: stage_position(stage), length: stage_length(stage),
			draw_steps: stage_draw_steps(stage),
			bots: Math.max(...stage.desks.map((one) => one.bots.length)),
		});
		/* each map's name, verdict and race are written on the screen */
		screen_mark(screen, stage.desks.map((one, at) => (
		{
			name: map_name(one, many),
			picked: stage.picked === at || stage.picked === STAGE_ALL,
			drawn: one.carving !== null && desk_is_drawn(one),
			verdict: verdicts.get(one) ?? "",
			race: board_html(board_rows(one)),
		})));
		all_key.hidden = !many;
		all_key.setAttribute("aria-pressed",
			String(stage.picked === STAGE_ALL));
		add_key.hidden = stage.desks.length >= STAGE_MAPS_MAX;
		words_key.hidden = !screen.has_words;
		words_key.textContent = screen.folded
			? "Show the words" : "Hide the words";
		words_key.setAttribute("aria-pressed", String(screen.folded));
		by_id<HTMLButtonElement>("seed").disabled = desk.carving === null
			|| desk.map_id === DESK_FILE_MAP;
		by_id<HTMLButtonElement>("clear").disabled = !many
			&& desk.carving === null;
		by_id<HTMLButtonElement>("output").disabled = desk.carving === null;
		if (desk.carving === null)
			hexview.hidden = true;
		by_id("output").setAttribute("aria-pressed", String(!hexview.hidden));
		by_id("view").textContent = screen_is_from_top(screen)
			? "Side view" : "Top view";
	}

	/* what a map is called; an empty place has a name only among others */
	function map_name(desk: t_desk, many: boolean): string
	{
		if (desk.map_id === DESK_FILE_MAP)
			return "Your maze";
		return catalog_card(desk.map_id)?.name ?? (many ? "Empty" : "");
	}

	/* another map is picked: what is shown for one map follows */
	function picked_show(): void
	{
		const maze = stage_desk(stage).carving?.maze ?? null;

		if (maze !== null)
			hexview_show(hexview, output_lines(maze,
				solve_shortest_route(maze)), maze.height);
		ghost_show();
	}

	/* what is on the stage changed: the screen is told, in today's
	   colours */
	function stage_changed(): void
	{
		if (calm)
			stage_finish_drawing(stage);
		holding = null;
		for (const desk of stage.desks)
		{
			if (desk.carving !== null && judged.get(desk) === desk.carving)
				continue;
			verdicts.set(desk, desk.carving === null ? ""
				: stamp_html(stamp_rows(desk.carving.maze,
					desk.map_id === DESK_FILE_MAP
						? file_paths.get(desk) ?? null : null)));
			if (desk.carving !== null)
				judged.set(desk, desk.carving);
		}
		screen_show(screen, stage.desks.map((desk) => (
		{
			carving: desk.carving,
			bots: desk.bots.map((bot) => (
			{
				colour: colour_read(`--bot-${bot.slot + 1}`),
				solving: bot.solving,
			})),
		})), palette_read());
		picked_show();
		/* the words first: they say where on the screen the maps are */
		page_show();
		flights_show();
	}

	/* A card that went in is seen flying into its map, and one that left
	   the screen flying back to the rack. A card let go over the page that
	   no map took glides home. */
	function flights_show(): void
	{
		const dropped = hand;
		const before = shown;
		const loaded = stage_loaded(stage);
		let flown = 0;
		let taken = false;

		shown = stage.desks.map((desk, at) => (
		{
			desk, cards: new Set(stage_desk_cards(desk).keys()),
			slot: screen_slot(screen, at),
		}));
		/* 1. out: from a map that is still there, or with its map */
		for (const was of before)
		{
			const at = stage.desks.indexOf(was.desk);
			const out = [...was.cards].filter(
				(card_id) => !(shown[at]?.cards.has(card_id) ?? false));

			/* a card still on another map stays out of the rack */
			for (const card_id of out.filter((one) => !loaded.has(one)))
				drawer_fly(drawer, card_id, { kind: "out",
					from: shown[at]?.slot ?? was.slot, to: null,
					wait_ms: flown++ * FLIGHT_GAP_MS });
			if (out.length > 0 && at !== -1)
				screen_flash(screen, at, 0);
		}
		/* 2. in: from the rack, or on from the hand */
		shown.forEach((now, at) =>
		{
			const was = before.find((one) => one.desk === now.desk);
			const into = [...now.cards].filter(
				(card_id) => !(was?.cards.has(card_id) ?? false));

			for (const card_id of into)
			{
				const held = dropped?.[0] === card_id ? dropped[1] : null;

				/* let go over this very map, the card sinks in where it is */
				drawer_fly(drawer, card_id, { kind: "in", from: held,
					to: held !== null && dropped?.[2] === at ? held : now.slot,
					wait_ms: 0 });
				taken = taken || held !== null;
			}
			if (into.length === 0)
				return;
			screen_flash(screen, at,
				dropped === null ? FLASH_IN_MS : FLASH_DROP_MS);
			/* nothing is drawn or raced before the card has arrived */
			if (!calm)
				held_until_ms = performance.now()
					+ (dropped === null ? FLASH_IN_MS : FLASH_DROP_MS);
		});
		if (dropped !== null && !taken)
			drawer_fly(drawer, dropped[0],
				{ kind: "home", from: dropped[1], to: null, wait_ms: 0 });
		hand = null;
		wake();
	}

	/* the 42 shows as a hint while its card is pointed at or dragged */
	function ghost_show(): void
	{
		stage.desks.forEach((desk, at) =>
		{
			const maze = desk.carving?.maze ?? null;
			const hinting = pointed_card === DESK_CHIP_42 && maze !== null
				&& !desk.chips.includes(DESK_CHIP_42)
				&& desk.map_id !== DESK_FILE_MAP
				&& stage_targets(stage).includes(desk);

			screen_ghost(screen, at, hinting && maze !== null
				? maze_engraving_cells(maze.width, maze.height) : []);
		});
		wake();
	}

	/* Where a card let go at a point of the page goes: a map, every map
	   (the key for that), beside the maps, or nowhere. */
	function drop_at(x: number, y: number): number
	{
		const key = all_key.getBoundingClientRect();
		const at = screen_at(screen, x, y);

		if (!all_key.hidden && x >= key.left && x <= key.right
			&& y >= key.top && y <= key.bottom)
			return STAGE_ALL;
		if (at === SCREEN_OUTSIDE)
			return NOWHERE;
		return at === SCREEN_FLOOR ? STAGE_BESIDE : at;
	}

	/* The maps a card played at `at` would go to. */
	function maps_at(card_id: string, at: number): number[]
	{
		const all = stage.desks.map((_, nth) => nth);
		const kind = catalog_card(card_id)?.kind ?? "";

		if (at >= 0)
			return [at];
		if (at === NOWHERE || (at === STAGE_BESIDE && kind === "map"))
			return all.filter((nth) => at === STAGE_BESIDE
				&& stage.desks[nth].carving === null).slice(0, 1);
		return all.filter((nth) => kind === "map"
			|| stage.desks[nth].carving !== null);
	}

	/* while a card is carried, the page says what letting go would do:
	   the maps it would go to are lit, and a few words follow the card */
	function offer_show(card_id: string, x: number, y: number): void
	{
		const at = card_id === "" ? NOWHERE : drop_at(x, y);
		const words = at === NOWHERE ? ""
			: stage_offer(stage, card_id, at);

		screen_offer(screen, card_id === "" ? null : maps_at(card_id, at));
		all_key.classList.toggle("drop", at === STAGE_ALL);
		offer.hidden = words === "";
		offer.textContent = words;
		offer.style.transform = `translate(${Math.round(x)}px,`
			+ ` ${Math.round(y + OFFER_UNDER_PX)}px) translateX(-50%)`;
	}

	/* 4. a played card becomes a request to the stage. A clicked card goes
	   to the picked maps; a dropped one where it was let go, and one let
	   go off the screen goes nowhere. */
	function card_play(card_id: string, drop: t_drawer_drop | null): void
	{
		const at = drop === null ? stage.picked : drop_at(drop.x, drop.y);

		if (catalog_card(card_id) === null)
			return;
		hand = drop === null ? null : [card_id, drop.box, at];
		pointed_card = "";
		pinned_card = card_id;
		/* the rack folds, so what the card does can be seen */
		drawer_open(drawer, false);
		if (at !== NOWHERE)
			stage_play(stage, card_id, { at, dropped: drop !== null });
		stage_changed();
	}

	drawer_mount(drawer,
	{
		on_play: card_play,
		on_carry: offer_show,
		on_point: (card_id) =>
		{
			pointed_card = card_id;
			ghost_show();
		},
		on_about: (card_id) =>
		{
			pinned_card = card_id;
			pointed_card = "";
			wake();
			reader.scrollIntoView({ block: "nearest" });
		},
	});
	reader_listen(reader,
	{
		on_turn: (step) =>
		{
			const shown = reader.querySelector<HTMLElement>("[data-play]")
				?.dataset.play ?? "";

			pinned_card = catalog_neighbour(shown, step)?.id ?? pinned_card;
			pointed_card = "";
			drawer_reveal(drawer, pinned_card);
			wake();
		},
		on_play: (card_id) => card_play(card_id, null),
	});
	board_listen(by_id("legend"), (at, bot_id) =>
	{
		stage_remove_bot(stage, at, bot_id);
		stage_changed();
	});

	/* 5. the keys that run the show: one clock for every map */
	transport_mount(transport,
		[DESK_PACES.map((row) => row.name), stage.pace],
		{
			on_toggle: () =>
			{
				stage_pause(stage, !stage.paused
					&& stage_position(stage) < stage_length(stage));
				wake();
			},
			on_step: (way) =>
			{
				stage_step(stage, way);
				wake();
			},
			on_seek: (position) =>
			{
				stage_seek(stage, position);
				wake();
			},
			on_again: () =>
			{
				stage_restart(stage);
				wake();
			},
			on_pace: (pace) =>
			{
				stage_set_pace(stage, pace);
				wake();
			},
		});

	/* 6. the keys along the top, and those on the screen */
	by_id("seed").addEventListener("click", () =>
	{
		stage_reseed(stage, seed_roll());
		stage_changed();
	});
	by_id("clear").addEventListener("click", () =>
	{
		stage_clear(stage);
		stage_changed();
	});
	by_id("view").addEventListener("click", () =>
		screen_view(screen, !screen_is_from_top(screen)));
	add_key.addEventListener("click", () =>
	{
		stage_add(stage);
		stage_changed();
	});
	words_key.addEventListener("click",
		() => screen_fold(screen, !screen.folded));
	all_key.addEventListener("click", () =>
	{
		stage_pick(stage, stage.picked === STAGE_ALL ? 0 : STAGE_ALL);
		picked_show();
	});
	settings_mount(by_id("settings-body"), settings, stage_changed);
	by_id("settings").addEventListener("click", () =>
	{
		settings_mark(by_id("settings-body"), settings);
		settings_box.showModal();
	});
	by_id("output").addEventListener("click", () =>
	{
		hexview.hidden = !hexview.hidden;
		wake();
	});
	hexview_listen(hexview);

	/* 7. moving the ends of a maze */
	function end_move(at: number, end: readonly [which: number, cell: number])
		: void
	{
		stage_move_end(stage, at, end);
		stage_changed();
	}

	document.addEventListener("keydown", (event) =>
	{
		if (event.key === "Escape" && holding !== null)
		{
			holding = null;
			wake();
		}
	});

	/* 8. a visitor's own maze, from the output file of their program */
	by_id("file").addEventListener("click", () =>
	{
		by_id("file-refused").textContent = "";
		file_box.showModal();
	});
	by_id<HTMLInputElement>("file-pick").addEventListener("change",
		(event) =>
	{
		const file = (event.target as HTMLInputElement).files?.[0];

		file?.text().then((text) =>
		{
			by_id<HTMLTextAreaElement>("file-text").value = text;
		});
	});
	by_id("file-load").addEventListener("click", () =>
	{
		const reading = output_read(
			by_id<HTMLTextAreaElement>("file-text").value);

		by_id("file-refused").textContent = reading.refused;
		if (reading.maze === null)
			return;
		stage_place_file(stage, reading.maze);
		file_paths.set(stage_desk(stage), reading.path);
		file_box.close();
		stage_changed();
	});

	/* 9. a visitor's own code: read here, named part by part */
	by_id("code").addEventListener("click", () =>
		by_id<HTMLDialogElement>("code-box").showModal());
	by_id<HTMLInputElement>("code-pick").addEventListener("change",
		(event) =>
	{
		const picked = [...((event.target as HTMLInputElement).files ?? [])];

		Promise.all(picked.map(async (file) => (
			{ name: file.name, text: await file.text() }))).then((files) =>
		{
			const detecting = detect_files(files);

			by_id("code-refused").textContent = detecting.refused;
			by_id("code-report").innerHTML = detecting.refused === ""
				? report_html(detecting.findings) : "";
		});
	});
	report_listen(by_id("code-report"), (card_id) =>
	{
		by_id<HTMLDialogElement>("code-box").close();
		if (!stage_loaded(stage).has(card_id))
			card_play(card_id, null);
	});

	/* 10. the welcome box: once, and its answer is remembered */
	welcome.addEventListener("close", () =>
	{
		settings_choose(settings, "hints",
			welcome.returnValue === "off" ? "off" : "on");
		wake();
	});
	by_id("help").addEventListener("click", () => welcome.showModal());
	if (first_visit)
		welcome.showModal();
	document.fonts.ready.then(wake);
	wake();
}

main();
