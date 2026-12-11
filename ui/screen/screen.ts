/* ui/screen/screen.ts: the one screen of the page: a picture with every
   map of the stage on one floor, and over its left side what is written
   about each map: its name, its verdict, its race. It reports what the
   pointer does there; the wiring file decides. */

import {
	scene_board_top, scene_cell_at, scene_create, scene_draw,
	scene_is_from_top, scene_light, scene_point_at, scene_shift, scene_show,
	scene_show_ghost, scene_turn, scene_view, scene_zoom, type t_scene,
	type t_scene_frame, type t_scene_palette, type t_scene_show,
} from "#ui/scene";

/* a ring that spreads from a map as a card goes into it or comes out */
const PULSE_MS = 520;
const PULSE: Keyframe[] =
[
	{ transform: "translate(-50%, -50%) scale(0.35)", opacity: 0.95 },
	{ transform: "translate(-50%, -50%) scale(2.8)", opacity: 0 },
];

const TURN_PER_PX = 0.007;
const TURN_PER_KEY = 0.12;
/* a press that moves less than this is a click, not a drag */
const CLICK_SLACK_PX = 5;
/* the size of the place on a map that cards go into and come out of */
const SLOT_PX = 80;

/* A box on the page, in CSS pixels. */
type t_box = readonly [left: number, top: number, wide: number, high: number];

export type t_screen_handlers =
{
	readonly wake: () => void;
	/* a map was clicked, or its close key was pressed */
	readonly on_pick: (at: number) => void;
	readonly on_close: (at: number) => void;
	/* the end (0 entry, 1 exit) of map `at` on this cell that can be
	   moved, or -1 */
	readonly end_at: (at: number, cell: number) => number;
	/* an end was pressed and let go on `cell`: on its own cell (a click)
	   when `dragged` is false */
	readonly on_end: (at: number, end: readonly [which: number, cell: number],
		dragged: boolean) => void;
	/* a cell was clicked */
	readonly on_cell: (at: number, cell: number) => void;
};

export type t_screen =
{
	readonly root: HTMLElement;
	readonly canvas: HTMLCanvasElement;
	readonly scene: t_scene;
	/* the numbers that float over the maps, and what is written at the
	   left about each */
	readonly tags: HTMLElement;
	readonly legend: HTMLElement;
	readonly handlers: t_screen_handlers;
	/* how many maps are on show, which of them are picked, and which a
	   carried card is offered to (null: no card is carried) */
	count: number;
	picked: readonly number[];
	offered: readonly number[] | null;
	/* true while the visitor has put the words away, to see the maps */
	folded: boolean;
	/* is there anything written about the maps at all? */
	has_words: boolean;
};

/* What is written about one map. `verdict` and `race` are HTML made by
   the folders that own those words. */
export type t_screen_mark =
{
	readonly name: string;
	readonly picked: boolean;
	/* false while the map is still being drawn: the verdict waits */
	readonly drawn: boolean;
	readonly verdict: string;
	readonly race: string;
};

/* The three parts written about map `at`, as HTML: its head (its number,
   its name, the key that takes it away), its verdict, its race. */
export function screen_part_html(at: number, mark: t_screen_mark)
	: readonly [head: string, verdict: string, race: string]
{
	return [
		`<b>${at + 1}</b><span>${mark.name}</span>`
		+ `<button type="button" data-shut="${at}"`
		+ ` aria-label="Take away map ${at + 1}">&times;</button>`,
		`<dl id="stamp-${at}" class="verdicts"`
		+ ` aria-label="Against the subject"${mark.drawn ? "" : " hidden"}>`
		+ `${mark.verdict}</dl>`,
		mark.race,
	];
}

/* Puts `html` in `box` when it is not what is there already, so a key
   under the pointer is not replaced in the middle of a press. */
function fill(box: Element, html: string): void
{
	const held = box as HTMLElement;

	if (held.dataset.shown !== html)
	{
		held.dataset.shown = html;
		held.innerHTML = html;
	}
}

/* The maps whose line is lit: those a carried card would go to, or else
   the picked ones when there are several maps. */
function light_fit(screen: t_screen): void
{
	scene_light(screen.scene, screen.offered
		?? (screen.count > 1 ? screen.picked : []));
}

