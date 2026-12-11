/*
** UI smoke test (TS-7): the built page in headless chromium, used the way a
** visitor uses it. Set AMAZE_SHOTS=<dir> to save a screenshot per test.
*/

import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { spawn, type ChildProcess } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { chromium_available, launch_cdp, type CdpSession } from "./cdp.ts";

const REPO = path.resolve(import.meta.dirname, "..", "..");
const SHOT_DIR = process.env.AMAZE_SHOTS ?? "";
const skip = !chromium_available() || !fs.existsSync(
	path.join(REPO, "dist", "index.html"));

let server: ChildProcess | undefined;
let cdp: CdpSession | undefined;
let base_url = "";

function start_server(): Promise<string>
{
	return new Promise((resolve, reject) =>
	{
		const child = spawn("node", ["tools/serve.ts", "0"], { cwd: REPO });
		const timer = setTimeout(
			() => reject(new Error("server did not start")), 15000);

		server = child;
		child.stdout.on("data", (chunk: Buffer) =>
		{
			const m = chunk.toString().match(/on (http:\/\/\S+)/);

			if (m)
			{
				clearTimeout(timer);
				resolve(m[1]);
			}
		});
	});
}

async function shot(name: string): Promise<void>
{
	if (SHOT_DIR !== "" && cdp !== undefined)
		fs.writeFileSync(path.join(SHOT_DIR, `${name}.png`),
			await cdp.capture_screenshot());
}

/* The middle of an element, in page pixels. */
async function middle(selector: string): Promise<readonly [number, number]>
{
	return cdp!.evaluate<[number, number]>(`(() =>
	{
		const box = document.querySelector(${JSON.stringify(selector)})
			.getBoundingClientRect();
		return [box.left + box.width / 2, box.top + box.height / 2];
	})()`);
}

/* A point of the page on map `at` of the picture. One map is in the
   middle of what the words leave free; of several, each has its number
   over its far corner. */
function on_map(at: number): Promise<[number, number]>
{
	return cdp!.evaluate<[number, number]>(`(() =>
	{
		const tag = document.querySelector('#tags [data-pick="${at}"]');
		const box = document.querySelector("#picture")
			.getBoundingClientRect();
		const left = parseFloat(document.querySelector("#screen").style
			.getPropertyValue("--left")) || 0;
		const corner = tag?.getBoundingClientRect();

		if (corner === undefined)
			return [box.left + left + (box.width - left) / 2,
				box.top + box.height * 0.55];
		return [corner.left + corner.width / 2, corner.bottom + 70];
	})()`);
}

/* A point of the picture that is on no map: far away, at its top. */
function beside_maps(): Promise<[number, number]>
{
	return cdp!.evaluate<[number, number]>(`(() =>
	{
		const box = document.querySelector("#picture")
			.getBoundingClientRect();
		const left = parseFloat(document.querySelector("#screen").style
			.getPropertyValue("--left")) || 0;

		return [box.left + left + (box.width - left) / 2, box.top + 14];
	})()`);
}

function text(selector: string): Promise<string>
{
	return cdp!.evaluate<string>(
		`document.querySelector(${JSON.stringify(selector)}).textContent`);
}

/* Lets the page draw two frames, so what was asked for has been shown. */
function frames(): Promise<void>
{
	return cdp!.evaluate(`new Promise((done) => requestAnimationFrame(
		() => requestAnimationFrame(() => done(1))))`);
}

/* Lets a carried card go, and waits until the click a browser may send
   after a drag can no longer be taken for the next click. */
async function let_go(at: readonly [number, number]): Promise<void>
{
	await cdp!.let_go(at);
	await new Promise((done) => setTimeout(done, 60));
}

function pressed(card_id: string): Promise<boolean>
{
	return cdp!.evaluate<boolean>(`document.querySelector(
		'[data-card="${card_id}"]').getAttribute("aria-pressed") === "true"`);
}

before(async () =>
{
	if (skip)
		return;
	base_url = await start_server();
	cdp = await launch_cdp();
	await cdp.set_device_metrics(1400, 900);
	await cdp.navigate(base_url);
	await cdp.wait_for(`document.querySelector("[data-card]") !== null`);
});

after(async () =>
{
	await cdp?.close();
	server?.kill();
});

test("a first visit is welcomed, and the box can turn the hints off",
	{ skip }, async () =>
{
	await cdp!.wait_for(`document.querySelector("#welcome").open`);
	assert.match(await text("#welcome"), /Load a map/);
	await shot("1-welcome");
	await cdp!.click(`#welcome button[value="on"]`);
	await cdp!.wait_for(`!document.querySelector("#welcome").open
		&& localStorage.getItem("amazerithm.hints") === "on"`);
});

test("an empty screen asks for a map and refuses a bot in words",
	{ skip }, async () =>
{
	assert.match(await text("#hint"), /^Load a map/);
	assert.ok(await cdp!.evaluate(`document.querySelector(
		'[data-tray="map"]').classList.contains("wanted")`));
	await shot("2-empty");
	await cdp!.click(`[data-card="bot.breadth"]`);
	await cdp!.wait_for(`document.querySelector("#hint").textContent
		.startsWith("Load a map first")`);
	assert.equal(await pressed("bot.breadth"), false);
});

