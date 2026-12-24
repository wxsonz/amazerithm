# amazerithm

[![check](https://github.com/wxsonz/amazerithm/actions/workflows/check.yml/badge.svg)](https://github.com/wxsonz/amazerithm/actions/workflows/check.yml)
[![licence: MIT](https://img.shields.io/badge/licence-MIT-blue.svg)](LICENSE)

A machine that draws mazes and races the ways to solve them, for 42 peers
working on A-Maze-ing. It explains in words and pictures, never in code.

**[Open it in the browser](https://wxsonz.github.io/amazerithm/)**

![Two mazes being drawn, then three bots racing through each](.github/race.webp)

- **11 maps** draw a maze, each its own way: Prim, Kruskal, Wilson, Eller...
- **12 bots** solve it and leave a trail: breadth-first, A*, Tremaux, left
  hand... Up to four race on each of up to four maps.
- **3 chips** change the map: the 42, loops, random holes.
- Every method is explained step by step, and the step being done is lit.
- Every maze is held against both modes of the subject, and told why it fits
  or fails.
- **Your maze** and **Your code** do the same for your own output file and
  Python files. They are read in your browser and sent nowhere.

![The whole page: two mazes, their races, the card of A* and the rack of
cards](.github/preview.png)

## Run it yourself
```sh
git clone https://github.com/wxsonz/amazerithm
cd amazerithm
./amazerithm
```
For Linux and macOS. Nothing has to be installed first: a machine without
Node 26 gets a private copy inside this folder (`.tools/`, 160 MB; delete the
folder to undo it).

## Work on it
```sh
npm install
npm start          # http://127.0.0.1:4242/
npm run check      # types, build and every test, in a real browser too
```
TypeScript and its own WebGL 2, with no library in the page.

Everything it does, and where it is in the code: [docs/GUIDE.md](docs/GUIDE.md).
Why it is the way it is: [decisions/](decisions/).

## Licence
MIT ([LICENSE](LICENSE)). The fonts keep their own: [ui/fonts/LICENSE.md](ui/fonts/LICENSE.md).
