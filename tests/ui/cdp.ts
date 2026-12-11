/*
** A small Chrome DevTools Protocol client for UI tests (TS-7): headless
** chromium, no Playwright. Taken from gnl_visualizer; here the browser draws
** WebGL in software, because the desk is a WebGL scene.
*/

import { spawn, spawnSync, type ChildProcess } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

type Target =
{
	type: string;
	webSocketDebuggerUrl: string;
};

type Pending =
{
	resolve: (value: unknown) => void;
	reject: (err: Error) => void;
};

export type CdpSession =
{
	readonly port: number;
	readonly proc: ChildProcess;
	navigate: (url: string) => Promise<void>;
	evaluate: <T = unknown>(expression: string) => Promise<T>;
	wait_for: (
		expression: string, timeout_ms?: number, desc?: string
	) => Promise<void>;
	click: (selector: string) => Promise<void>;
	fill: (selector: string, value: string) => Promise<void>;
	press: (key: string, shift?: boolean) => Promise<void>;
	drag: (from: readonly [number, number], to: readonly [number, number])
		=> Promise<void>;
	carry: (from: readonly [number, number], to: readonly [number, number])
		=> Promise<void>;
	let_go: (at: readonly [number, number]) => Promise<void>;
	touch_drag: (from: readonly [number, number],
		to: readonly [number, number]) => Promise<void>;
	pinch: (middle: readonly [number, number], from_px: number,
		to_px: number) => Promise<void>;
	capture_screenshot: () => Promise<Buffer>;
	set_device_metrics: (width: number, height: number) => Promise<void>;
	close: () => Promise<void>;
};

const KEY_CODES: Record<string, number> =
{
	ArrowLeft: 37,
	ArrowUp: 38,
	ArrowRight: 39,
	ArrowDown: 40,
	Enter: 13,
	Escape: 27,
	" ": 32,
};

const SHIFT_MODIFIER = 8;

function sleep(ms: number): Promise<void>
{
	return new Promise((resolve) => setTimeout(resolve, ms));
}

export function chromium_available(): boolean
{
	try
	{
		return spawnSync("chromium", ["--version"]).status === 0;
	}
	catch
	{
		return false;
	}
}

function wait_for_port(proc: ChildProcess): Promise<number>
{
	return new Promise<number>((resolve, reject) =>
	{
		let buf = "";
		const timer = setTimeout(() =>
		{
			proc.kill("SIGKILL");
			reject(new Error(`no DevTools port: ${buf}`));
		}, 10000);

		proc.stderr?.on("data", (chunk: Buffer) =>
		{
			buf += chunk.toString();
			const m = buf.match(/listening on ws:\/\/127\.0\.0\.1:(\d+)/);

			if (m)
			{
				clearTimeout(timer);
				resolve(Number(m[1]));
			}
		});
		proc.on("error", reject);
		proc.on("exit", (code) =>
		{
			clearTimeout(timer);
			reject(new Error(`chromium exited with code ${code}`));
		});
	});
}

