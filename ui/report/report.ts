/* ui/report/report.ts: what was found in a visitor's own code, part by
   part, in words: what it looks like, how sure that is, where it shows,
   and a button that loads the matching card. */

import type { t_finding } from "#core/detect";
import { catalog_card } from "#catalog";

/* What each part is called, and what to say when nothing was found. */
const PARTS: Readonly<Record<string, readonly [title: string, none: string]>> =
{
	draw: ["Drawing the maze", "No method was recognised, by its shape or by"
		+ " its name."],
	solve: ["Finding the path", "No method was recognised, by its shape or"
		+ " by its name."],
	loops: ["Loops, for PERFECT=False", "Nothing found that opens more walls"
		+ " after the maze is drawn."],
	the42: ["The 42", "No function named for it. It may be there under"
		+ " another name."],
	output: ["The output file", "Nothing found that writes hex digits."],
	seed: ["The seed", "No seed found. The subject wants a maze that can be"
		+ " drawn again from a seed."],
};

/* How sure a finding is, as the visitor reads it. */
const GRADES: Readonly<Record<string, string>> =
{
	both: "The shape of the code and its name agree.",
	shape: "Going by the shape of the code.",
	name: "Going by the name alone: the shape did not tell.",
	there: "",
	none: "",
};

function escape(text: string): string
{
	return text.replace(/[&<>"]/g, (char) => `&#${char.charCodeAt(0)};`);
}

/* The headline of one finding. */
export function report_headline(finding: t_finding): string
{
	const card = catalog_card(finding.card_id);

	if (finding.grade === "none")
		return "Not found";
	if (finding.grade === "there" || card === null)
		return "Found";
	return `Looks like ${card.name}`;
}

function finding_html(finding: t_finding): string
{
	const [title, none] = PARTS[finding.part] ?? [finding.part, ""];
	const card = catalog_card(finding.card_id);
	const evidence = finding.evidence.map((one) =>
		`<li><b>${escape(one.file)} line ${one.line}</b> `
		+ `${escape(one.words)}</li>`).join("");

	return `<section data-part="${finding.part}"`
		+ ` data-grade="${finding.grade}"><h3>${title}</h3>`
		+ `<p class="headline">${report_headline(finding)}</p>`
		+ `<p class="grade">${finding.grade === "none" ? none
			: GRADES[finding.grade] ?? ""}</p>`
		+ (evidence === "" ? "" : `<ul>${evidence}</ul>`)
		+ (card === null || finding.grade === "there" ? ""
			: `<button type="button" data-load="${card.id}">Load `
			+ `${card.name}</button>`)
		+ `</section>`;
}

/* The whole report as HTML. */
export function report_html(findings: readonly t_finding[]): string
{
	return findings.map(finding_html).join("")
		+ `<p class="caution">This is a guess from the shape of the code. It`
		+ ` can be wrong, most of all where it goes by a name alone.</p>`;
}

/* Tells `on_load` the card whose button was pressed in the report. */
export function report_listen(root: HTMLElement,
	on_load: (card_id: string) => void): void
{
	root.addEventListener("click", (event) =>
	{
		const button = (event.target as HTMLElement).closest<HTMLElement>(
			"[data-load]");

		if (button !== null)
			on_load(button.dataset.load ?? "");
	});
}