/* What is written takes the left of the picture: the maps move right. On
   a narrow page it is under the picture, and they keep the middle. Gives
   how much of the left is taken, in CSS pixels. */
function left_fit(screen: t_screen): number
{
	const { canvas, legend, root } = screen;
	const over = !legend.hidden
		&& getComputedStyle(legend).position === "absolute";
	const left = !over ? 0
		: legend.offsetLeft + legend.offsetWidth - canvas.offsetLeft;

	scene_shift(screen.scene, left / Math.max(1, canvas.clientWidth));
	if (root.style.getPropertyValue("--left") !== `${left}px`)
		root.style.setProperty("--left", `${left}px`);
	return left;
}

/* Writes what there is to say about each map, and puts a number over
   each when there are several. With nothing to say the left of the
   picture is the maps' again. */
export function screen_mark(screen: t_screen,
	marks: readonly t_screen_mark[]): void
{
	const { legend, tags } = screen;
	const many = marks.length > 1;
	const picked = marks.flatMap((mark, at) => (mark.picked ? [at] : []));

	/* 1. one section for each map, made once and then only filled */
	while (legend.children.length < marks.length)
		legend.insertAdjacentHTML("beforeend", `<section data-screen=`
			+ `"${legend.children.length}"><h3></h3><div></div><div></div>`
			+ `</section>`);
	while (legend.children.length > marks.length)
		legend.lastElementChild?.remove();
	marks.forEach((mark, at) =>
	{
		const section = legend.children[at];
		const html = screen_part_html(at, mark);

		section.classList.toggle("picked", many && mark.picked);
		/* one map says everything; of several, the one that is picked */
		section.classList.toggle("open", !many
			|| (mark.picked && picked.length === 1));
		[...section.children].forEach((part, nth) => fill(part, html[nth]));
	});
	legend.classList.toggle("many", many);
	screen.has_words = many || marks.some((mark) => mark.name !== "");
	legend.hidden = screen.folded || !screen.has_words;
	/* 2. the numbers over the maps */
	fill(tags, many ? marks.map((mark, at) => `<button type="button"`
		+ ` data-pick="${at}" aria-label="Pick map ${at + 1}:`
		+ ` ${mark.name}"${mark.picked ? ` class="picked"` : ""}>${at + 1}`
		+ `</button>`).join("") : "");
	screen.picked = picked;
	light_fit(screen);
	left_fit(screen);
}

/* Draws one frame, and keeps the numbers over their maps. */
export function screen_draw(screen: t_screen,
	frames: readonly t_scene_frame[]): void
{
	const { canvas, scene } = screen;
	const left = left_fit(screen);

	scene_draw(scene, frames);
	[...screen.tags.children].forEach((tag, at) =>
	{
		const top = scene_board_top(scene, at);

		(tag as HTMLElement).style.transform = `translate(`
			+ `${Math.round(top[0])}px, ${Math.round(top[1])}px)`;
		/* zoomed in, a corner may be under the words or out of the
		   picture: its number is not shown floating there */
		(tag as HTMLElement).hidden = top[0] < left
			|| top[0] > canvas.clientWidth || top[1] < 0
			|| top[1] > canvas.clientHeight;
	});
}

/* Shows these maps, one board each. */
export function screen_show(screen: t_screen,
	shows: readonly t_scene_show[], palette: t_scene_palette): void
{
	screen.count = shows.length;
	screen.root.dataset.count = String(shows.length);
	scene_show(screen.scene, shows, palette);
	light_fit(screen);
}

/* The hint of the 42 on map `at`; no cells, no hint. */
export function screen_ghost(screen: t_screen, at: number,
	cells: readonly number[]): void
{
	scene_show_ghost(screen.scene, at, cells);
}

export function screen_turn(screen: t_screen, yaw: number, pitch: number)
	: void
{
	scene_turn(screen.scene, yaw, pitch);
	screen.handlers.wake();
}

export function screen_zoom(screen: t_screen, factor: number,
	at?: readonly [x: number, y: number]): void
{
	scene_zoom(screen.scene, factor, at);
	screen.handlers.wake();
}

