/* tools/window.ts: shows the served page in a window.
   A Chromium --app window when this machine has that browser, because it
   is the browser the page is tested in. Otherwise whatever opens a link
   here. With neither, the visitor opens the address by hand. */

import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
import { delimiter, isAbsolute, join } from "node:path";

/* what is known of this machine, so the choice can be tested without it */
export type t_window_host =
{
	readonly platform: string;
	/* false when there is no screen to put a window on */
	readonly has_screen: boolean;
	/* is this program here? a name on the PATH, or a whole path */
	readonly has: (program: string) => boolean;
};

/* browsers that can show a page as a window of its own, best first */
const APP_BROWSERS: Readonly<Record<string, readonly string[]>> =
{
	linux: ["chromium", "chromium-browser", "google-chrome-stable",
		"google-chrome"],
	darwin: ["/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
		"/Applications/Chromium.app/Contents/MacOS/Chromium"],
};

/* the program that opens a link in the visitor's own browser */
const LINK_OPENERS: Readonly<Record<string, string>> =
{
	linux: "xdg-open",
	darwin: "open",
};

/* The command that shows `url` on this machine, or null when it has no
   way to. */
export function window_command(host: t_window_host, url: string):
	readonly string[] | null
{
	const browser = (APP_BROWSERS[host.platform] ?? [])
		.find((program) => host.has(program));
	const opener = LINK_OPENERS[host.platform];

	if (!host.has_screen)
		return null;
	if (browser !== undefined)
		return [browser, `--app=${url}`];
	if (opener !== undefined && host.has(opener))
		return [opener, url];
	return null;
}

function program_is_here(program: string): boolean
{
	if (isAbsolute(program))
		return existsSync(program);
	return (process.env.PATH ?? "").split(delimiter).some((folder) =>
		folder !== "" && existsSync(join(folder, program)));
}

/* Shows the page. False when this machine has no way to. The window is
   not tied to this program: stopping the server leaves it open. */
export function window_open(url: string): boolean
{
	const command = window_command(
	{
		platform: process.platform,
		has_screen: process.platform !== "linux"
			|| (process.env.DISPLAY ?? "") !== ""
			|| (process.env.WAYLAND_DISPLAY ?? "") !== "",
		has: program_is_here,
	}, url);

	if (command === null)
		return false;
	const child = spawn(command[0], command.slice(1),
		{ detached: true, stdio: "ignore" });

	/* a browser that fails to start is not worth stopping the server for */
	child.on("error", () => {});
	child.unref();
	return true;
}
