/* ui/hexview/hexview.ts: the output file of the maze on the screen, as the
   subject wants it written, with each digit readable as the walls it
   closes. */

import { output_digit_words } from "#core/output";

const HELP = "Point at a digit to read its walls.";
const NAMES = ["Entry", "Exit", "Path"];

/* One row of the maze: every digit knows its place. */
function row_html(row: string, y: number): string
{
	let html = "";

	for (let x = 0; x < row.length; x++)
		html += `<i data-digit="${row[x]}" data-at="${x},${y}">${row[x]}</i>`;
	return `<div class="row">${html}</div>`;
}

/* The file as HTML. `lines` are the lines of the file; the first `rows` of
   them are the rows of the maze, then come an empty line and the three
   lines that are named. */
export function hexview_html(lines: readonly string[], rows: number): string
{
	const tail = lines.slice(rows + 1).map((line, at) =>
		`<div class="line"><span>${NAMES[at] ?? ""}</span>`
		+ `<code>${line}</code></div>`);

	return `<div class="rows">`
		+ lines.slice(0, rows).map(row_html).join("") + `</div>`
		+ tail.join("") + `<p class="decode">${HELP}</p>`;
}

/* Puts the file on the page, only when it changed. */
export function hexview_show(root: HTMLElement, lines: readonly string[],
	rows: number): void
{
	const key = lines.join("\n");

	if (root.dataset.shown === key)
		return;
	root.dataset.shown = key;
	root.innerHTML = hexview_html(lines, rows);
}

/* What the line under the file says for this digit at this place. */
export function hexview_decode(digit: string, at: string): string
{
	const words = output_digit_words(digit);

	return words === "" ? HELP : `Cell ${at}: ${words}`;
}

/* Reads out the digit under the pointer, or the one that was touched. */
export function hexview_listen(root: HTMLElement): void
{
	const decode = (event: Event): void =>
	{
		const digit = (event.target as HTMLElement).closest<HTMLElement>(
			"[data-digit]");
		const line = root.querySelector(".decode");

		if (digit !== null && line !== null)
			line.textContent = hexview_decode(digit.dataset.digit ?? "",
				digit.dataset.at ?? "");
	};

	root.addEventListener("pointerover", decode);
	root.addEventListener("click", decode);
}
