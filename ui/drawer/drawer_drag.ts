/* ui/drawer/drawer_drag.ts: lets a card be played two ways: dragged onto the
   screen, or simply clicked. It also reports the card pointed at, and the
   card someone asks to read about. */

import { drawer_card_copy, drawer_fly, type t_box } from "./drawer_fly.ts";

const DRAG_START_PX = 8;
/* the click a browser sends right after a drag ends comes within this
   time of it, in ms; a later click is a new play */
const CLICK_AFTER_DRAG_MS = 20;
/* how far a card in the hand leans when it is moved fast, in degrees */
const LEAN_MAX_DEG = 16;
const LEAN_PER_PX = 0.9;
/* how much of the way to its new lean the card goes in one frame */
const LEAN_EASE = 0.18;
/* how much bigger a card is in the hand, and over the screen */
const HELD_SCALE = 1.05;
const OVER_SCALE = 1.12;

/* Where a carried card was let go: the box of the card, and the pointer. */
export type t_drawer_drop =
{
	readonly box: t_box;
	readonly x: number;
	readonly y: number;
};

export type t_drawer_handlers =
{
	/* a card was clicked, or (`drop` not null) let go off the rack */
	readonly on_play: (card_id: string, drop: t_drawer_drop | null) => void;
	/* a card is being carried and is at this point of the page; "" when
	   the carrying ends */
	readonly on_carry: (card_id: string, x: number, y: number) => void;
	/* the card under the pointer or being dragged; "" when none */
	readonly on_point: (card_id: string) => void;
	/* the "?" of a card was pressed */
	readonly on_about: (card_id: string) => void;
};

/* One drag under way. The card is held where it was taken: the point of it
   under the pointer stays under the pointer. */
type t_drag =
{
	readonly card: HTMLElement;
	readonly start_x: number;
	readonly start_y: number;
	/* from the corner of the card to the point it is held by */
	readonly hold_x: number;
	readonly hold_y: number;
	readonly wide: number;
	readonly high: number;
	ghost: HTMLElement | null;
	x: number;
	y: number;
	/* where the pointer was one frame ago, and how the card leans */
	seen_x: number;
	lean: number;
	scale: number;
};

function card_of(target: EventTarget | null): HTMLElement | null
{
	return (target as HTMLElement | null)?.closest<HTMLElement>("[data-card]")
		?? null;
}

function drag_begin(card: HTMLElement, event: PointerEvent): t_drag
{
	const box = card.getBoundingClientRect();

	return {
		card, start_x: event.clientX, start_y: event.clientY,
		hold_x: event.clientX - box.left, hold_y: event.clientY - box.top,
		wide: box.width, high: box.height, ghost: null,
		x: event.clientX, y: event.clientY, seen_x: event.clientX,
		lean: 0, scale: 1,
	};
}

/* The card leaves its place on the rack and is in the hand. */
function ghost_create(drag: t_drag): HTMLElement
{
	const ghost = drawer_card_copy(drag.card, drag.wide);

	ghost.classList.add("card-ghost");
	ghost.style.transformOrigin = `${drag.hold_x}px ${drag.hold_y}px`;
	document.body.append(ghost);
	document.body.classList.add("dragging");
	drag.card.classList.add("away");
	return ghost;
}

/* Is this point over the screen side of the page, and not over the rack? */
function is_over_desk(root: HTMLElement, x: number, y: number): boolean
{
	const box = root.getBoundingClientRect();

	return !(x >= box.left && x <= box.right && y >= box.top
		&& y <= box.bottom);
}

/* One frame of a card in the hand: it follows the pointer, leans the way
   it is moved and swings back when it is held still. */
function ghost_move(drag: t_drag, is_over: boolean): void
{
	const lean_to = Math.max(-LEAN_MAX_DEG, Math.min(LEAN_MAX_DEG,
		(drag.x - drag.seen_x) * LEAN_PER_PX));

	drag.lean += (lean_to - drag.lean) * LEAN_EASE;
	drag.scale += ((is_over ? OVER_SCALE : HELD_SCALE) - drag.scale) * 0.2;
	drag.seen_x = drag.x;
	if (drag.ghost !== null)
		drag.ghost.style.transform = `translate(${drag.x - drag.hold_x}px,`
			+ ` ${drag.y - drag.hold_y}px) rotate(${drag.lean.toFixed(2)}deg)`
			+ ` scale(${drag.scale.toFixed(3)})`;
}