test("reader B4, B6: the ? of a card tells about it without loading it,"
	+ " and its Load button loads it; in a low window its words keep"
	+ " their room and the card scrolls", { skip }, async () =>
{
	/* every line of the reader keeps its own height: none is squeezed
	   under the next when the window is too low for the card */
	const squeezed = `[...document.querySelectorAll("#reader > *")]
		.filter((one) => one.scrollHeight > one.clientHeight + 1)
		.map((one) => one.className)`;

	await cdp!.click(`[data-about="bot.astar"]`);
	await cdp!.wait_for(`document.querySelector("#reader h2").textContent
		=== "A*"`);
	await cdp!.set_device_metrics(1280, 640);
	await frames();
	assert.deepEqual(await cdp!.evaluate<string[]>(squeezed), []);
	assert.equal(await cdp!.evaluate(`(() =>
	{
		const reader = document.querySelector("#reader");
		return reader.scrollHeight > reader.clientHeight;
	})()`), true);
	await cdp!.set_device_metrics(1400, 900);
	await frames();
	await cdp!.click(`[data-about="map.prim"]`);
	await cdp!.wait_for(`document.querySelector("#reader h2").textContent
		=== "Prim"`);
	assert.match(await text("#reader"), /Fits the subject/);
	assert.equal(await pressed("map.prim"), false);
	assert.equal(await cdp!.evaluate(
		`document.querySelector("#seed").disabled`), true);
	/* the arrows go through the whole catalog */
	await cdp!.click(`#reader [data-turn="-1"]`);
	await cdp!.wait_for(`document.querySelector("#reader h2").textContent
		=== "Recursive backtracker"`);
	assert.equal(await text("#reader [data-play]"), "Load");
});

test("B3, drawer B11: a clicked map card is drawn and is greyed out on the"
	+ " rack; the screen is a live WebGL scene",
	{ skip }, async () =>
{
	await cdp!.click(`#reader [data-play="map.backtracker"]`);
	await cdp!.wait_for(`document.querySelector('[data-card="map.backtracker"]')
		.getAttribute("aria-pressed") === "true"`);
	assert.equal(await text("#reader [data-play]"), "Eject");
	/* the card is on the screen: its place on the rack is greyed out */
	await cdp!.wait_for(`document.querySelector(".card-fly") === null`);
	assert.equal(await cdp!.evaluate(`getComputedStyle(document.querySelector(
		'[data-card="map.backtracker"]')).opacity`), "0.45");
	assert.equal(await text("#legend h3 span"), "Recursive backtracker");
	assert.match(await text("#hint"), /Load a bot to solve it/);
	assert.equal(await text("#transport .where b"), "Drawing the map");
	assert.equal(await cdp!.evaluate(
		`document.querySelector("#no-webgl").hidden`), true);
	await shot("3-drawing");
	await cdp!.wait_for(`document.querySelector("#hint").textContent
		=== "Now load a bot to solve it."`, 20000);
	assert.equal(await text("#transport .where b"), "Map drawn");
	await shot("4-drawn");
});

test("B4, drawer B12: a card dragged onto the screen is played once;"
	+ " dropped back on the rack it is not; a click a moment after a drag"
	+ " is a new play", { skip }, async () =>
{
	const card = await middle(`[data-card="bot.breadth"]`);
	const desk = await on_map(0);

	await cdp!.drag(card, [card[0] + 40, card[1] + 5]);
	await frames();
	assert.equal(await pressed("bot.breadth"), false);
	assert.equal(await cdp!.evaluate(
		`document.querySelectorAll("#legend .race li").length`), 0);
	await cdp!.carry(card, desk);
	await let_go(desk);
	await cdp!.wait_for(
		`document.querySelectorAll("#legend .race li").length === 1
		&& document.querySelector("#hint").textContent.includes("second bot")`);
	assert.equal(await pressed("bot.breadth"), true);
	/* the drag is over: the next click on the card is a play of its own */
	await cdp!.click(`[data-card="bot.breadth"]`);
	await cdp!.wait_for(
		`document.querySelectorAll("#legend .race li").length === 0`);
	await cdp!.click(`[data-card="bot.breadth"]`);
	await cdp!.wait_for(
		`document.querySelectorAll("#legend .race li").length === 1`);
});

