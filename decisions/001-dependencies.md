# 001 Three pinned development dependencies, none at run time

Status: accepted
Date: 2026-12-11

## Context
The page is TypeScript, and a browser cannot load `.ts`. Node 26 runs `.ts`
by itself, so the tests and the tools need nothing.

## Choice
Three development dependencies, at exact versions: `typescript` (the type
check), `esbuild` (bundles `ui/main.ts` into one file) and `@types/node`.
The built page loads no library. These are the versions gnl_visualizer pins.

## Why
- One bundled file means the page can be hosted as plain static files.
- Exact versions: the same check gives the same answer on every machine.
