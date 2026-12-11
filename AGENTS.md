# amazerithm
What it is and how to run it: README.md.

## Code design
Follow my Code Book: ~/_research/software/me/code-book.md
(read it first, then the chapters it names). Kind: web (TypeScript on Node).
Check command: `npm run check`. One folder's tests:
`node --test "tests/<folder>/**/*.test.ts"`.
Differences from the book: none yet.

## Project rules (they win over the book)
1. **Words, never code.** The page explains how A-Maze-ing is solved. It never
   shows source code of a solution.
2. **Truth first.** A card, a verdict or a scoreboard line says what the
   method really does, including when it fails the subject.
3. **No explaining needed.** If a visitor has to be told how to use the page,
   the page is wrong. Everything can be done by a click; drag is the same
   thing done by hand.
4. **Commits carry no signature lines**: no co-author trailer, no "generated
   with" line, no tool or model names in messages or files. Commit only when
   the user says so.
5. Cross-folder imports only through `#shared`, `#lib`, `#catalog`,
   `#core/<folder>`, `#ui/<folder>`.
6. Node runs `.ts` directly: no enum, namespace or parameter properties.
