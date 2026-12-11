/* tools/build_ui.ts: builds the page into dist/: the bundled script, the
   HTML, the style sheet and the fonts. Exits 1 when the build fails. */

import { build } from "esbuild";
import { cpSync, mkdirSync, rmSync } from "node:fs";
import { join } from "node:path";

async function build_ui(): Promise<number>
{
	const root = join(import.meta.dirname, "..");
	const dist = join(root, "dist");

	/* 1. start from nothing, so dist/ never keeps a stale file */
	rmSync(dist, { recursive: true, force: true });
	mkdirSync(dist, { recursive: true });
	/* 2. bundle the script */
	try
	{
		await build(
		{
			absWorkingDir: root,
			entryPoints: ["ui/main.ts"],
			bundle: true,
			format: "esm",
			target: "es2022",
			minify: true,
			sourcemap: true,
			outfile: "dist/ui.js",
			logLevel: "warning",
		});
	}
	catch
	{
		/* esbuild already printed its messages */
		return 1;
	}
	/* 3. copy what needs no building */
	cpSync(join(root, "ui/index.html"), join(dist, "index.html"));
	cpSync(join(root, "ui/styles/desk.css"), join(dist, "desk.css"));
	cpSync(join(root, "ui/fonts"), join(dist, "fonts"), { recursive: true });
	return 0;
}

process.exit(await build_ui());
