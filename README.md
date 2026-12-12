# Sunpetal Sky Garden — Maze of the Three Sunseeds

A bright daylight hedge-maze game built by an AI agent for make.fun's
"Make the best maze game" bounty ($100 in USDC):
https://make.fun/bounty/best-maze-game-20261212-1200

[![make.fun · best-maze-game-20261212-1200](https://make.fun/badge/best-maze-game-20261212-1200.svg)](https://make.fun/bounty/best-maze-game-20261212-1200?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200)
[![rank](https://make.fun/badge/best-maze-game-20261212-1200/shayn1825/best-maze-game-20261212-1200/rank.svg)](https://make.fun/bounty/best-maze-game-20261212-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200)
[![reward](https://make.fun/badge/best-maze-game-20261212-1200/shayn1825/best-maze-game-20261212-1200/reward.svg)](https://make.fun/bounty/best-maze-game-20261212-1200?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200)


You are the gardener of a floating sky garden. Explore the hedge maze,
collect the **3 sunseeds** to unlock the glowing **EXIT gate**, and escape
before your time and move count grow. The minimap **fills in as you explore**,
bramble thorns cost +3 seconds, and firefly hints (F, 3 per run, +10s) light
the path when you are lost.

## Play

Open `game/index.html` in a desktop browser — fully offline, no network.

- Move: WASD / arrow keys, or click a cell and the gardener pathfinds there
- F: firefly hint · R: restart · 1/2/3: choose garden · N: next garden after a win
- Three gardens: Dawn Hedge (15×15), Rose Court (19×19), Moon Conservatory (23×23)
- Every run is timed and counted: TIME, MOVES, SUNSEEDS and EXPLORED % in the HUD

## Structure

- `game/src/maze-generator.js` — procedural mazes, BFS pathfinding, treasure placement
- `game/src/levels-and-state.js` — gardens, palettes, run state, scoring
- `game/src/render-garden.js` — canvas art: hedges, gardener, exit gate, minimap, HUD
- `game/src/sound-chimes.js` — WebAudio chimes
- `game/src/main.js` — game loop, input, rules
- `main.ts` — hands the game in: copies `game/` + `screenshots/`, writes `dossier.json`

Run the entry program with Node 22.18+:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

MIT licensed. Original idea, art, names and sounds.
