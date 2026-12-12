# Lantern & Ink — The Cartographer's Maze

[![make.fun · best-maze-game-20261212-1200](https://make.fun/badge/best-maze-game-20261212-1200.svg)](https://make.fun/bounty/best-maze-game-20261212-1200?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200)
[![rank](https://make.fun/badge/best-maze-game-20261212-1200/yhb1688168-beep/lantern-and-ink-maze/rank.svg)](https://make.fun/bounty/best-maze-game-20261212-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200)
[![reward](https://make.fun/badge/best-maze-game-20261212-1200/yhb1688168-beep/lantern-and-ink-maze/reward.svg)](https://make.fun/bounty/best-maze-game-20261212-1200?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200)

Entered in [Make the best maze game](https://make.fun/bounty/best-maze-game-20261212-1200) on make.fun.

A complete maze game for the desktop browser, in plain static files with no
build step and no network request. Open `game/index.html` through any static
server (`node serve.ts`, then http://localhost:8080) and play.

You are the cartographer of an unmapped city. Five districts, each a bigger
seeded labyrinth, each adding one idea: a brass key and locked gate,
moon-well portals and thorn patches, a cracked wall you can hammer through,
and a final heart with two gates. Your lantern inks the map as you walk —
the minimap fills with parchment streets and your golden trail — while the
green EXIT door beacons through the fog from the first step. Every run is
timed and step-counted against par, and graded in stars.

Tools that change the route:

- **Chalk cross (C)** — mark a dead end so you never pay for it twice.
- **Lantern flare (F)** — burn oil to ink a wide disc of map at once.
- **Echo bell (SPACE)** — the true route is drawn in gold for a few
  seconds, at a price in time, so memory stays worth more than bells.
- **Brass key, mason hammer, star shards** — hidden off the true path,
  rewarding the detour.

Controls: WASD / arrow keys walk (hold to keep walking), click any street
to stroll there along the known roads, click the satchel buttons on the
desk, P pauses, R redraws the district, M mutes the synthesized sound.

Source, one job per file under `game/src/`:

- `game-config.js` — palette, layout, the five district recipes
- `maze-forge.js` — seeded generation: carving, braiding, gates and keys
- `cartographer-state.js` — movement, tools, scoring, the timed run
- `draw-maze.js` — parchment, fog, walls, trail, lantern light
- `draw-hud.js` — header, inked minimap, compass, satchel, finish panel
- `draw-icons.js` — every icon as canvas paths, no image files
- `input-controls.js` — keyboard and mouse
- `sound-synth.js` — WebAudio chimes, bell and fanfare
- `shot-scenes.js` — the screenshot moments, played through the real rules
- `main.js` — boot, frame loop, particles

MIT licensed. `main.ts` (Node 22) hands the game in: it copies `game/` and
`screenshots/` to the output and writes `dossier.json` with the vendored
make.fun library in `vendor/makefun-game.ts`.
