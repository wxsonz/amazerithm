/* ui/transport/transport.ts: the keys under the screen that run the show:
   play or pause, one step either way, a slider over the whole show, race
   again, and the speed. It reports presses; the wiring file acts. */

import {
	transport_can_play, transport_words, type t_transport_facts,
} from "./transport_words.ts";

export type t_transport_handlers =
{
	/* play when paused, pause when playing */
	readonly on_toggle: () => void;
	/* one step on (1) or back (-1) */
	readonly on_step: (way: number) => void;
	/* move the show to this many steps from its start */
	readonly on_seek: (position: number) => void;
	readonly on_again: () => void;
	/* a row of the speeds was picked */
	readonly on_pace: (pace: number) => void;
};

const ICON_PLAY = `<svg viewBox="0 0 16 16" aria-hidden="true">`
	+ `<path d="M4 2.5v11l9-5.5z"/></svg>`;
const ICON_PAUSE = `<svg viewBox="0 0 16 16" aria-hidden="true">`
	+ `<path d="M3.5 2.5h3v11h-3zM9.5 2.5h3v11h-3z"/></svg>`;
const ICON_BACK = `<svg viewBox="0 0 16 16" aria-hidden="true">`
	+ `<path d="M3 2.5h2.5v11H3zM13 2.5v11L6 8z"/></svg>`;
const ICON_ON = `<svg viewBox="0 0 16 16" aria-hidden="true">`
	+ `<path d="M10.5 2.5H13v11h-2.5zM3 2.5v11L10 8z"/></svg>`;

/* The keys as HTML. `paces` are the names of the speeds, `pace` the row
   that is on. */
export function transport_html(paces: readonly string[], pace: number): string
{
	const options = paces.map((name, index) =>
		`<option value="${index}"${index === pace ? " selected" : ""}>`
		+ `${name}</option>`).join("");

	return `<button type="button" data-key="again" class="go">Race again`
		+ `</button>`
		+ `<button type="button" data-key="back" aria-label="One step back">`
		+ `${ICON_BACK}</button>`
		+ `<button type="button" data-key="toggle" aria-label="Pause">`
		+ `${ICON_PAUSE}</button>`
		+ `<button type="button" data-key="on" aria-label="One step on">`
		+ `${ICON_ON}</button>`
		+ `<input type="range" data-key="seek" min="0" max="0" step="1"`
		+ ` value="0" aria-label="Where in the show">`
		+ `<p class="where" role="status"><b></b><span></span></p>`
		+ `<label class="pace">Speed <select data-key="pace">${options}`
		+ `</select></label>`;
}

function key<T extends HTMLElement>(root: HTMLElement, name: string): T
{
	return root.querySelector(`[data-key="${name}"]`) as T;
}

/* Brings the keys in line with the show. */
export function transport_show(root: HTMLElement, facts: t_transport_facts)
	: void
{
	const words = transport_words(facts);
	const toggle = key<HTMLButtonElement>(root, "toggle");
	const seek = key<HTMLInputElement>(root, "seek");
	const playing = !facts.paused && transport_can_play(facts)
		&& facts.position < facts.length;
	const label = playing ? "Pause" : "Play";

	/* 1. the play key shows what a press will do */
	if (toggle.getAttribute("aria-label") !== label)
	{
		toggle.setAttribute("aria-label", label);
		toggle.innerHTML = playing ? ICON_PAUSE : ICON_PLAY;
	}
	toggle.disabled = !transport_can_play(facts);
	key<HTMLButtonElement>(root, "back").disabled = facts.position <= 0;
	key<HTMLButtonElement>(root, "on").disabled =
		facts.position >= facts.length;
	key<HTMLButtonElement>(root, "again").disabled = facts.bots === 0;
	/* 2. the slider, with a notch where the drawing ends and the race
	   starts; a slider in the hand is left alone */
	seek.disabled = !facts.has_map;
	seek.max = String(facts.length);
	if (seek.dataset.held !== "1")
		seek.value = String(Math.round(facts.position));
	seek.style.setProperty("--notch", facts.length === 0
		? "0%" : `${(100 * facts.draw_steps) / facts.length}%`);
	seek.style.setProperty("--done", facts.length === 0
		? "0%" : `${(100 * facts.position) / facts.length}%`);
	/* 3. the words */
	if (root.dataset.words !== words.part + words.count)
	{
		root.dataset.words = words.part + words.count;
		(root.querySelector(".where b") as HTMLElement).textContent =
			words.part;
		(root.querySelector(".where span") as HTMLElement).textContent =
			words.count;
	}
}

export function transport_mount(root: HTMLElement,
	paces: readonly [names: readonly string[], on: number],
	handlers: t_transport_handlers): void
{
	let seek: HTMLInputElement;

	root.innerHTML = transport_html(paces[0], paces[1]);
	seek = key<HTMLInputElement>(root, "seek");
	root.addEventListener("click", (event) =>
	{
		const pressed = (event.target as HTMLElement).closest<HTMLElement>(
			"button[data-key]")?.dataset.key ?? "";

		if (pressed === "toggle")
			handlers.on_toggle();
		else if (pressed === "back")
			handlers.on_step(-1);
		else if (pressed === "on")
			handlers.on_step(1);
		else if (pressed === "again")
			handlers.on_again();
	});
	seek.addEventListener("pointerdown", () =>
	{
		seek.dataset.held = "1";
	});
	window.addEventListener("pointerup", () =>
	{
		seek.dataset.held = "";
	});
	seek.addEventListener("input", () => handlers.on_seek(Number(seek.value)));
	key<HTMLSelectElement>(root, "pace").addEventListener("change",
		(event) => handlers.on_pace(
			Number((event.target as HTMLSelectElement).value)));
}
