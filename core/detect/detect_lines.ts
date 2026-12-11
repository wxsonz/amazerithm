/* core/detect/detect_lines.ts: reads Python source as lines of bare code
   (comments gone, strings emptied) and cuts it into its functions. Only as
   much of the language is understood as that takes. */

export type t_detect_file =
{
	readonly name: string;
	readonly text: string;
};

export type t_code_line =
{
	/* 1 for the first line of the file */
	readonly line: number;
	readonly text: string;
	/* columns of white space before the code; -1 for a line with no code */
	readonly indent: number;
};

/* One function, or the code of a file that is in no function (name ""). */
export type t_block =
{
	readonly file: string;
	readonly name: string;
	/* the line of its `def`; 1 for the code in no function */
	readonly line: number;
	/* the file, the class and the function, as one string to look for
	   names in */
	readonly names: string;
	readonly lines: readonly t_code_line[];
};

const TAB_COLUMNS = 4;

/* The text with every comment taken out and every string left as two
   quotes, line for line. */
function code_only(text: string): string
{
	let out = "";
	/* the quote that opened the string we are in, "" when in code */
	let quote = "";

	for (let at = 0; at < text.length; at++)
	{
		const three = text.slice(at, at + 3);

		if (quote === "" && text[at] === "#")
		{
			while (at + 1 < text.length && text[at + 1] !== "\n")
				at++;
		}
		else if (quote === "" && (text[at] === "\"" || text[at] === "'"))
		{
			quote = three === text[at].repeat(3) ? three : text[at];
			at += quote.length - 1;
			out += "\"";
		}
		else if (quote === "")
			out += text[at];
		else if (text[at] === "\\")
			at++;
		else if (text.startsWith(quote, at)
			|| (quote.length === 1 && text[at] === "\n"))
		{
			out += text[at] === "\n" ? "\"\n" : "\"";
			at += text[at] === "\n" ? 0 : quote.length - 1;
			quote = "";
		}
		else if (text[at] === "\n")
			out += "\n";
	}
	return out;
}

function indent_of(text: string): number
{
	let columns = 0;

	for (const char of text)
	{
		if (char === " ")
			columns++;
		else if (char === "\t")
			columns += TAB_COLUMNS;
		else
			return columns;
	}
	return -1;
}

export function detect_code_lines(text: string): t_code_line[]
{
	return code_only(text.replace(/\r/g, "")).split("\n").map(
		(line, at) => ({ line: at + 1, text: line.trim(),
			indent: indent_of(line) }));
}

/* The lines under the `def` or `class` at `head`: all that are indented
   deeper, up to the first line of code that is not. */
function body_of(lines: readonly t_code_line[], head: number): t_code_line[]
{
	const body: t_code_line[] = [];

	for (let at = head + 1; at < lines.length; at++)
	{
		if (lines[at].indent === -1)
			continue;
		if (lines[at].indent <= lines[head].indent)
			break;
		body.push(lines[at]);
	}
	return body;
}

/* Every function of a file as a block, and one more for the code that is
   in no function. */
export function detect_blocks(file: t_detect_file): t_block[]
{
	const lines = detect_code_lines(file.text);
	const blocks: t_block[] = [];
	const in_def = new Set<number>();
	/* the classes we are inside, with the indent of each */
	const classes: (readonly [indent: number, name: string])[] = [];

	lines.forEach((line, at) =>
	{
		const head = /^(?:async\s+)?(def|class)\s+(\w+)/.exec(line.text);

		if (line.indent === -1)
			return;
		while (classes.length > 0 && classes.at(-1)![0] >= line.indent)
			classes.pop();
		if (head?.[1] === "class")
			classes.push([line.indent, head[2]]);
		if (head?.[1] !== "def")
			return;
		const body = body_of(lines, at);

		for (const inner of body)
			in_def.add(inner.line);
		in_def.add(line.line);
		blocks.push({
			file: file.name, name: head[2], line: line.line, lines: body,
			names: [file.name, ...classes.map((one) => one[1]), head[2]]
				.join(" ").toLowerCase(),
		});
	});
	blocks.push({
		file: file.name, name: "", line: 1, names: file.name.toLowerCase(),
		lines: lines.filter((line) => line.indent !== -1
			&& !in_def.has(line.line)),
	});
	return blocks;
}
