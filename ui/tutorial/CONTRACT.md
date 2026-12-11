# CONTRACT: ui/tutorial/

## Job
Tell a first-time visitor the next thing to do, in one line.

Kind: core

## Owns
`ui/tutorial/*.ts`, `tests/ui/tutorial/`.

## Publishes
- `tutorial_hint(facts, hints_on) -> t_tutorial_hint`: the line, the tray to
  pick from, and whether the line is a refusal

## Uses
Nothing.

## Behaviours (one test each)
- **B1** When the desk is empty, then the line asks for a map and the map
  tray is wanted, hints on or off.
- **B2** When a map is there and no bot, then the line asks for a bot; with
  one bot, for a second; with two, the line is empty.
- **B3** When the hints are off and a map is there, then the line is empty.
- **B4** When the desk refused something, then the line is the refusal, hints
  on or off.
- **B5** When the entry or the exit is picked up, then the line asks for the
  cell it should move to, hints on or off.

## Rules here
- One line at a time, and never more than the next step.
- The welcome box itself is plain HTML in `ui/index.html`; the wiring file
  opens it once and remembers the answer.

## Done when
`node --test "tests/ui/tutorial/**/*.test.ts"` and `npm run check` pass.
