# 015 It starts with one command

Status: accepted
Date: 2026-12-11

## Context
Peers clone the folder or download it, and expect to start it the way they
start a program. Until now that took Node 26, `npm install`, `npm start`
and typing an address. Campus machines rarely have Node 26, and a student
cannot install system packages there.

## Choice
`./amazerithm`, a shell script at the root, does all of it:
1. **Node.** It uses the machine's Node when that is 26 or newer. Otherwise
   it fetches one from nodejs.org into `.tools/`, inside the folder. The
   version is fixed and the sha256 of each archive is written in the
   script: a download that differs is thrown away.
2. **Build tools.** `npm ci`, when they are missing or the lockfile changed.
3. **The page.** Built on every start, from what is in the folder now.
4. **The window.** `tools/serve.ts --open` serves the page on 127.0.0.1
   and shows it: a Chromium `--app` window when the machine has Chromium
   or Chrome (TS-1, and the browser the page is tested in), otherwise the
   visitor's own browser. With no screen it prints the address.
5. **The port.** 4242, or a free one when 4242 is taken. A port given on
   the command line and taken is refused, in words.

## Why
- Built files stay out of git (SHAPE-7), so the page is built on the
  peer's machine, and that needs Node. Fetching it is the one way that
  asks nothing of the peer.
- Nothing is installed outside the folder: deleting `.tools/` undoes it.
- Building on every start costs under a second and means a `git pull` is
  never served stale.
- One build and one server, the same ones the tests use.

## Measured
From a fresh copy on a machine without Node: 36 seconds to the page
(60 MB fetched, 160 MB in `.tools/`, 45 MB in `node_modules/`). Every
start after that: under a second.
Started for real on this machine, it opened a Chromium window of its own,
drawn by the graphics card at the screen's 240 frames a second.

## Left open
- Written for Linux and macOS, run only on Linux. On Windows it needs WSL.
- A page that needs no Node at all would be one built file handed out as
  a download. That is hosting, which is the owner's (011).
