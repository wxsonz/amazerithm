# CONTRACT: ui/report/

## Job
Show what was found in a visitor's own code, part by part, in words.

Kind: ui

## Owns
`ui/report/*.ts`, `tests/ui/report/`.

## Publishes
- `report_html(findings) -> string`: one section per finding: the part, a
  headline, how sure it is, the evidence with file and line, and a button
  that loads the matching card
- `report_headline(finding) -> string`
- `report_listen(root, on_load)`: a pressed button names its card

## Uses
- `core/detect/`: `t_finding`
- `catalog/`: `catalog_card`

## Behaviours (one test each)
- **B1** When a finding names a card, then the headline says what it looks
  like, the section says how sure that is, and a button offers to load the
  card.
- **B2** When nothing was found for a part, then the section says so and
  says what the subject asks for, with no button.
- **B3** When evidence is shown, then each line names its file and line, and
  a file name is shown as text, never as markup.
- **B4** When the report is shown, then it ends by saying it is a guess.

## Rules here
- The report never shows a line of the visitor's code: only where, and what
  the line does.

## Done when
`node --test "tests/ui/report/**/*.test.ts"` and `npm run check` pass.
