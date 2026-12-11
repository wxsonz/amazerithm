# CONTRACT: lib/

## Job
Hold generic code that knows nothing about mazes.

Kind: core

## Owns
`lib/*.ts`, `tests/lib/`.

## Publishes
- `lib_rng_create(seed) -> t_rng`: `rng.below(n)` gives 0 to n - 1
- `lib_rng_shuffle(rng, list) -> list`: shuffles in place

## Uses
Nothing.

## Behaviours (one test each)
- **B1** When two generators start from the same seed, then they give the
  same numbers; another seed gives other numbers.
- **B2** When `below(n)` is called many times, then every result is a whole
  number from 0 to n - 1 and each value turns up.
- **B3** When a list is shuffled, then it keeps the same items.

## Done when
`node --test "tests/lib/**/*.test.ts"` and `npm run check` pass.