test("drawer B10, B13: a dragged card leaves its place and stays in the"
	+ " hand, held where it was taken; let go over the rack it comes home;"
	+ " a card going in or out is seen flying; a card that came home is"
	+ " taken from where it lies", { skip }, async () =>
{
	const card = await middle(`[data-card="bot.flood"]`);
	const desk = await on_map(0);
	const held: [number, number] = [card[0] + 60, card[1] - 30];
	const ghost_middle = `(() =>
	{
		const box = document.querySelector(".card-ghost")
			.getBoundingClientRect();
		return [box.left + box.width / 2, box.top + box.height / 2];
	})()`;
	const away = `document.querySelector('[data-card="bot.flood"]')
		.classList.contains("away")`;

	/* 1. in the hand: the place on the rack is empty, and the card is under
	   the pointer by the point it was taken by (its middle) */
	await cdp!.carry(card, held);
	await frames();
	assert.equal(await cdp!.evaluate(away), true);
	const at = await cdp!.evaluate<[number, number]>(ghost_middle);

	assert.ok(Math.hypot(at[0] - held[0], at[1] - held[1]) < 14,
		`card at ${at}, pointer at ${held}`);
	await shot("18-in-the-hand");
	/* 2. let go over the rack: it glides home, and nothing was played */
	await cdp!.let_go(held);
	assert.equal(await cdp!.evaluate(
		`document.querySelector(".card-ghost") === null
			&& document.querySelector(".card-fly") !== null`), true);
	await cdp!.wait_for(`document.querySelector(".card-fly") === null
		&& !${away}`);
	assert.equal(await pressed("bot.flood"), false);
	/* 3. dropped on the screen it goes in there; pressed again it is seen
	   flying back out */
	await cdp!.drag(card, desk);
	await cdp!.wait_for(`document.querySelector('[data-card="bot.flood"]')
		.getAttribute("aria-pressed") === "true"
		&& document.querySelector(".card-fly") === null`);
	await cdp!.click(`[data-card="bot.flood"]`);
	assert.equal(await cdp!.evaluate(
		`document.querySelector(".card-fly") !== null`), true);
	await shot("19-flying-out");
	await cdp!.wait_for(`document.querySelector(".card-fly") === null
		&& document.querySelector('[data-card="bot.flood"]')
			.getAttribute("aria-pressed") === "false"`);
	/* 4. the card has come home and still shows it landed. Taken again,
	   free or greyed, it is under the pointer at once: the copy in the
	   hand does not play the landing and start at the corner of the page */
	for (const loaded of [false, true])
	{
		if (loaded)
		{
			await cdp!.click(`[data-card="bot.flood"]`);
			await cdp!.wait_for(`document.querySelector(".card-fly") === null`);
			await cdp!.click(`[data-card="bot.flood"]`);
			await cdp!.wait_for(`document.querySelector(".card-fly") === null`);
			await cdp!.click(`[data-card="bot.flood"]`);
			await cdp!.wait_for(`document.querySelector(".card-fly") === null`);
		}
		assert.equal(await pressed("bot.flood"), loaded);
		assert.equal(await cdp!.evaluate(`document.querySelector(
			'[data-card="bot.flood"]').classList.contains("landed")`), true);
		await cdp!.carry(card, held);
		const taken = await cdp!.evaluate<[number, number]>(ghost_middle);

		assert.ok(Math.hypot(taken[0] - held[0], taken[1] - held[1]) < 14,
			`card at ${taken}, pointer at ${held}`);
		assert.equal(await cdp!.evaluate(`document.querySelector(
			".card-ghost").matches(".landed, .away")`), false);
		await cdp!.let_go(held);
		assert.equal(await cdp!.evaluate(`document.querySelector(
			".card-fly .card").matches(".landed, .away")`), false);
		await cdp!.wait_for(`document.querySelector(".card-fly") === null`);
	}
	await cdp!.click(`[data-card="bot.flood"]`);
	await cdp!.wait_for(`document.querySelector(".card-fly") === null
		&& document.querySelector('[data-card="bot.flood"]')
			.getAttribute("aria-pressed") === "false"`);
});

test("transport B6: pause, step, move the slider, play", { skip },
	async () =>
{
	const where = `document.querySelector("#transport .where span")
		.textContent`;
	let stopped: string;

	/* 1. pause: the words stand still and the key offers Play */
	await cdp!.wait_for(`document.querySelector("#transport .where b")
		.textContent === "Race"`);
	await cdp!.click(`[data-key="toggle"]`);
	await cdp!.wait_for(`document.querySelector('[data-key="toggle"]')
		.getAttribute("aria-label") === "Play"`);
	stopped = await cdp!.evaluate<string>(where);
	await new Promise((done) => setTimeout(done, 300));
	assert.equal(await cdp!.evaluate<string>(where), stopped);
	/* 2. the slider moves the show to a point: 7 moves into the race */
	await cdp!.evaluate(`(() =>
	{
		const seek = document.querySelector('[data-key="seek"]');
		const notch = Number(document.querySelector("#transport .where span")
			.textContent.match(/of (\\d+)/)[1]);
		seek.value = String(Number(seek.max) - notch + 7);
		seek.dispatchEvent(new Event("input", { bubbles: true }));
	})()`);
	await cdp!.wait_for(`${where}.startsWith("move 7 of")`);
	/* 3. one step on, two back */
	await cdp!.click(`[data-key="on"]`);
	await cdp!.wait_for(`${where}.startsWith("move 8 of")`);
	await cdp!.click(`[data-key="back"]`);
	await cdp!.click(`[data-key="back"]`);
	await cdp!.wait_for(`${where}.startsWith("move 6 of")`);
	await shot("5-paused");
	/* 4. play runs it again */
	await cdp!.click(`[data-key="toggle"]`);
	await cdp!.wait_for(`document.querySelector('[data-key="toggle"]')
		.getAttribute("aria-label") === "Pause"
		&& !${where}.startsWith("move 6 of")`);
});

