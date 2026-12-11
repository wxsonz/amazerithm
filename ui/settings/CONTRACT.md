# CONTRACT: ui/settings/

## Job
Let the visitor choose how the page looks, and remember the choice.

Kind: shell (`settings_state.ts` and `settings_html` are core)

## Owns
`ui/settings/*.ts`, `tests/ui/settings/`, the browser storage keys
`amazerithm.palette`, `.casing`, `.scanlines` and `.hints`, and the root
element's `data-palette`, `data-casing`, `data-scanlines` and `data-hints`.
It is the only writer of all eight.

## Publishes
- `SETTINGS_GROUPS`: the things to choose and their options, as a table
- `settings_from(read, prefers_dark) -> t_settings`: stored words to settings
- `settings_set(settings, name, option_id) -> boolean`: choose; false when
  refused
- `settings_html(settings) -> string`: one button per option
- `settings_load() -> t_settings`: read the storage and apply to the page
- `settings_choose(settings, name, option_id) -> boolean`: set, apply, store
- `settings_mount(root, settings, on_change)`: the buttons, live
- `settings_mark(root, settings)`: press the buttons of what is chosen now
- `settings_is_first_visit() -> boolean`
- `t_settings`, `t_settings_name`, `t_settings_group`, `t_settings_option`

## Uses
Nothing. The colours themselves live in `ui/styles/desk.css`, one rule per
palette and per casing, under the same ids.

## Behaviours (one test each)
- **B1** When nothing is stored, then every group has its first option,
  except the casing of a visitor whose system is dark, which is charcoal.
- **B2** When a known option is stored, then it is the setting; when the
  stored word is unknown, then the default is.
- **B3** When an option is chosen that its group does not have, or a group
  that does not exist, then nothing changes and the answer is false.
- **B4** When the buttons are built, then there is one per option and only
  the chosen one of each group is pressed.
- **B5** When a palette or a casing is on offer, then the style sheet has a
  rule for it; a setting can never choose a look that does not exist.
- **B6** When a palette is chosen on the page, then the screen is redrawn in
  it at once and it is still chosen after a reload (smoke test).

## Rules here
- A press applies at once. There is no "save" and nothing to undo: pressing
  the old option brings the old look back.
- The first paint must already be in the chosen look: `ui/index.html` reads
  the four storage keys before the style sheet loads.

## Done when
`node --test "tests/ui/settings/**/*.test.ts"` and `npm run check` pass.
