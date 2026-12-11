/* ui/drawer/drawer.ts: puts the rack on the page and keeps it current: which
   cards are on the screen, which tray is asked for, and which shelves have
   more cards than fit. */

import { drawer_html } from "./drawer_cards.ts";
import { drawer_listen, type t_drawer_handlers } from "./drawer_drag.ts";

/* how much of a shelf one press of its arrow moves */
const SCROLL_PART = 0.8;
/* a shelf this close to its end counts as being there */
const SCROLL_SLACK_PX = 4;

/* Shows a shelf's arrows only on the sides where cards are out of sight. */
function shelf_refresh(shelf: HTMLElement): void
{
	const cards = shelf.querySelector<HTMLElement>(".cards");
	const back = shelf.querySelector<HTMLElement>(`[data-scroll="-1"]`);
	const on = shelf.querySelector<HTMLElement>(`[data-scroll="1"]`);

	if (cards === null || back === null || on === null)
		return;
	back.hidden = cards.scrollLeft <= SCROLL_SLACK_PX;
	on.hidden = cards.scrollLeft + cards.clientWidth
		>= cards.scrollWidth - SCROLL_SLACK_PX;
}

function shelves_listen(root: HTMLElement): void
{
	const refresh_all = (): void =>
	{
		for (const shelf of root.querySelectorAll<HTMLElement>(".shelf"))
			shelf_refresh(shelf);
	};

	for (const shelf of root.querySelectorAll<HTMLElement>(".shelf"))
	{
		const cards = shelf.querySelector<HTMLElement>(".cards");

		if (cards === null)
			continue;
		cards.addEventListener("scroll", () => shelf_refresh(shelf),
			{ passive: true });
		/* a mouse wheel turns the shelf sideways */
		cards.addEventListener("wheel", (event) =>
		{
			if (cards.scrollWidth <= cards.clientWidth || event.deltaY === 0)
				return;
			event.preventDefault();
			cards.scrollLeft += event.deltaY;
		}, { passive: false });
		shelf.addEventListener("click", (event) =>
		{
			const arrow = (event.target as HTMLElement).closest<HTMLElement>(
				"[data-scroll]");

			if (arrow !== null)
				cards.scrollBy({ left: Number(arrow.dataset.scroll)
					* cards.clientWidth * SCROLL_PART, behavior: "smooth" });
		});
	}
	new ResizeObserver(refresh_all).observe(root);
	refresh_all();
}

/* Unfolds the rack so every card shows at once, or folds it back to one
   row. Unfolded, it lies over the screen and the page keeps its shape. */
export function drawer_open(root: HTMLElement, open: boolean): void
{
	const key = root.querySelector<HTMLElement>("[data-all]");

	if (root.classList.contains("open") === open)
		return;
	if (open)
		root.style.setProperty("--closed-high", `${root.offsetHeight}px`);
	root.classList.toggle("open", open);
	key?.setAttribute("aria-expanded", String(open));
	if (key !== null)
		key.textContent = open ? "One row" : "All cards";
	for (const shelf of root.querySelectorAll<HTMLElement>(".shelf"))
		shelf_refresh(shelf);
}

export function drawer_mount(root: HTMLElement, handlers: t_drawer_handlers)
	: void
{
	root.innerHTML = `<div class="rack"><button type="button" class="all"`
		+ ` data-all aria-expanded="false">All cards</button>`
		+ `${drawer_html()}</div>`;
	drawer_listen(root, handlers);
	shelves_listen(root);
	root.querySelector("[data-all]")?.addEventListener("click", () =>
		drawer_open(root, !root.classList.contains("open")));
	document.addEventListener("keydown", (event) =>
	{
		if (event.key === "Escape")
			drawer_open(root, false);
	});
}

/* Marks the cards that are on the screen as pressed, and the tray the
   visitor is asked to pick from ("" for none). `loaded` gives each card on
   the screen its place there: a bot shows the colour of its place, the
   other kinds have -1. */
export function drawer_mark(root: HTMLElement,
	loaded: ReadonlyMap<string, number>, wanted_tray: string): void
{
	for (const card of root.querySelectorAll<HTMLElement>("[data-card]"))
	{
		const slot = loaded.get(card.dataset.card ?? "");

		card.setAttribute("aria-pressed", String(slot !== undefined));
		if (slot !== undefined && slot >= 0)
			card.style.setProperty("--ball", `var(--bot-${slot + 1})`);
		else
			card.style.removeProperty("--ball");
	}
	for (const tray of root.querySelectorAll<HTMLElement>("[data-tray]"))
		tray.classList.toggle("wanted", tray.dataset.tray === wanted_tray);
}

/* Brings a card into sight on its shelf. */
export function drawer_reveal(root: HTMLElement, card_id: string): void
{
	root.querySelector<HTMLElement>(`[data-card="${card_id}"]`)
		?.scrollIntoView({ block: "nearest", inline: "nearest" });
}
