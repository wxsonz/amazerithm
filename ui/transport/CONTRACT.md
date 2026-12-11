# CONTRACT: ui/transport/

## Job
Let the visitor run the show: play, pause, one step, any point, the speed.

Kind: shell (`transport_words.ts` and `transport_html` are core)

## Owns
`ui/transport/*.ts`, `tests/ui/transport/`, the inside of the transport
element.

## Publishes
- `transport_mount(root, paces, handlers)`: builds the keys and listens
- `transport_show(root, facts)`: brings the keys in line with the show
- `transport_html(paces, pace) -> string`
- `transport_words(facts) -> t_transport_words`: the part of the show and the
  count within it
- `transport_can_play(facts) -> boolean`
- `t_transport_facts`, `t_transport_words`, `t_transport_handlers`:
  `on_toggle()`, `on_step(way)`, `on_seek(position)`, `on_again()`,
  `on_pace(pace)`

## Uses
Nothing. It is told the numbers of the show; `ui/desk` owns them.

## Behaviours (one test each)
- **B1** When there is no map, then there are no words and nothing to play.
- **B2** When the map is being drawn, then the words say so and count the
  steps of the drawing.
- **B3** When the race is on, then the words count its moves from the start
  of the race, not of the show; when it is over, they say so.
- **B4** When the map is drawn and no bot is there, then the words say the
  map is drawn, and there is nothing left to play.
- **B5** When the keys are built, then there is one for play or pause, one
  step each way, a slider, race again, and one option per speed with the
  current one chosen.
- **B6** When a key is pressed on the page, then the show pauses, steps and
  moves as asked, and the play key shows what a press will do next (smoke
  test).

## Rules here
- The transport never changes the show: it reports, the wiring file asks
  `ui/desk`.
- The slider is left alone while it is in the visitor's hand.
- Keys with a picture carry their meaning in words too (`aria-label`).

## Done when
`node --test "tests/ui/transport/**/*.test.ts"` and `npm run check` pass.
