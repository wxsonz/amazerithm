/* tools/serve.ts: the port it takes, what it refuses, the window it opens. */

import { after, test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { createServer, type Server } from "node:http";
import os from "node:os";
import path from "node:path";
import { fake_browser, start, wait_file, wait_said, type t_started }
	from "./started.ts";

const REPO = path.resolve(import.meta.dirname, "..", "..");
const PORT_USUAL = 4242;
const skip = process.platform === "win32";
const running: t_started[] = [];
const holders: Server[] = [];
const folders: string[] = [];

function serve(args: readonly string[], env?: NodeJS.ProcessEnv): t_started
{
	const started = start("node", ["tools/serve.ts", ...args],
		{ cwd: REPO, env: env ?? process.env });

	running.push(started);
	return started;
}

/* Holds a port for the length of the tests. False when the port was
   taken already, which suits a test that needs it taken. */
function hold(port: number): Promise<number | false>
{
	return new Promise((done) =>
	{
		const holder = createServer();

		holder.once("error", () => done(false));
		holder.listen(port, "127.0.0.1", () =>
		{
			const address = holder.address();

			holders.push(holder);
			done(typeof address === "object" && address !== null
				? address.port : port);
		});
	});
}

after(() =>
{
	running.forEach((one) => one.child.kill());
	holders.forEach((one) => one.close());
	folders.forEach((one) =>
		fs.rmSync(one, { recursive: true, force: true }));
});

test("the usual port, when taken, gives way to a free one", { skip },
	async () =>
{
	await hold(PORT_USUAL);
	const started = serve([]);
	const found = await wait_said(started, /amazerithm on (http:\S+:(\d+)\/)/);
	const answer = await fetch(found[1]);

	assert.match(started.said(), /Port 4242 is taken: using a free one\./);
	assert.notEqual(Number(found[2]), PORT_USUAL);
	assert.ok(answer.status === 200 || answer.status === 404);
	await wait_said(started, /Ctrl-C stops it\./);
});

test("a port that was asked for and is taken is refused in words",
	{ skip }, async () =>
{
	const port = await hold(0);
	const started = serve([String(port)]);

	assert.equal(await started.ended, 1);
	assert.match(started.said(),
		new RegExp(`Port ${port} is taken\\. Give another one, or none\\.`));
});

test("what is not a port is refused in words", { skip }, async () =>
{
	for (const wrong of ["abc", "70000", "--window"])
	{
		const started = serve([wrong]);

		assert.equal(await started.ended, 1);
		assert.ok(started.said().includes(`"${wrong}" is not a port.`));
	}
});

test("--open shows the served address in a window", { skip }, async () =>
{
	const folder = fs.mkdtempSync(path.join(os.tmpdir(), "amaze-serve-"));
	const calls = fake_browser(folder);
	const started = serve(["0", "--open"],
	{
		...process.env,
		PATH: `${folder}${path.delimiter}${process.env.PATH}`,
		DISPLAY: ":0",
	});
	const found = await wait_said(started, /amazerithm on (http:\S+)/);

	folders.push(folder);
	assert.equal((await wait_file(calls)).trim(), `--app=${found[1]}`);
});

test("--open with no screen says to open the address by hand", { skip },
	async () =>
{
	const env = { ...process.env };

	delete env.DISPLAY;
	delete env.WAYLAND_DISPLAY;
	const started = serve(["0", "--open"], env);

	if (process.platform !== "linux")
		return;
	await wait_said(started, /Open that address in a browser\./);
});
