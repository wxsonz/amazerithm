/* ui/board/board_show.ts: the scoreboard rows as HTML, and the remove
   button of a row. */

import type { t_board_row } from "./board_rows.ts";

function row_html(row: t_board_row): string
{
	const place = row.place > 0 ? String(row.place) : "";

	return `<li data-bot="${row.id}"`
		+ ` style="--ball: var(--bot-${row.slot + 1})">`
		+ `<span class="sign"><svg viewBox="0 0 24 24" aria-hidden="true">`
		+ `<path d="${row.symbol}"/></svg></span>`
		+ `<span class="words"><b>${row.name}</b>`
		+ `<span class="headline">${row.headline}</span>`
		+ `<span class="detail">${row.detail}</span></span>`
		+ `<span class="place">${place}</span>`
		+ `<button type="button" data-remove="${row.id}"`
		+ ` aria-label="Eject ${row.name}">&times;</button></li>`;
}

/* The race of one map as HTML: a list of its rows; no rows, nothing. */
export function board_html(rows: readonly t_board_row[]): string
{
	return rows.length === 0 ? ""
		: `<ol class="race">${rows.map(row_html).join("")}</ol>`;
}

/* Calls `on_remove(map, bot_id)` when a row's remove button is pressed.
   The row says which map it is of by the `data-screen` of what it is
   in. */
export function board_listen(root: HTMLElement,
	on_remove: (at: number, bot_id: string) => void): void
{
	root.addEventListener("click", (event) =>
	{
		const button = (event.target as HTMLElement).closest<HTMLElement>(
			"[data-remove]");
		const part = button?.closest<HTMLElement>("[data-screen]") ?? null;

		if (button !== null && part !== null)
			on_remove(Number(part.dataset.screen),
				button.dataset.remove ?? "");
	});
}
