# 002 The 3D desk is our own WebGL 2, not a 3D library

Status: accepted
Date: 2026-12-11

## Context
The desk is shown in 3D so a maze can be turned and looked at with depth. A
3D library would do it, at about 150 kB gzipped and a framework's worth of
ideas to learn.

## Choice
`ui/scene/` talks to WebGL 2 directly. Everything on the desk is one of three
shapes (a box, a ball, a flat dot) drawn many times over with instancing.
Each instance carries the time it appears and the time it goes, and the
shader compares those with one clock number.

## Why
- The scene is small and fixed: three shapes, one camera, one light.
- A wall sinking or a route growing costs nothing per frame: no buffer is
  rebuilt while the clock runs, and nothing is drawn while nothing moves.
- The whole page script is about 27 kB.

## Cost
- No shadows and no picking by ray. When a click on a cell is needed (entry
  and exit pins, the chisel), the scene must learn to turn a pointer position
  into a cell. That is one function over the camera it already has.
- A browser without WebGL 2 gets a sentence instead of a desk.