test("two bots race, arrive, and are ranked; a loaded card comes out when"
	+ " it is pressed again", { skip }, async () =>
{
	await cdp!.click(`[data-card="bot.depth"]`);
	await cdp!.wait_for(
		`document.querySelectorAll("#legend .race li").length === 2`);
	await cdp!.evaluate(`(() =>
	{
		const pace = document.querySelector('[data-key="pace"]');
		pace.value = "2";
		pace.dispatchEvent(new Event("change", { bubbles: true }));
	})()`);
	/* each bot wears the colour of its place, on its card and in its row */
	assert.deepEqual(await cdp!.evaluate<string[]>(`["bot.breadth",
		"bot.depth"].map((id) => document.querySelector(
		'[data-card="' + id + '"]').style.getPropertyValue("--ball"))`),
		["var(--bot-1)", "var(--bot-2)"]);
	await shot("6-racing");
	await cdp!.wait_for(`[...document.querySelectorAll("#legend .headline")]
		.every((el) => el.textContent.startsWith("Arrived after"))`, 30000);
	const places = await cdp!.evaluate<string[]>(`[...document
		.querySelectorAll("#legend .place")].map((el) => el.textContent)`);

	assert.deepEqual([...places].sort(), ["1", "2"]);
	assert.match(await text("#legend"), /the shortest there is/);
	assert.equal(await text("#transport .where b"), "Race over");
	await shot("7-arrived");
	/* pressing the loaded card again ejects it; the other keeps its place */
	await cdp!.click(`[data-card="bot.breadth"]`);
	await cdp!.wait_for(
		`document.querySelectorAll("#legend .race li").length === 1`);
	assert.equal(await pressed("bot.breadth"), false);
	assert.equal(await cdp!.evaluate(`document.querySelector(
		'[data-card="bot.depth"]').style.getPropertyValue("--ball")`),
		"var(--bot-2)");
	await cdp!.click(`[data-remove="bot.depth"]`);
	await cdp!.wait_for(
		`document.querySelectorAll("#legend .race li").length === 0`);
	await cdp!.click(`[data-card="bot.breadth"]`);
	await cdp!.wait_for(
		`document.querySelectorAll("#legend .race li").length === 1`);
});

test("the 42 goes in by its card; settings B6: a palette and a casing are"
	+ " chosen, apply at once and are kept", { skip }, async () =>
{
	/* pointing at the card shows where the 42 would go, and what it is */
	await cdp!.evaluate(`document.querySelector('[data-card="chip.42"]')
		.dispatchEvent(new PointerEvent("pointerover", { bubbles: true }))`);
	await cdp!.wait_for(`document.querySelector("#reader h2").textContent
		=== "The 42"`);
	await shot("8-ghost");
	await cdp!.click(`[data-card="chip.42"]`);
	await cdp!.wait_for(`document.querySelector('[data-card="chip.42"]')
		.getAttribute("aria-pressed") === "true"`);
	await cdp!.click("#view");
	await cdp!.wait_for(`document.querySelector("#view").textContent
		=== "Side view"`);
	await cdp!.wait_for(`document.querySelector("#legend .headline")
		.textContent.startsWith("Arrived after")`, 30000);
	await shot("9-engraved-top");
	await cdp!.click("#settings");
	await cdp!.wait_for(`document.querySelector("#settings-box").open`);
	await shot("10-settings");
	await cdp!.click(`[data-set="palette"][data-option="blueprint"]`);
	await cdp!.click(`[data-set="casing"][data-option="charcoal"]`);
	await cdp!.wait_for(`document.documentElement.dataset.palette
		=== "blueprint" && document.documentElement.dataset.casing
		=== "charcoal" && localStorage.getItem("amazerithm.palette")
		=== "blueprint"`);
	assert.equal(await cdp!.evaluate(`document.querySelector(
		'[data-set="palette"][data-option="blueprint"]')
		.getAttribute("aria-pressed")`), "true");
	assert.equal(await cdp!.evaluate(`getComputedStyle(
		document.documentElement).getPropertyValue("--wall").trim()`),
		"#3c8dff");
	await cdp!.click("#settings-box form button");
	await cdp!.wait_for(`!document.querySelector("#settings-box").open`);
	await cdp!.click("#view");
	await cdp!.click(`[data-card="map.prim"]`);
	await cdp!.wait_for(`document.querySelector("#legend .headline")
		.textContent.startsWith("Arrived after")`, 30000);
	await shot("11-blueprint-charcoal");
});

