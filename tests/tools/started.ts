/* tests/tools/started.ts: what the tests of the tools share: a program
   that is started and watched, and a browser that only writes down how it
   was called. */

import { spawn, type ChildProcess } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

export type t_started =
{
	readonly child: ChildProcess;
	/* everything it has said so far, on either stream */
	readonly said: () => string;
	/* its exit code, once it has ended */
	readonly ended: Promise<number | null>;
};

export function start(command: string, args: readonly string[],
	options: { cwd: string; env?: NodeJS.ProcessEnv }): t_started
{
	const child = spawn(command, args, { ...options, stdio: "pipe" });
	let said = "";

	child.stdout.on("data", (chunk: Buffer) => { said += chunk; });
	child.stderr.on("data", (chunk: Buffer) => { said += chunk; });
	return {
		child,
		said: () => said,
		ended: new Promise((done) => child.on("close", done)),
	};
}

/* Waits until what the program said matches, and gives the match. */
export async function wait_said(started: t_started, shape: RegExp,
	within_ms = 20000): Promise<RegExpMatchArray>
{
	const until = Date.now() + within_ms;

	while (Date.now() < until)
	{
		const found = started.said().match(shape);

		if (found !== null)
			return found;
		await new Promise((done) => setTimeout(done, 25));
	}
	throw new Error(`never said ${shape}; it said:\n${started.said()}`);
}

/* Puts a stand-in `chromium` in a folder: it writes its arguments to
   `calls` and ends. The folder goes first on the PATH. */
export function fake_browser(folder: string): string
{
	const calls = path.join(folder, "calls");

	fs.writeFileSync(path.join(folder, "chromium"),
		`#!/bin/sh\necho "$@" >> "${calls}"\n`, { mode: 0o755 });
	return calls;
}

export async function wait_file(file: string, within_ms = 5000):
	Promise<string>
{
	const until = Date.now() + within_ms;

	while (Date.now() < until)
	{
		if (fs.existsSync(file) && fs.readFileSync(file, "utf8") !== "")
			return fs.readFileSync(file, "utf8");
		await new Promise((done) => setTimeout(done, 25));
	}
	throw new Error(`${file} was never written`);
}