export async function launch_cdp(): Promise<CdpSession>
{
	/* 1. a throw-away profile and the browser */
	const tmp_dir = fs.mkdtempSync(path.join(os.tmpdir(), "cdp-user-data-"));
	/* AMAZE_ANGLE names the graphics backend, to run the tests on the
	   machine's own graphics card (gl-egl, vulkan); the default draws in
	   software, the same on every machine */
	const angle = process.env.AMAZE_ANGLE ?? "swiftshader";
	const proc = spawn("chromium",
	[
		"--headless=new",
		"--disable-extensions",
		"--no-sandbox",
		`--use-angle=${angle}`,
		angle === "swiftshader" ? "--enable-unsafe-swiftshader"
			: "--ignore-gpu-blocklist",
		"--remote-debugging-port=0",
		`--user-data-dir=${tmp_dir}`,
		"about:blank",
	]);

	async function close(): Promise<void>
	{
		proc.kill("SIGKILL");
		await sleep(100);
		fs.rmSync(tmp_dir, { recursive: true, force: true });
	}

	try
	{
		/* 2. the page target */
		const port = await wait_for_port(proc);
		const res = await fetch(`http://127.0.0.1:${port}/json`);
		const targets = (await res.json()) as Target[];
		const page = targets.find((t) => t.type === "page");

		if (page === undefined)
			throw new Error("no page target in chromium");

		/* 3. the websocket */
		const ws = new WebSocket(page.webSocketDebuggerUrl);

		await new Promise<void>((resolve, reject) =>
		{
			const timer = setTimeout(
				() => reject(new Error("websocket timeout")), 10000);

			ws.addEventListener("open", () =>
			{
				clearTimeout(timer);
				resolve();
			});
			ws.addEventListener("error", () =>
			{
				clearTimeout(timer);
				reject(new Error("websocket error"));
			});
		});

		/* 4. request and reply matching */
		let next_id = 1;
		const pending = new Map<number, Pending>();

		ws.addEventListener("message", (event) =>
		{
			const data: unknown = JSON.parse(String(event.data));

			if (typeof data !== "object" || data === null || !("id" in data))
				return;
			const msg = data as { id: number; result?: unknown;
				error?: { message?: string } };
			const entry = pending.get(msg.id);

			if (entry === undefined)
				return;
			pending.delete(msg.id);
			if (msg.error)
				entry.reject(new Error(msg.error.message ?? "cdp error"));
			else
				entry.resolve(msg.result);
		});

		function send(
			method: string, params: Record<string, unknown> = {}
		): Promise<unknown>
		{
			return new Promise((resolve, reject) =>
			{
				const id = next_id++;

				pending.set(id, { resolve, reject });
				ws.send(JSON.stringify({ id, method, params }));
			});
		}

		/* 5. the helpers */
		async function evaluate<T = unknown>(expression: string): Promise<T>
		{
			const res = (await send("Runtime.evaluate",
			{
				expression,
				awaitPromise: true,
				returnByValue: true,
			})) as { result?: { value?: T };
				exceptionDetails?: { text?: string;
					exception?: { description?: string } } };

			if (res.exceptionDetails)
				throw new Error(res.exceptionDetails.exception?.description
					?? res.exceptionDetails.text ?? "evaluate threw");
			return res.result?.value as T;
		}

		async function navigate(url: string): Promise<void>
		{
			await send("Page.navigate", { url });
		}

		async function wait_for(
			expression: string, timeout_ms = 10000, desc = expression
		): Promise<void>
		{
			const start = Date.now();

			while (Date.now() - start < timeout_ms)
			{
				try
				{
					if (await evaluate(expression))
						return;
				}
				catch
				{
					await sleep(0);
				}
				await sleep(100);
			}
			throw new Error(`timeout ${timeout_ms}ms waiting for: ${desc}`);
		}

		async function click(selector: string): Promise<void>
		{
			const sel = JSON.stringify(selector);

			await evaluate(`(() =>
			{
				const el = document.querySelector(${sel});
				if (!el)
					throw new Error("no element to click: " + ${sel});
				el.click();
			})()`);
		}

		async function fill(selector: string, value: string): Promise<void>
		{
			const sel = JSON.stringify(selector);

			await evaluate(`(() =>
			{
				const el = document.querySelector(${sel});
				if (!el)
					throw new Error("no element to fill: " + ${sel});
				el.value = ${JSON.stringify(value)};
				el.dispatchEvent(new Event("input", { bubbles: true }));
				el.dispatchEvent(new Event("change", { bubbles: true }));
			})()`);
		}

		async function press(key: string, shift = false): Promise<void>
		{
			const base =
			{
				key,
				code: key,
				windowsVirtualKeyCode:
					KEY_CODES[key] ?? key.toUpperCase().charCodeAt(0),
				modifiers: shift ? SHIFT_MODIFIER : 0,
			};

			await send("Input.dispatchKeyEvent", { type: "keyDown", ...base });
			await send("Input.dispatchKeyEvent", { type: "keyUp", ...base });
		}

		const mouse = (type: string, x: number, y: number) =>
			send("Input.dispatchMouseEvent",
				{ type, x, y, button: "left", buttons: 1, clickCount: 1 });

		/* Half a mouse drag: press at `from` and move in steps to `to`,
		   keeping the button down. `let_go` ends it. */
		async function carry(from: readonly [number, number],
			to: readonly [number, number]): Promise<void>
		{
			await mouse("mousePressed", from[0], from[1]);
			for (let part = 1; part <= 6; part++)
				await mouse("mouseMoved",
					from[0] + ((to[0] - from[0]) * part) / 6,
					from[1] + ((to[1] - from[1]) * part) / 6);
		}

		async function let_go(at: readonly [number, number]): Promise<void>
		{
			await mouse("mouseReleased", at[0], at[1]);
		}

		/* A real mouse drag: press at `from`, move in steps, let go at `to`. */
		async function drag(from: readonly [number, number],
			to: readonly [number, number]): Promise<void>
		{
			await carry(from, to);
			await let_go(to);
		}

		/* The fingers that are on the glass, as one event. */
		function touch(type: string,
			points: readonly (readonly [number, number])[]): Promise<unknown>
		{
			return send("Input.dispatchTouchEvent",
			{
				type,
				touchPoints: points.map((point, id) => (
					{ x: Math.round(point[0]), y: Math.round(point[1]), id })),
			});
		}

		/* One finger: down at `from`, moved in steps, lifted at `to`. */
		async function touch_drag(from: readonly [number, number],
			to: readonly [number, number]): Promise<void>
		{
			await touch("touchStart", [from]);
			for (let part = 1; part <= 8; part++)
				await touch("touchMove", [[
					from[0] + ((to[0] - from[0]) * part) / 8,
					from[1] + ((to[1] - from[1]) * part) / 8]]);
			await touch("touchEnd", []);
		}

		/* Two fingers level with `middle`, each `from_px` to its side,
		   moved until each is `to_px` to its side, then lifted. */
		async function pinch(middle: readonly [number, number],
			from_px: number, to_px: number): Promise<void>
		{
			const pair = (apart: number): [number, number][] => [
				[middle[0] - apart, middle[1]], [middle[0] + apart, middle[1]]];

			await touch("touchStart", pair(from_px));
			for (let part = 1; part <= 8; part++)
				await touch("touchMove",
					pair(from_px + ((to_px - from_px) * part) / 8));
			await touch("touchEnd", []);
		}

		async function capture_screenshot(): Promise<Buffer>
		{
			const res = (await send("Page.captureScreenshot",
				{ format: "png" })) as { data: string };

			return Buffer.from(res.data, "base64");
		}

		async function set_device_metrics(
			width: number, height: number
		): Promise<void>
		{
			await send("Emulation.setDeviceMetricsOverride",
				{ width, height, deviceScaleFactor: 1, mobile: false });
		}

		return {
			port, proc, navigate, evaluate, wait_for, click, fill, press,
			drag, carry, let_go, touch_drag, pinch, capture_screenshot,
			set_device_metrics,
			close: async () =>
			{
				ws.close();
				await close();
			},
		};
	}
	catch (err)
	{
		await close();
		throw err;
	}
}