test("stamp, finish: the screen says how the maze stands against the"
	+ " subject, and a chip changes the verdict", { skip }, async () =>
{
	const stamp = `document.querySelector("#stamp-0").textContent`;

	/* a perfect maze with the 42 fits one mode and fails the other */
	await cdp!.wait_for(`!document.querySelector("#stamp-0").hidden`, 30000);
	assert.match(await cdp!.evaluate<string>(stamp),
		/PERFECT=TrueFits one path.*PERFECT=FalseFails no loop, \d+ dead/);
	/* the braid, found in the unfolded rack, turns it round */
	await cdp!.click("[data-all]");
	await cdp!.wait_for(`document.querySelector("#drawer").classList
		.contains("open")`);
	await shot("12-all-cards");
	await cdp!.click(`[data-card="chip.braid"]`);
	await cdp!.wait_for(`!document.querySelector("#drawer").classList
		.contains("open") && document.querySelector(
		'[data-card="chip.braid"]').getAttribute("aria-pressed") === "true"`);
	await cdp!.wait_for(`!document.querySelector("#stamp-0").hidden
		&& ${stamp}.includes("the bonus")`, 30000);
	assert.match(await cdp!.evaluate<string>(stamp),
		/PERFECT=TrueFails \d+ loops.*PERFECT=FalseFits loops and no dead end/);
	await shot("13-braided");
});

test("hexview, output: the output file is shown, a digit is read out, and"
	+ " the same text put in the box comes back as a maze", { skip },
	async () =>
{
	let file: string;

	await cdp!.click("#output");
	await cdp!.wait_for(`!document.querySelector("#hexview").hidden`);
	assert.equal(await cdp!.evaluate(`document.querySelectorAll(
		"#hexview .row").length`), 15);
	await cdp!.click(`#hexview [data-at="0,0"]`);
	assert.match(await text("#hexview .decode"), /^Cell 0,0: \w = \d{4}: /);
	await shot("14-output");
	file = await cdp!.evaluate<string>(`[...document.querySelectorAll(
		"#hexview .row")].map((row) => row.textContent).join("\\n") + "\\n\\n"
		+ [...document.querySelectorAll("#hexview code")]
			.map((line) => line.textContent).join("\\n") + "\\n"`);
	await cdp!.click("#output");
	/* a broken file is refused in words and the screen stays as it was */
	await cdp!.click("#file");
	await cdp!.wait_for(`document.querySelector("#file-box").open`);
	await cdp!.evaluate(`document.querySelector("#file-text").value
		= "95Z1\\n\\n0,0\\n1,0\\n"; 1`);
	await cdp!.click("#file-load");
	await cdp!.wait_for(`document.querySelector("#file-refused").textContent
		.includes("not a hex digit")`);
	/* the real file goes on the screen, with a third verdict for its path */
	await cdp!.evaluate(`document.querySelector("#file-text").value
		= ${JSON.stringify(file)}; 1`);
	await cdp!.click("#file-load");
	await cdp!.wait_for(`!document.querySelector("#file-box").open
		&& document.querySelector("#stamp-0").textContent
			.includes("PathFits the path is the shortest")`);
	/* a maze from a file is not drawn again, and no map card is in */
	await cdp!.wait_for(`document.querySelector("#seed").disabled
		&& document.querySelector('[data-card="map.prim"]')
			.getAttribute("aria-pressed") === "false"`);
	await cdp!.click(`[data-card="chip.holes"]`);
	await cdp!.wait_for(`document.querySelector("#hint").textContent
		.includes("came from a file")`);
	await shot("15-your-maze");
});

test("the entry is moved by a click on it and a click on a cell", { skip },
	async () =>
{
	/* Where on the page the pointer turns into a hand: over the entry or
	   the exit. `from_end` scans from the bottom right, to find the exit. */
	const end_xy = (from_end: boolean): Promise<[number, number]> =>
		cdp!.evaluate<[number, number]>(`(() =>
		{
			const desk = document.querySelector("#picture");
			const box = desk.getBoundingClientRect();
			const spots = [];
			for (let y = box.top + 3; y < box.bottom; y += 3)
				for (let x = box.left + 3; x < box.right; x += 3)
					spots.push([x, y]);
			for (const [x, y] of ${from_end} ? spots.reverse() : spots)
			{
				desk.dispatchEvent(new PointerEvent("pointermove",
					{ clientX: x, clientY: y, bubbles: true }));
				if (desk.style.cursor === "grab")
					return [x, y];
			}
			return [-1, -1];
		})()`);

	await cdp!.click(`[data-card="map.kruskal"]`);
	await cdp!.wait_for(`!document.querySelector("#stamp-0").hidden`, 30000);
	await cdp!.click("#view");
	await frames();
	/* seen from the top a cell is a square of the picture: its size is the
	   way from the entry to the exit, 19 cells across and 14 down */
	const first = await end_xy(false);
	const last = await end_xy(true);
	const cell_px = [(last[0] - first[0]) / 19, (last[1] - first[1]) / 14];
	const entry: [number, number] = [first[0] + cell_px[0] / 3,
		first[1] + cell_px[1] / 3];
	const target: [number, number] = [entry[0] + cell_px[0] * 5,
		entry[1] + cell_px[1] * 2];

	assert.ok(first[0] > 0 && last[0] > first[0]);
	await cdp!.drag(entry, entry);
	await cdp!.wait_for(`document.querySelector("#hint").textContent
		=== "Click the cell the entry should move to."`);
	await cdp!.drag(target, target);
	await cdp!.wait_for(`document.querySelector("#hexview code").textContent
		=== "5,2"`);
	await shot("16-entry-moved");
	await cdp!.click("#view");
});

