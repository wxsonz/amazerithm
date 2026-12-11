/* ./amazerithm: one command from a fresh copy to the page in a window. */

import { after, test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fake_browser, start, wait_file, wait_said, type t_started }
	from "./started.ts";

const REPO = path.resolve(import.meta.dirname, "..", "..");
const skip = process.platform === "win32"
	|| !fs.existsSync(path.join(REPO, "node_modules", "esbuild"));
/* A fresh copy holds no built page and none of the hidden folders. The
   build tools are copied too, with their dates, so the test fetches
   nothing. They are never linked: the launcher may run `npm ci`, which
   empties the folder it is given. */
function is_left_out(name: string): boolean
{
	return name === "dist" || name.startsWith(".");
}
/* the programs the launcher calls when it has to fetch Node */
const FETCH_NEEDS = ["sh", "uname", "dirname", "mkdir", "rm", "cut"];
const running: t_started[] = [];
const folders: string[] = [];

function temp_folder(): string
{
	const folder = fs.mkdtempSync(path.join(os.tmpdir(), "amaze-start-"));

	folders.push(folder);
	return folder;
}

function where_is(program: string): string
{
	const found = (process.env.PATH ?? "").split(path.delimiter)
		.map((folder) => path.join(folder, program))
		.find((file) => fs.existsSync(file));

	assert.ok(found !== undefined, `${program} is not on this machine`);
	return found;
}

after(() =>
{
	running.forEach((one) => one.child.kill());
	folders.forEach((one) =>
		fs.rmSync(one, { recursive: true, force: true }));
});

test("from a fresh copy, one command builds the page, serves it and"
	+ " shows it", { skip }, async () =>
{
	const copy = temp_folder();
	const bin = temp_folder();
	const calls = fake_browser(bin);

	/* 1. a copy as a clone gives it, with the build tools already there */
	for (const name of fs.readdirSync(REPO))
		if (!is_left_out(name))
			fs.cpSync(path.join(REPO, name), path.join(copy, name),
			{
				recursive: true, preserveTimestamps: true,
				verbatimSymlinks: true,
			});
	/* 2. started from somewhere else, as a program on the PATH would be */
	const started = start(path.join(copy, "amazerithm"), ["0"],
	{
		cwd: os.tmpdir(),
		env: {
			...process.env,
			PATH: `${bin}${path.delimiter}${process.env.PATH}`,
			DISPLAY: ":0",
		},
	});

	running.push(started);
	const found = await wait_said(started, /amazerithm on (http:\S+)/, 60000);
	const page = await fetch(found[1]);

	/* 3. the page is built, served and shown, with nothing fetched */
	assert.doesNotMatch(started.said(), /Fetching/);
	assert.equal(page.status, 200);
	assert.match(await page.text(), /<title>Amazerithm<\/title>/);
	assert.ok(fs.existsSync(path.join(copy, "dist", "ui.js")));
	assert.equal((await wait_file(calls)).trim(), `--app=${found[1]}`);
});

test("on a machine without Node, a download that is not the expected"
	+ " file is thrown away", { skip }, async () =>
{
	const copy = temp_folder();
	const bin = temp_folder();

	/* 1. a machine with no node, and a curl that brings something else */
	fs.cpSync(path.join(REPO, "amazerithm"), path.join(copy, "amazerithm"));
	for (const program of FETCH_NEEDS)
		fs.symlinkSync(where_is(program), path.join(bin, program));
	for (const program of ["sha256sum", "shasum"])
	{
		const found = (process.env.PATH ?? "").split(path.delimiter)
			.map((folder) => path.join(folder, program))
			.find((file) => fs.existsSync(file));

		if (found !== undefined)
			fs.symlinkSync(found, path.join(bin, program));
	}
	fs.writeFileSync(path.join(bin, "curl"), `#!/bin/sh
while [ "$#" -gt 1 ]
do
	[ "$1" = "-o" ] && echo "not node" > "$2"
	shift
done
`, { mode: 0o755 });
	const started = start(path.join(bin, "sh"),
		[path.join(copy, "amazerithm")],
		{ cwd: copy, env: { PATH: bin } });

	running.push(started);
	/* 2. it says what it fetches, refuses it, and keeps nothing of it */
	assert.equal(await started.ended, 1);
	assert.match(started.said(), /Fetching a private copy into \.tools\//);
	assert.match(started.said(),
		/not the Node that was expected, so it was thrown away/);
	assert.deepEqual(fs.readdirSync(path.join(copy, ".tools")), []);
});
