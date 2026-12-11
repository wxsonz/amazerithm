/* tools/window.ts: which command shows the page on which machine. */

import { test } from "node:test";
import assert from "node:assert/strict";
import { window_command, type t_window_host } from "../../tools/window.ts";

const URL = "http://127.0.0.1:4242/";
const CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";

function host(platform: string, programs: readonly string[],
	has_screen = true): t_window_host
{
	return { platform, has_screen, has: (one) => programs.includes(one) };
}

test("a machine with Chromium shows the page as a window of its own", () =>
{
	assert.deepEqual(
		window_command(host("linux", ["xdg-open", "chromium"]), URL),
		["chromium", `--app=${URL}`]);
	assert.deepEqual(
		window_command(host("linux", ["google-chrome", "xdg-open"]), URL),
		["google-chrome", `--app=${URL}`]);
	assert.deepEqual(window_command(host("darwin", [CHROME, "open"]), URL),
		[CHROME, `--app=${URL}`]);
});

test("without Chromium the visitor's own browser opens the address", () =>
{
	assert.deepEqual(window_command(host("linux", ["xdg-open"]), URL),
		["xdg-open", URL]);
	assert.deepEqual(window_command(host("darwin", ["open"]), URL),
		["open", URL]);
});

test("no screen, no opener or an unknown system: nothing is run", () =>
{
	assert.equal(
		window_command(host("linux", ["chromium", "xdg-open"], false), URL),
		null);
	assert.equal(window_command(host("linux", []), URL), null);
	assert.equal(window_command(host("win32", ["chromium"]), URL), null);
});