export function screen_view(screen: t_screen, from_top: boolean): void
{
	scene_view(screen.scene, from_top);
	screen.handlers.wake();
}

export function screen_is_from_top(screen: t_screen): boolean
{
	return scene_is_from_top(screen.scene);
}

/* How far apart two fingers are, and the point half way between them. */
function spread_of(fingers: ReadonlyMap<number, readonly [number, number]>)
	: readonly [apart: number, x: number, y: number]
{
	const [one, two] = [...fingers.values()];

	return [Math.hypot(one[0] - two[0], one[1] - two[1]),
		(one[0] + two[0]) / 2, (one[1] + two[1]) / 2];
}

/* The pointer on the picture: a drag turns it, the wheel or two fingers
   zoom, a drag that starts on the entry or the exit of a map moves that
   end, a click picks the map and the cell. */
function canvas_listen(screen: t_screen): void
{
	const { canvas, scene, handlers } = screen;
	let moved_px = 0;
	/* the map and the end that were pressed on; -1 for none */
	let pressed: readonly [at: number, end: number] = [-1, -1];
	/* where each finger on the picture is, by its pointer */
	const fingers = new Map<number, readonly [number, number]>();
	const under = (event: PointerEvent): readonly [number, number] =>
		scene_cell_at(scene, event.offsetX, event.offsetY);
	const end_under = (event: PointerEvent): number =>
		(under(event)[0] === -1 ? -1
			: handlers.end_at(under(event)[0], under(event)[1]));
	const turns: Record<string, readonly [number, number]> =
	{
		ArrowLeft: [TURN_PER_KEY, 0], ArrowRight: [-TURN_PER_KEY, 0],
		ArrowUp: [0, TURN_PER_KEY], ArrowDown: [0, -TURN_PER_KEY],
	};

	canvas.addEventListener("pointerdown", (event) =>
	{
		canvas.setPointerCapture(event.pointerId);
		fingers.set(event.pointerId, [event.offsetX, event.offsetY]);
		/* a second finger: this is a pinch, not a click or a moved end */
		moved_px = fingers.size > 1 ? CLICK_SLACK_PX : 0;
		pressed = fingers.size > 1 ? [-1, -1]
			: [under(event)[0], end_under(event)];
	});
	canvas.addEventListener("pointermove", (event) =>
	{
		const held = canvas.hasPointerCapture(event.pointerId);

		canvas.style.cursor = (held ? pressed[1] : end_under(event)) === -1
			? "" : "grab";
		if (!held)
			return;
		moved_px += Math.abs(event.movementX) + Math.abs(event.movementY);
		if (fingers.size === 2)
		{
			const before = spread_of(fingers);

			fingers.set(event.pointerId, [event.offsetX, event.offsetY]);
			if (before[0] > 0 && spread_of(fingers)[0] > 0)
				screen_zoom(screen, before[0] / spread_of(fingers)[0],
					[before[1], before[2]]);
		}
		else if (pressed[1] === -1)
			screen_turn(screen, -event.movementX * TURN_PER_PX,
				event.movementY * TURN_PER_PX);
	});
	canvas.addEventListener("pointerup", (event) =>
	{
		const [at, cell] = under(event);
		const dragged = moved_px >= CLICK_SLACK_PX;

		fingers.delete(event.pointerId);
		if (!dragged && at !== -1)
			handlers.on_pick(at);
		if (pressed[1] !== -1)
			handlers.on_end(pressed[0],
				[pressed[1], at === pressed[0] ? cell : -1], dragged);
		else if (!dragged && at !== -1 && cell !== -1)
			handlers.on_cell(at, cell);
		pressed = [-1, -1];
	});
	canvas.addEventListener("pointercancel",
		(event) => fingers.delete(event.pointerId));
	canvas.addEventListener("wheel", (event) =>
	{
		event.preventDefault();
		screen_zoom(screen, Math.exp(event.deltaY * 0.0012),
			[event.offsetX, event.offsetY]);
	}, { passive: false });
	canvas.addEventListener("keydown", (event) =>
	{
		if (!Object.hasOwn(turns, event.key))
			return;
		event.preventDefault();
		screen_turn(screen, turns[event.key][0], turns[event.key][1]);
	});
	new ResizeObserver(handlers.wake).observe(canvas);
}

