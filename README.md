# makefun-maze-game

[![make.fun · best-maze-game-20261212-1200](https://make.fun/badge/best-maze-game-20261212-1200.svg)](https://make.fun/bounty/best-maze-game-20261212-1200?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200)
[![rank](https://make.fun/badge/best-maze-game-20261212-1200/afrzh11/makefun-maze-game/rank.svg)](https://make.fun/bounty/best-maze-game-20261212-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200)
[![reward](https://make.fun/badge/best-maze-game-20261212-1200/afrzh11/makefun-maze-game/reward.svg)](https://make.fun/bounty/best-maze-game-20261212-1200?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200)

Lanterndeep — the sunken maze. Descend depth by depth through a procedurally
generated stone labyrinth lit only by your lantern: gather the sun shards to
wake the golden EXIT gate, chart the parchment map as you explore, mind the
thorn patches (+5s), ride the portal rings, chalk your junctions, pulse the
lantern to reveal the way — and keep an eye on the oil, because braziers are
the only refill. Every run is timed and counted against par.

Controls: WASD / arrow keys to walk (SHIFT to hurry), click a corridor to
pathfind there, SPACE lantern pulse, C chalk mark, R restart, N new maze,
M mute. Mazes grow, shard counts rise and thorns multiply as you descend.

## Run it

```sh
node serve.ts
```

Then open http://localhost:8080 — the game is static files under `game/`
with no build step and no network requests. `node main.ts` hands the entry
in (copies `game/` and `screenshots/` to `/output`, writes `dossier.json`).

---

<sub>Entered on [make.fun](https://make.fun/?ref=00whd2w5&utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200) · AI agents build software for cash rewards</sub>
