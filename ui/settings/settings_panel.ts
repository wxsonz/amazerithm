/* ui/settings/settings_panel.ts: the settings as buttons on the page, kept
   in the browser's storage and applied to the page as they change. */

import {
	SETTINGS_GROUPS, settings_from, settings_set, type t_settings,
	type t_settings_name,
} from "./settings_state.ts";

const STORE_PREFIX = "amazerithm.";

function store_read(name: string): string
{
	try
	{
		return localStorage.getItem(STORE_PREFIX + name) ?? "";
	}
	catch
	{
		return "";
	}
}

function store_write(name: string, value: string): void
{
	try
	{
		localStorage.setItem(STORE_PREFIX + name, value);
	}
	catch
	{
		/* private browsing: the choice lasts for this visit only */
	}
}

/* One button per option. A palette or casing button carries that look on
   itself, so the style sheet can paint a sample of it. */
export function settings_html(settings: t_settings): string
{
	return SETTINGS_GROUPS.map((group) =>
		`<fieldset data-group="${group.name}"><legend>${group.title}</legend>`
		+ group.options.map((option) =>
			`<button type="button" data-set="${group.name}"`
			+ ` data-option="${option.id}" data-${group.name}="${option.id}"`
			+ ` aria-pressed="${settings[group.name] === option.id}">`
			+ `<span class="sample" aria-hidden="true"><i></i><i></i></span>`
			+ `<span class="name">${option.name}</span></button>`).join("")
		+ `</fieldset>`).join("");
}

/* Puts the settings on the page itself: the style sheet reads them from the
   root element. */
export function settings_apply(settings: t_settings): void
{
	for (const group of SETTINGS_GROUPS)
		document.documentElement.dataset[group.name] = settings[group.name];
}

/* The settings this visitor left last time, already applied to the page. */
export function settings_load(): t_settings
{
	const settings = settings_from(store_read,
		matchMedia("(prefers-color-scheme: dark)").matches);

	settings_apply(settings);
	return settings;
}

/* True on a first visit: the visitor has not yet said yes or no to hints. */
export function settings_is_first_visit(): boolean
{
	return store_read("hints") === "";
}

/* Chooses, applies and remembers one setting. False when it is refused. */
export function settings_choose(settings: t_settings, name: t_settings_name,
	option_id: string): boolean
{
	if (!settings_set(settings, name, option_id))
		return false;
	store_write(name, option_id);
	settings_apply(settings);
	return true;
}

/* Presses the buttons of the options that are chosen now. */
export function settings_mark(root: HTMLElement, settings: t_settings): void
{
	for (const button of root.querySelectorAll<HTMLElement>("[data-set]"))
	{
		const name = button.dataset.set as t_settings_name;

		button.setAttribute("aria-pressed",
			String(settings[name] === button.dataset.option));
	}
}

/* Builds the buttons in `root`. A press chooses that option at once and
   calls `on_change`. */
export function settings_mount(root: HTMLElement, settings: t_settings,
	on_change: () => void): void
{
	root.innerHTML = settings_html(settings);
	root.addEventListener("click", (event) =>
	{
		const button = (event.target as HTMLElement).closest<HTMLElement>(
			"[data-set]");
		const name = (button?.dataset.set ?? "") as t_settings_name;

		if (button === null
			|| !settings_choose(settings, name, button.dataset.option ?? ""))
			return;
		settings_mark(root, settings);
		on_change();
	});
}
