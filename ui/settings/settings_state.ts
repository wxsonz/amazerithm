/* ui/settings/settings_state.ts: what the visitor can choose about the look,
   and the choices on offer. Pure: the stored words in, the settings out. */

/* One thing to choose, and its options (FLOW-4: rows, not branches). */
export type t_settings_group =
{
	/* the name it is stored and set under */
	readonly name: t_settings_name;
	readonly title: string;
	readonly options: readonly t_settings_option[];
};

export type t_settings_option =
{
	readonly id: string;
	readonly name: string;
};

export type t_settings_name = "palette" | "casing" | "scanlines" | "hints";

/* The chosen option of each group, by the group's name. */
export type t_settings = Record<t_settings_name, string>;

const ON_OFF: readonly t_settings_option[] =
	[{ id: "on", name: "On" }, { id: "off", name: "Off" }];

/* The first option of a group is its default, except for the casing, which
   follows the visitor's system (see settings_from). */
export const SETTINGS_GROUPS: readonly t_settings_group[] =
[
	{
		name: "palette",
		title: "Screen colours",
		options:
		[
			{ id: "steel", name: "Steel" },
			{ id: "laser", name: "Laser" },
			{ id: "phosphor", name: "Phosphor" },
			{ id: "amber", name: "Amber" },
			{ id: "blueprint", name: "Blueprint" },
		],
	},
	{
		name: "casing",
		title: "Casing",
		options:
		[
			{ id: "putty", name: "Putty" },
			{ id: "platinum", name: "Platinum" },
			{ id: "olive", name: "Olive" },
			{ id: "charcoal", name: "Charcoal" },
		],
	},
	{ name: "scanlines", title: "Scan lines", options: ON_OFF },
	{ name: "hints", title: "Hints", options: ON_OFF },
];

/* the casing for a visitor whose system is set to dark */
const CASING_DARK = "charcoal";

function group_of(name: string): t_settings_group | null
{
	return SETTINGS_GROUPS.find((group) => group.name === name) ?? null;
}

/* The settings for the stored words `read(name)` gives ("" when nothing is
   stored). A missing or unknown word gives that group's default. */
export function settings_from(read: (name: t_settings_name) => string,
	prefers_dark: boolean): t_settings
{
	const settings: t_settings =
		{ palette: "", casing: "", scanlines: "", hints: "" };

	for (const group of SETTINGS_GROUPS)
	{
		const stored = read(group.name);
		const known = group.options.some((option) => option.id === stored);

		if (known)
			settings[group.name] = stored;
		else if (group.name === "casing" && prefers_dark)
			settings[group.name] = CASING_DARK;
		else
			settings[group.name] = group.options[0].id;
	}
	return settings;
}

/* Chooses `option_id` for the group `name`. Returns false, and changes
   nothing, when there is no such group or no such option in it. */
export function settings_set(settings: t_settings, name: string,
	option_id: string): boolean
{
	const group = group_of(name);

	if (group === null
		|| !group.options.some((option) => option.id === option_id))
		return false;
	settings[group.name] = option_id;
	return true;
}
