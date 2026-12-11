/* tools/serve.ts: serves dist/ on this machine only.
   Usage: node tools/serve.ts [port] [--open]
   No port: 4242, or a free one when 4242 is taken. 0: a free one.
   --open: shows the page in a window once it is served. */

import { createServer, type Server } from "node:http";
import { readFile } from "node:fs/promises";
import { extname, join, normalize, sep } from "node:path";
import { window_open } from "./window.ts";

const PORT_USUAL = 4242;
const PORT_MAX = 65535;

const TYPES: Readonly<Record<string, string>> =
{
	".html": "text/html; charset=utf-8",
	".js": "text/javascript; charset=utf-8",
	".css": "text/css; charset=utf-8",
	".map": "application/json",
	".md": "text/markdown; charset=utf-8",
	".woff2": "font/woff2",
};

type t_asked =
{
	/* null: the usual port, or any free one when it is taken */
	readonly port: number | null;
	readonly open: boolean;
};

function refuse(words: string): never
{
	console.error(`amazerithm: ${words}`);
	process.exit(1);
}

/* Reads the arguments. Anything that is not understood is refused. */
function asked(args: readonly string[]): t_asked
{
	let port: number | null = null;
	let open = false;

	for (const arg of args)
	{
		if (arg === "--open")
			open = true;
		else if (/^\d{1,5}$/.test(arg) && Number(arg) <= PORT_MAX)
			port = Number(arg);
		else
			refuse(`"${arg}" is not a port.`
				+ ` Give a number from 0 to ${PORT_MAX}, or nothing.`);
	}
	return { port, open };
}

function page_server(): Server
{
	const root = join(import.meta.dirname, "..", "dist") + sep;

	return createServer(async (request, response) =>
	{
		let path = decodeURIComponent(
			new URL(request.url ?? "/", "http://x").pathname);
		let file: string;

		/* 1. a folder means its index; nothing outside dist/ is served */
		if (path.endsWith("/"))
			path += "index.html";
		file = normalize(join(root, path));
		if (!file.startsWith(root))
		{
			response.writeHead(403).end();
			return;
		}
		/* 2. the file, or not found */
		try
		{
			const body = await readFile(file);

			response.writeHead(200,
			{
				"content-type": TYPES[extname(file)]
					?? "application/octet-stream",
				"cache-control": "no-store",
			}).end(body);
		}
		catch
		{
			response.writeHead(404).end("not found");
		}
	});
}

function serve(wanted: t_asked): void
{
	const server = page_server();
	const first = wanted.port ?? PORT_USUAL;

	/* 1. a taken port: a named one is refused, the usual one gives way */
	server.once("error", (error: NodeJS.ErrnoException) =>
	{
		if (error.code !== "EADDRINUSE")
			refuse(`The page cannot be served: ${error.message}`);
		if (wanted.port !== null)
			refuse(`Port ${first} is taken. Give another one, or none.`);
		console.log(`Port ${first} is taken: using a free one.`);
		server.listen(0, "127.0.0.1");
	});
	/* 2. say where the page is, and show it when asked to */
	server.on("listening", () =>
	{
		const address = server.address();
		const bound = typeof address === "object" && address !== null
			? address.port : first;
		const url = `http://127.0.0.1:${bound}/`;

		console.log(`amazerithm on ${url}`);
		if (wanted.open && !window_open(url))
			console.log("Open that address in a browser.");
		console.log("Ctrl-C stops it.");
	});
	server.listen(first, "127.0.0.1");
}

serve(asked(process.argv.slice(2)));
