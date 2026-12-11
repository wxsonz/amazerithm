/* ui/drawer/drawer_fly.ts: a card seen going from its place on the rack
   into the screen, coming back out of it, or gliding home from the hand.
   The flight is a picture only: the wiring file has already decided what
   the card did. */

/* A box on the page, in CSS pixels. */
export type t_box =
	readonly [left: number, top: number, wide: number, high: number];

/* "in": ends by sliding into the screen. "out": starts by coming out of
   it. "home": glides back to the rack. */
export type t_flight_kind = "in" | "out" | "home";

export type t_flight =
{
	readonly kind: t_flight_kind;
	/* where the flight starts; null for the card's place on the rack */
	readonly from: t_box | null;
	/* where it ends; null for the card's place on the rack */
	readonly to: t_box | null;
	/* how long to wait before it starts, in ms */
	readonly wait_ms: number;
};

/* What the two halves of a flight do: the card is carried across by one
   and up or down by the other, each at its own pace, so it flies a curve. */
export type t_flight_frames =
{
	readonly across: Keyframe[];
	readonly up: Keyframe[];
	readonly ms: number;
};

/* how small the card is when it meets the screen */
const SLOT_SCALE = 0.46;
/* how high above a straight line the card flies, in pixels */
const ARC_PX = 46;
const MS: Readonly<Record<t_flight_kind, number>> =
	{ in: 520, out: 640, home: 300 };
/* a card let go over the screen has no way to fly: it only slides in */
const DROP_MS = 300;

function middle(box: t_box): readonly [number, number]
{
	return [box[0] + box[2] / 2, box[1] + box[3] / 2];
}

/* The frames of one flight of a card of size `from[2]` x `from[3]`. The
   card is placed by its top left corner, and turns round its middle. */
export function drawer_flight_frames(kind: t_flight_kind, from: t_box,
	to: t_box): t_flight_frames
{
	const [from_x, from_y] = middle(from);
	const [to_x, to_y] = middle(to);
	const wide = kind === "out" ? to[2] : from[2];
	const high = kind === "out" ? to[3] : from[3];
	const x = (at: number): string => `translateX(${at - wide / 2}px)`;
	const y = (at: number): string => `translateY(${at - high / 2}px)`;
	const top_y = Math.min(from_y, to_y) - ARC_PX;
	const is_drop = kind === "in" && Math.hypot(to_x - from_x, to_y - from_y)
		< 4;

	if (kind === "home")
		return {
			ms: MS.home,
			across: [{ transform: x(from_x) }, { transform: x(to_x) }],
			up: [{ transform: `${y(from_y)} scale(1.06) rotate(-5deg)` },
				{ transform: `${y(to_y)} scale(1) rotate(0deg)` }],
		};
	if (kind === "in")
		return {
			ms: is_drop ? DROP_MS : MS.in,
			across: [{ transform: x(from_x) }, { transform: x(to_x) }],
			up: [
				{ transform: `${y(from_y)} scale(1) rotate(0deg)`, opacity: 1,
					filter: "brightness(1)" },
				{ transform: `${y(is_drop ? to_y : top_y)}`
					+ ` scale(${is_drop ? 0.8 : 0.7}) rotate(-9deg)`,
					opacity: 1, offset: is_drop ? 0.3 : 0.5 },
				{ transform: `${y(to_y)} scale(${SLOT_SCALE}) rotate(0deg)`,
					opacity: 1, filter: "brightness(1.15)", offset: 0.8 },
				{ transform: `${y(to_y + high * 0.2)}`
					+ ` scale(${SLOT_SCALE}, 0.03) rotate(0deg)`,
					opacity: 0, filter: "brightness(3)" },
			],
		};
	return {
		ms: MS.out,
		across: [{ transform: x(from_x) },
			{ transform: x(from_x), offset: 0.22 }, { transform: x(to_x) }],
		up: [
			{ transform: `${y(from_y + high * 0.2)}`
				+ ` scale(${SLOT_SCALE}, 0.03) rotate(0deg)`,
				opacity: 0, filter: "brightness(3)" },
			{ transform: `${y(from_y)} scale(${SLOT_SCALE}) rotate(0deg)`,
				opacity: 1, filter: "brightness(1.15)", offset: 0.22 },
			{ transform: `${y(top_y)} scale(0.74) rotate(8deg)`, opacity: 1,
				filter: "brightness(1)", offset: 0.55 },
			{ transform: `${y(to_y)} scale(1) rotate(0deg)`, opacity: 1 },
		],
	};
}

/* how many flights of each card are under way */
const flying = new WeakMap<HTMLElement, number>();

function box_of(element: Element): t_box
{
	const box = element.getBoundingClientRect();

	return [box.left, box.top, box.width, box.height];
}

/* The place of a card on the rack. A card out of sight on its shelf flies
   from the end of the shelf it lies beyond. */
function place_of(card: HTMLElement): t_box
{
	const box = box_of(card);
	const shelf = card.closest(".cards");
	const sight = shelf === null ? box : box_of(shelf);
	const left = Math.min(Math.max(box[0], sight[0] - box[2] / 2),
		sight[0] + sight[2] - box[2] / 2);

	return [left, box[1], box[2], box[3]];
}

/* A copy of a card, to carry over the page: the look of the card and none
   of its state. Not loaded, not away from its place, and not "just
   landed": that bounce, kept by a card that came home, would play on the
   copy and throw it to the corner of the page. */
export function drawer_card_copy(card: HTMLElement, wide: number)
	: HTMLElement
{
	const copy = card.cloneNode(true) as HTMLElement;

	copy.removeAttribute("data-card");
	copy.setAttribute("aria-pressed", "false");
	copy.classList.remove("away", "landed");
	copy.style.width = `${wide}px`;
	return copy;
}

function is_still(): boolean
{
	return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/* Shows one card of the rack in flight. While it flies its place on the
   rack is empty; a card that comes home lands there. */
export function drawer_fly(root: HTMLElement, card_id: string,
	flight: t_flight): void
{
	const card = root.querySelector<HTMLElement>(`[data-card="${card_id}"]`);

	if (card === null || is_still())
		return;
	const place = place_of(card);
	const frames = drawer_flight_frames(flight.kind, flight.from ?? place,
		flight.to ?? place);
	const carrier = document.createElement("div");
	const copy = drawer_card_copy(card, place[2]);
	const timing: KeyframeAnimationOptions =
		{ duration: frames.ms, delay: flight.wait_ms, fill: "both" };

	/* 1. a copy of the card, carried over the page */
	carrier.className = "card-fly";
	carrier.setAttribute("aria-hidden", "true");
	carrier.append(copy);
	document.body.append(carrier);
	card.classList.add("away");
	flying.set(card, (flying.get(card) ?? 0) + 1);
	/* 2. across at an even pace, up and down on a curve */
	carrier.animate(frames.across,
		{ ...timing, easing: "cubic-bezier(0.3, 0, 0.25, 1)" });
	copy.animate(frames.up,
		{ ...timing, easing: "cubic-bezier(0.45, 0, 0.3, 1)" })
		.finished.catch(() => undefined).then(() =>
		{
			/* 3. the flight is over: the place on the rack is the card's
			   again, and a card that came home is seen to land */
			carrier.remove();
			flying.set(card, (flying.get(card) ?? 1) - 1);
			if (flying.get(card) === 0)
				card.classList.remove("away");
			if (flight.kind !== "in")
			{
				card.classList.remove("landed");
				void card.offsetWidth;
				card.classList.add("landed");
			}
		});
}