test("detect, report: a visitor's own files are read on the page, named"
	+ " part by part, and the card found can be loaded", { skip }, async () =>
{
	/* a fragment with one shape in it: a random item off a list, and a wall
	   taken down. Not a solution. */
	const fragment = ["def grow(self, cell):", "    frontier = [cell]",
		"    while frontier:",
		"        wall = frontier.pop(random.randrange(len(frontier)))",
		"        self.walls[wall] &= ~1", ""].join("\n");

	await cdp!.click("#code");
	await cdp!.wait_for(`document.querySelector("#code-box").open`);
	await cdp!.evaluate(`(() =>
	{
		const pick = document.querySelector("#code-pick");
		const files = new DataTransfer();
		files.items.add(new File([${JSON.stringify(fragment)}], "mazegen.py"));
		pick.files = files.files;
		pick.dispatchEvent(new Event("change", { bubbles: true }));
	})()`);
	await cdp!.wait_for(`document.querySelector(
		'#code-report [data-part="draw"] .headline') !== null`);
	assert.equal(await text(`#code-report [data-part="draw"] .headline`),
		"Looks like Prim");
	assert.match(await text(`#code-report [data-part="draw"]`),
		/mazegen\.py line 4 takes a random item off a list/);
	assert.equal(await text(`#code-report [data-part="seed"] .headline`),
		"Not found");
	assert.equal(await cdp!.evaluate(`document.querySelector("#code-report")
		.textContent.includes("randrange")`), false);
	await shot("17-your-code");
	await cdp!.click(`#code-report [data-load="map.prim"]`);
	await cdp!.wait_for(`!document.querySelector("#code-box").open
		&& document.querySelector('[data-card="map.prim"]')
			.getAttribute("aria-pressed") === "true"`);
});

test("stage, screen B2 to B5, B7: a map let go beside the one on the screen is"
	+ " drawn next to it in the same picture; a map is picked by a click;"
	+ " a card goes to the picked map, or to every map; one clock runs"
	+ " both; a map is taken away", { skip },
	async () =>
{
	const count = `document.querySelector("#screen").dataset.count`;
	const name = (at: number): Promise<string> => text(
		`#legend [data-screen="${at}"] h3 span`);
	const rows = (at: number): string => `document.querySelectorAll(
		'#legend [data-screen="${at}"] .race li').length`;
	const card = await middle(`[data-card="map.backtracker"]`);
	const is_picked = (at: number): string => `document.querySelector(
		'#legend [data-screen="${at}"]').classList.contains("picked")`;
	let beside: [number, number];
	let spot: [number, number];

	/* 1. a map let go beside the map: a second one, and it is picked */
	await cdp!.click("#clear");
	await cdp!.wait_for(
		`document.querySelectorAll("#legend .race li").length === 0`);
	await cdp!.click(`[data-card="map.prim"]`);
	await cdp!.wait_for(`${count} === "1" && !document.querySelector(
		"#stamp-0").hidden`, 30000);
	beside = await beside_maps();
	await cdp!.carry(card, beside);
	await frames();
	assert.equal(await text("#offer"), "Add as another map");
	await shot("20-carrying-a-map");
	await let_go(beside);
	await cdp!.wait_for(`${count} === "2"
		&& document.querySelectorAll("#tags button").length === 2`);
	assert.deepEqual([await name(0), await name(1)],
		["Prim", "Recursive backtracker"]);
	assert.equal(await cdp!.evaluate(
		`document.querySelectorAll("canvas").length`), 1);
	assert.equal(await cdp!.evaluate(`document.querySelector(
		'#legend [data-screen="1"]').classList.contains("picked")`), true);
	/* both maps are on the screen: both cards are out of the rack */
	assert.deepEqual([await pressed("map.prim"),
		await pressed("map.backtracker")], [true, true]);
	/* 2. a clicked bot goes to the picked map only */
	await cdp!.click(`[data-card="bot.breadth"]`);
	await cdp!.wait_for(`${rows(1)} === 1`);
	assert.equal(await cdp!.evaluate(rows(0)), 0);
	/* a map is picked by its number, and by a click on it in the picture */
	await cdp!.click(`#tags [data-pick="0"]`);
	await cdp!.wait_for(`${is_picked(0)} && !${is_picked(1)}`);
	spot = await on_map(1);
	await cdp!.drag(spot, spot);
	await cdp!.wait_for(`${is_picked(1)} && !${is_picked(0)}`);
	/* the words can be put away: the maps then have the whole picture */
	await cdp!.click("#words");
	await cdp!.wait_for(`document.querySelector("#legend").hidden
		&& document.querySelector("#screen").style
			.getPropertyValue("--left") === "0px"
		&& document.querySelector("#words").textContent
			=== "Show the words"`);
	await cdp!.click("#words");
	await cdp!.wait_for(`!document.querySelector("#legend").hidden
		&& document.querySelector("#screen").style
			.getPropertyValue("--left") !== "0px"`);
	/* 3. with every map picked, a card goes where it is missing */
	await cdp!.click("#all");
	await cdp!.wait_for(`document.querySelector("#all")
		.getAttribute("aria-pressed") === "true"
		&& document.querySelector("#reader [data-play]").textContent
			=== "Load"`);
	assert.equal(await pressed("bot.breadth"), true);
	await cdp!.click(`[data-card="bot.breadth"]`);
	await cdp!.wait_for(`${rows(0)} === 1 && ${rows(1)} === 1
		&& document.querySelector("#reader [data-play]").textContent
			=== "Eject"`);
	/* 4. one clock: both races end */
	await cdp!.wait_for(`document.querySelectorAll("#legend .place")[0]
		.textContent === "1" && document.querySelectorAll("#legend .place")[1]
		.textContent === "1"`, 60000);
	await shot("21-two-maps");
	/* 5. a map dropped on a map replaces the map there */
	await cdp!.drag(await middle(`[data-card="map.kruskal"]`),
		await on_map(0));
	await cdp!.wait_for(`document.querySelector(
		'#legend [data-screen="0"] h3 span').textContent === "Kruskal"`);
	assert.equal(await cdp!.evaluate(count), "2");
	assert.equal(await pressed("map.prim"), false);
	/* 6. a bot dropped beside the maps goes to every map */
	beside = await beside_maps();
	await cdp!.carry(await middle(`[data-card="bot.both"]`), beside);
	await frames();
	assert.equal(await text("#offer"), "Load on every map");
	await let_go(beside);
	await cdp!.wait_for(`${rows(0)} === 2 && ${rows(1)} === 2`);
	/* 7. taking a map away leaves the other, with its bots */
	await cdp!.click(`[data-shut="1"]`);
	await cdp!.wait_for(`${count} === "1"
		&& document.querySelectorAll("#legend .race li").length === 2
		&& document.querySelectorAll("#tags button").length === 0
		&& document.querySelector("#all").hidden`);
	assert.equal(await pressed("map.backtracker"), false);
});

