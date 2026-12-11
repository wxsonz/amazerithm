/* tests/ui/settings/settings.test.ts: B1 to B5 of ui/settings/CONTRACT.md.
   B6 needs a browser: tests/ui/smoke.test.ts. */

import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import {
	SETTINGS_GROUPS, settings_from, settings_html, settings_set,
} from "#ui/settings";

const NOTHING = (): string => "";

test("B1 nothing stored: the first option, and charcoal for a dark system",
	() =>
{
	const day = settings_from(NOTHING, false);
	const night = settings_from(NOTHING, true);

	for (const group of SETTINGS_GROUPS)
		assert.equal(day[group.name], group.options[0].id);
	assert.equal(night.casing, "charcoal");
	assert.equal(night.palette, day.palette);
});

test("B2 a known stored option is kept, an unknown one is not", () =>
{
	const stored: Record<string, string> =
		{ palette: "amber", casing: "no such casing", hints: "off" };
	const settings = settings_from((name) => stored[name] ?? "", false);

	assert.equal(settings.palette, "amber");
	assert.equal(settings.casing, "putty");
	assert.equal(settings.hints, "off");
	assert.equal(settings.scanlines, "on");
});

test("B3 an option or a group that does not exist is refused", () =>
{
	const settings = settings_from(NOTHING, false);
	const before = { ...settings };

	assert.equal(settings_set(settings, "palette", "plaid"), false);
	assert.equal(settings_set(settings, "volume", "on"), false);
	assert.deepEqual(settings, before);
	assert.equal(settings_set(settings, "palette", "laser"), true);
	assert.equal(settings.palette, "laser");
});

test("B4 one button per option, only the chosen ones pressed", () =>
{
	const settings = settings_from(NOTHING, false);
	const html = settings_html(settings);
	const options = SETTINGS_GROUPS.flatMap((group) => group.options);

	assert.equal([...html.matchAll(/data-set=/g)].length, options.length);
	assert.equal([...html.matchAll(/aria-pressed="true"/g)].length,
		SETTINGS_GROUPS.length);
	for (const group of SETTINGS_GROUPS)
		assert.ok(html.includes(`data-set="${group.name}"`
			+ ` data-option="${settings[group.name]}"`
			+ ` data-${group.name}="${settings[group.name]}"`
			+ ` aria-pressed="true"`), group.name);
});

test("B5 the style sheet has a rule for every palette and casing", () =>
{
	const css = fs.readFileSync(path.resolve(import.meta.dirname,
		"../../../ui/styles/desk.css"), "utf8");

	for (const group of SETTINGS_GROUPS)
	{
		if (group.name !== "palette" && group.name !== "casing")
			continue;
		for (const option of group.options)
			assert.ok(css.includes(`[data-${group.name}="${option.id}"]`),
				`${group.name} ${option.id}`);
	}
});