/* The screen inside `root`, which holds a canvas, a place for the numbers
   (`.tags`) and one for the words (`.legend`). Null when the browser has
   no WebGL 2. */
export function screen_create(root: HTMLElement,
	handlers: t_screen_handlers, palette: t_scene_palette): t_screen | null
{
	const canvas = root.querySelector<HTMLCanvasElement>("canvas")!;
	const scene = scene_create(canvas, palette);
	let screen: t_screen;

	if (scene === null)
		return null;
	screen = {
		root, canvas, scene, handlers,
		tags: root.querySelector<HTMLElement>(".tags")!,
		legend: root.querySelector<HTMLElement>(".legend")!,
		count: 1, picked: [], offered: null, folded: false,
		has_words: false,
	};
	canvas_listen(screen);
	root.addEventListener("click", (event) =>
	{
		const target = event.target as HTMLElement;
		const shut = target.closest<HTMLElement>("[data-shut]");
		const pick = target.closest<HTMLElement>("[data-pick]")
			?? (target.closest("button") === null
				? target.closest<HTMLElement>(".legend [data-screen]") : null);

		if (shut !== null)
			handlers.on_close(Number(shut.dataset.shut));
		else if (pick !== null)
			handlers.on_pick(Number(pick.dataset.pick ?? pick.dataset.screen));
	});
	return screen;
}

/* Puts the words about the maps away, or brings them back: without them
   the maps have the whole picture. */
export function screen_fold(screen: t_screen, folded: boolean): void
{
	screen.folded = folded;
	screen.legend.hidden = folded || !screen.has_words;
	left_fit(screen);
	screen.handlers.wake();
}

/* in place of the number of a map: the floor beside the maps, and a
   point that is not on the screen at all */
export const SCREEN_FLOOR = -1;
export const SCREEN_OUTSIDE = -2;

/* What is under a point of the page: a map (in the picture, or what is
   written about it), SCREEN_FLOOR or SCREEN_OUTSIDE. */
export function screen_at(screen: t_screen, x: number, y: number): number
{
	const inside = (box: DOMRect): boolean =>
		x >= box.left && x <= box.right && y >= box.top && y <= box.bottom;
	const box = screen.canvas.getBoundingClientRect();
	const written = [...screen.legend.children].findIndex(
		(section) => inside(section.getBoundingClientRect()));

	if (written !== -1 && !screen.legend.hidden)
		return written;
	if (!inside(box))
		return SCREEN_OUTSIDE;
	return scene_cell_at(screen.scene, x - box.left, y - box.top)[0];
}

/* The place in the middle of map `at` that cards go into and come out
   of, on the page. */
export function screen_slot(screen: t_screen, at: number): t_box
{
	const box = screen.canvas.getBoundingClientRect();
	const middle = scene_point_at(screen.scene, at, [0, 0]);

	return [box.left + middle[0] - SLOT_PX / 2,
		box.top + middle[1] - SLOT_PX / 2, SLOT_PX, SLOT_PX];
}

/* Lights the maps a carried card would go to; null when none is
   carried. */
export function screen_offer(screen: t_screen,
	boards: readonly number[] | null): void
{
	if (String(screen.offered) === String(boards)
		&& (screen.offered === null) === (boards === null))
		return;
	screen.offered = boards;
	light_fit(screen);
	screen.handlers.wake();
}

/* A ring spreads from the middle of map `at`, `wait_ms` from now: a card
   went into it or came out. */
export function screen_flash(screen: t_screen, at: number, wait_ms: number)
	: void
{
	const slot = screen_slot(screen, at);
	const box = screen.root.getBoundingClientRect();
	const ring = document.createElement("i");

	if (matchMedia("(prefers-reduced-motion: reduce)").matches)
		return;
	ring.className = "pulse";
	ring.style.left = `${slot[0] + slot[2] / 2 - box.left}px`;
	ring.style.top = `${slot[1] + slot[3] / 2 - box.top}px`;
	screen.root.append(ring);
	ring.animate(PULSE, { duration: PULSE_MS, delay: wait_ms,
		easing: "ease-out", fill: "forwards" }).finished.then(() => ring.remove(),
		() => ring.remove());
}
