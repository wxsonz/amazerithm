/* ui/reader/reader.ts: one card in full: what it is, what it does, how it
   stands against the subject, and a button to load it. This is how a card
   is read without playing it, by mouse, keyboard or finger. */

import type { t_card, t_card_kind } from "#shared";
import { catalog_mark_words } from "#catalog";

export type t_reader_handlers =
{
	/* show the card `step` places further on in the catalog (1 or -1) */
	readonly on_turn: (step: number) => void;
	/* load the card that is shown, or eject it when it is loaded */
	readonly on_play: (card_id: string) => void;
};

const KIND_WORDS: Readonly<Record<t_card_kind, string>> =
	{ map: "Map", bot: "Bot", chip: "Chip" };

/* The card in full, as HTML. `loaded` says whether it is on the screen. */
export function reader_html(card: t_card, loaded: boolean): string
{
	return `<p class="kind">${KIND_WORDS[card.kind]}`
		+ `<span class="mark" data-mark="${card.mark}">`
		+ `${catalog_mark_words(card.mark, true)}</span></p>`
		+ `<h2>${card.name}</h2>`
		+ `<p class="text">${card.text}</p>`
		+ `<p class="verdict">${card.verdict}</p>`
		+ `<ol class="steps" aria-label="How it works, step by step">`
		+ card.steps.map((step) => `<li>${step.words}</li>`).join("")
		+ `</ol>`
		+ `<div class="turn">`
		+ `<button type="button" data-turn="-1"`
		+ ` aria-label="The card before">&lsaquo;</button>`
		+ `<button type="button" class="go" data-play="${card.id}">`
		+ `${loaded ? "Eject" : "Load"}</button>`
		+ `<button type="button" data-turn="1"`
		+ ` aria-label="The card after">&rsaquo;</button></div>`;
}

/* Shows the card in `root`. It only touches the page when what it shows
   changed, so a button under the pointer is not replaced mid-press. */
export function reader_show(root: HTMLElement, card: t_card, loaded: boolean)
	: void
{
	const html = reader_html(card, loaded);

	if (root.dataset.shown === html)
		return;
	root.dataset.shown = html;
	root.innerHTML = html;
}

/* Lights the lines of the card's steps that are being done right now:
   `lit` has one entry per line. Only the lines that change are touched. */
export function reader_light(root: HTMLElement, lit: readonly boolean[])
	: void
{
	root.querySelectorAll<HTMLElement>(".steps li").forEach((line, at) =>
	{
		const is_lit = lit[at] === true;

		if (line.classList.contains("lit") !== is_lit)
		{
			line.classList.toggle("lit", is_lit);
			if (is_lit)
				line.setAttribute("aria-current", "step");
			else
				line.removeAttribute("aria-current");
		}
	});
}

export function reader_listen(root: HTMLElement, handlers: t_reader_handlers)
	: void
{
	root.addEventListener("click", (event) =>
	{
		const target = event.target as HTMLElement;
		const turn = target.closest<HTMLElement>("[data-turn]");
		const play = target.closest<HTMLElement>("[data-play]");

		if (turn !== null)
			handlers.on_turn(Number(turn.dataset.turn));
		else if (play !== null)
			handlers.on_play(play.dataset.play ?? "");
	});
}