/* Follows one card from the press to the drop. */
function drag_listen(root: HTMLElement, handlers: t_drawer_handlers)
	: () => boolean
{
	let drag: t_drag | null = null;
	/* when the last drag ended, on the page's clock; long ago for never */
	let ended_ms = -CLICK_AFTER_DRAG_MS;

	function frame(): void
	{
		if (drag === null || drag.ghost === null)
			return;
		ghost_move(drag, is_over_desk(root, drag.x, drag.y));
		requestAnimationFrame(frame);
	}

	function drag_end(x: number, y: number, dropped: boolean): void
	{
		const ended = drag;

		drag = null;
		if (ended === null || ended.ghost === null)
			return;
		const hand: t_box = [x - ended.hold_x, y - ended.hold_y, ended.wide,
			ended.high];
		const card_id = ended.card.dataset.card ?? "";

		ended.ghost.remove();
		ended.card.classList.remove("away");
		document.body.classList.remove("dragging", "over-desk");
		handlers.on_point("");
		handlers.on_carry("", x, y);
		if (dropped && is_over_desk(root, x, y))
			handlers.on_play(card_id, { box: hand, x, y });
		else
			/* let go over the rack: the card glides back to its place */
			drawer_fly(root, card_id,
				{ kind: "home", from: hand, to: null, wait_ms: 0 });
		/* the click that may follow this release belongs to the drag; any
		   later click or key press is a new play. Read last: the click
		   comes when all of the above is done. */
		ended_ms = performance.now();
	}

	root.addEventListener("pointerdown", (event) =>
	{
		const card = card_of(event.target);

		if (card === null || event.button !== 0)
			return;
		drag = drag_begin(card, event);
		ended_ms = -CLICK_AFTER_DRAG_MS;
	});
	window.addEventListener("pointermove", (event) =>
	{
		if (drag === null)
			return;
		drag.x = event.clientX;
		drag.y = event.clientY;
		/* 1. a drag starts once the pointer has really moved: the card
		   comes off the rack and stays in the hand */
		if (drag.ghost === null && Math.hypot(event.clientX - drag.start_x,
			event.clientY - drag.start_y) >= DRAG_START_PX)
		{
			drag.ghost = ghost_create(drag);
			handlers.on_point(drag.card.dataset.card ?? "");
			requestAnimationFrame(frame);
		}
		/* 2. the screen shows it will take the card */
		if (drag.ghost !== null)
		{
			ghost_move(drag, is_over_desk(root, drag.x, drag.y));
			document.body.classList.toggle("over-desk",
				is_over_desk(root, event.clientX, event.clientY));
			handlers.on_carry(is_over_desk(root, drag.x, drag.y)
				? drag.card.dataset.card ?? "" : "", drag.x, drag.y);
		}
	});
	window.addEventListener("pointerup",
		(event) => drag_end(event.clientX, event.clientY, true));
	/* the browser took the gesture over: a finger scrolling the shelf */
	window.addEventListener("pointercancel",
		() => drag_end(drag?.x ?? 0, drag?.y ?? 0, false));
	return () => drag !== null
		|| performance.now() - ended_ms < CLICK_AFTER_DRAG_MS;
}

/* Wires the cards inside `root`. */
export function drawer_listen(root: HTMLElement, handlers: t_drawer_handlers)
	: void
{
	const is_dragging = drag_listen(root, handlers);

	root.addEventListener("click", (event) =>
	{
		const target = event.target as HTMLElement;
		const about = target.closest<HTMLElement>("[data-about]");
		const card = card_of(target);

		if (about !== null)
			handlers.on_about(about.dataset.about ?? "");
		/* the click that ends a drag is not a second play */
		else if (card !== null && !is_dragging())
			handlers.on_play(card.dataset.card ?? "", null);
	});
	root.addEventListener("pointerover", (event) =>
	{
		const card = card_of(event.target);

		if (card !== null && !is_dragging())
			handlers.on_point(card.dataset.card ?? "");
	});
	root.addEventListener("pointerleave", () =>
	{
		if (!is_dragging())
			handlers.on_point("");
	});
	root.addEventListener("focusin", (event) =>
	{
		const card = card_of(event.target);

		handlers.on_point(card?.dataset.card ?? "");
	});
}