test("four maps share the picture, and a fifth has no room", { skip },
	async () =>
{
	const count = `document.querySelector("#screen").dataset.count`;
	let beside: [number, number];

	await cdp!.click("#clear");
	await cdp!.click(`[data-card="map.prim"]`);
	for (const map of ["map.kruskal", "map.backtracker", "map.division"])
	{
		await cdp!.click("#add");
		await cdp!.click(`[data-card="${map}"]`);
	}
	await cdp!.wait_for(`${count} === "4"
		&& document.querySelectorAll("#tags button").length === 4
		&& document.querySelector("#add").hidden`);
	assert.equal(await cdp!.evaluate(
		`document.querySelectorAll("canvas").length`), 1);
	beside = await beside_maps();
	await cdp!.carry(await middle(`[data-card="map.backtracker"]`), beside);
	await frames();
	assert.equal(await text("#offer"), "The screen holds 4 maps");
	await let_go(beside);
	await cdp!.wait_for(`document.querySelector("#hint").textContent
		.startsWith("The screen holds 4 maps")`);
	await cdp!.wait_for(`[...document.querySelectorAll("#legend .verdicts")]
		.every((stamp) => !stamp.hidden)`, 60000);
	await shot("23-four-maps");
	await cdp!.click("#clear");
	await cdp!.wait_for(`${count} === "1"
		&& document.querySelector("#legend").hidden`);
});

test("by touch: a finger lifts a card onto the screen, turns the picture,"
	+ " and two fingers zoom in on what is between them", { skip },
	async () =>
{
	const tags = `[...document.querySelectorAll("#tags button")]
		.map((tag) => tag.style.transform).join(";")`;
	const apart = `(() =>
	{
		const [one, two] = [...document.querySelectorAll("#tags button")]
			.map((tag) => tag.getBoundingClientRect());
		return Math.hypot(one.left - two.left, one.top - two.top);
	})()`;
	const picture = await middle("#picture");
	let before: string;
	let wide: number;

	/* 1. a card is lifted off the rack by a finger, and a second one is
	   let go beside the first map */
	await cdp!.touch_drag(await middle(`[data-card="map.prim"]`),
		await on_map(0));
	await cdp!.wait_for(`document.querySelector("#legend h3 span")
		?.textContent === "Prim"`);
	await cdp!.touch_drag(await middle(`[data-card="map.kruskal"]`),
		await beside_maps());
	await cdp!.wait_for(
		`document.querySelectorAll("#tags button").length === 2`);
	await frames();
	/* 2. a finger moved across the picture turns it */
	before = await cdp!.evaluate<string>(tags);
	await cdp!.touch_drag([picture[0], picture[1] + 200],
		[picture[0] + 160, picture[1] + 200]);
	await cdp!.wait_for(`${tags} !== ${JSON.stringify(before)}`);
	/* 3. two fingers moved apart bring the maps nearer */
	wide = await cdp!.evaluate<number>(apart);
	await cdp!.pinch(await on_map(1), 40, 120);
	await cdp!.wait_for(`${apart} > ${wide * 1.5}`);
	/* 4. a tap on a card plays it */
	await cdp!.touch_drag(await middle(`[data-card="bot.breadth"]`),
		await middle(`[data-card="bot.breadth"]`));
	await cdp!.wait_for(
		`document.querySelectorAll("#legend .race li").length === 1`);
	await shot("24-by-touch");
	await cdp!.click("#clear");
});

