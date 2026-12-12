# Lantern Maze — Ember Descent

[![make.fun bounty](https://make.fun/badge/best-maze-game-20261212-1200.svg)](https://make.fun/bounty/best-maze-game-20261212-1200)
[![rank](https://make.fun/badge/best-maze-game-20261212-1200/ruri08219/maze-game-20261212/rank.svg)](https://make.fun/bounty/best-maze-game-20261212-1200)
[![reward](https://make.fun/badge/best-maze-game-20261212-1200/ruri08219/maze-game-20261212/reward.svg)](https://make.fun/bounty/best-maze-game-20261212-1200)

An original maze game built for the [make.fun "Make the best maze game" bounty](https://make.fun/bounty/best-maze-game-20261212-1200?ref=e2sxs7f4).

## The game

You carry a lantern into procedurally generated mazes. Find the gold key, then escape through the green EXIT portal — before your lantern oil runs out. Wrong turns cost oil, spikes cost more. Grab gems and oil flasks, fill the fog map as you explore, and descend into bigger, spikier mazes.

- **Complete run, timed and counted:** live timer, step counter, score, gems, oil meter and map-explored percentage.
- **Tools that change the route:** a compass (3 charges) draws the route to the key or exit; a wall-breaker (2 charges) smashes through a wall.
- **Depth:** mazes grow every level, spikes multiply, and oil left at the exit converts to score.
- **Feel:** smooth buffered movement, sprint, particles, screen shake, lantern glow and WebAudio sound effects.

## Controls

- Keyboard: WASD / arrow keys to move, Shift to sprint, C for compass, B or Space to break a wall, P to pause.
- Mouse: click any tile to walk there (pathfinding).
- Phone: tap a tile to walk, swipe to step, or use the on-screen buttons.

## Run it

Serve `game/` with any static server, or:

```
node serve.ts
```

then open http://localhost:8080. No build step, no network requests — plain HTML5 canvas and ES modules.

Hand in with `mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts` (Node 22).