test("reader B5, trace: the card on show lists how it works, and the"
	+ " step being done is lit as the keys step through the drawing",
	{ skip }, async () =>
{
	const lit = `[...document.querySelectorAll("#reader .steps li")]
		.map((line) => line.classList.contains("lit"))`;
	const seek = (part: number): Promise<unknown> => cdp!.evaluate(`(() =>
	{
		const slider = document.querySelector('[data-key="seek"]');
		slider.value = String(Math.round(Number(slider.max) * ${part}));
		slider.dispatchEvent(new Event("input", { bubbles: true }));
		return 1;
	})()`);

	await cdp!.click("#clear");
	await cdp!.click(`[data-card="map.backtracker"]`);
	await cdp!.wait_for(`document.querySelector("#reader h2").textContent
		=== "Recursive backtracker"
		&& document.querySelectorAll("#reader .steps li").length === 4`);
	/* 1. at the very start: the setup line, and only that */
	await seek(0);
	await cdp!.wait_for(`JSON.stringify(${lit}) === "[true,false,false,false]"`);
	/* 2. stepping on: a wall opens, or the pen steps back; one line each */
	for (let step = 0; step < 6; step++)
	{
		await cdp!.click(`[data-key="on"]`);
		await frames();
		assert.equal((await cdp!.evaluate<boolean[]>(lit)).filter(
			(one) => one).length, 1);
	}
	assert.equal((await cdp!.evaluate<boolean[]>(lit))[0], false);
	await shot("22-step-lit");
	/* 3. at the end of the drawing: the last line */
	await seek(1);
	await cdp!.wait_for(`JSON.stringify(${lit}) === "[false,false,false,true]"`);
	/* 4. a bot: its own steps, lit while it looks */
	await cdp!.click(`[data-card="bot.breadth"]`);
	await cdp!.wait_for(`document.querySelector("#reader h2").textContent
		=== "Breadth-first"`);
	await cdp!.wait_for(`${lit}[1] === true`, 30000);
	await cdp!.wait_for(`${lit}[3] === true`, 60000);
	await cdp!.click(`[data-card="bot.breadth"]`);
});

test("drawer B7: a shelf with more cards than fit shows an arrow, and a"
	+ " press brings them in", { skip }, async () =>
{
	const arrow = (way: number): Promise<boolean> => cdp!.evaluate<boolean>(
		`!document.querySelector('[data-tray="map"] [data-scroll="${way}"]')
			.hidden`);

	/* the rack holds more maps than fit beside the bots and the chips */
	await cdp!.wait_for(`!document.querySelector(
		'[data-tray="map"] [data-scroll="1"]').hidden`);
	assert.equal(await arrow(-1), false);
	await shot("12-narrow-rack");
	await cdp!.click(`[data-tray="map"] [data-scroll="1"]`);
	await cdp!.wait_for(`document.querySelector('[data-tray="map"] .cards')
		.scrollLeft > 0 && !document.querySelector(
		'[data-tray="map"] [data-scroll="-1"]').hidden`);
	/* the card the reader turns to is brought into sight on its shelf */
	for (let turn = 0; turn < 4; turn++)
		await cdp!.click(`#reader [data-turn="-1"]`);
	await cdp!.wait_for(`(() =>
	{
		const id = document.querySelector("#reader [data-play]").dataset.play;
		const card = document.querySelector('[data-card="' + id + '"]');
		const box = card.getBoundingClientRect();
		const shelf = card.closest(".cards").getBoundingClientRect();
		return box.left >= shelf.left - 2 && box.right <= shelf.right + 2;
	})()`);
});

test("the loaded map comes out when its card is pressed again, and the"
	+ " screen is empty", { skip }, async () =>
{
	await cdp!.click(`[data-card="map.backtracker"]`);
	await cdp!.wait_for(`document.querySelector("#hint").textContent
		.startsWith("Load a map")`);
	assert.equal(await pressed("map.backtracker"), false);
	assert.equal(await cdp!.evaluate(
		`document.querySelector("#legend").hidden`), true);
	assert.equal(await cdp!.evaluate(`document.querySelector(
		'[data-key="toggle"]').disabled`), true);
});
