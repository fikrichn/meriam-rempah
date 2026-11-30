# Meriam & Rempah

[![make.fun · best-pirate-game-20261130-1000](https://make.fun/badge/best-pirate-game-20261130-1000.svg)](https://make.fun/bounty/best-pirate-game-20261130-1000?utm_source=github&utm_medium=readme&utm_campaign=best-pirate-game-20261130-1000)
[![rank](https://make.fun/badge/best-pirate-game-20261130-1000/fikrichn/meriam-rempah/rank.svg)](https://make.fun/bounty/best-pirate-game-20261130-1000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-pirate-game-20261130-1000)
[![reward](https://make.fun/badge/best-pirate-game-20261130-1000/fikrichn/meriam-rempah/reward.svg)](https://make.fun/bounty/best-pirate-game-20261130-1000?utm_source=github&utm_medium=readme&utm_campaign=best-pirate-game-20261130-1000)

**Bajak laut di laut rempah Nusantara — dagang, buru, dan jangan tenggelam.**

A 2D top-down pirate game for the make.fun best pirate game bounty. You
captain the brig *Si Lancang Kuning* across a charted sea of five spice
ports — Ternate, Banda, Malaka, Batavia, Makassar — with a wind that
turns, a hold that drags, and guns on both beams:

- **Sail with the wind** — running before it is fastest, beating into it
  is a crawl. Tack, don't plough: the wind veers every half minute.
- **Trade the spice seas** — buy cheap where a port sells, sell dear
  where it buys. Spice, silk and rum, each with its own price.
- **Crew and cargo panel** — your manifest is always on screen: crew,
  hull, gold, and every crate in the hold. A full hold slows the hull;
  a big crew reloads the guns faster.
- **Fight on the water** — merchants flee for port, navy patrols hunt
  you down. Aim with the mouse: a cannon arc drawn on the water shows
  exactly where the broadside will fall.
- **Eight contracts** — deliver cargo, sink merchants, chase off a
  patrol, get rich. Finish them all, or hoard 5,000 gold, to become
  Raja Laut Rempah. Sink, and the after-action report tells you why.
- **Upgrades** — bronze guns, silk sails, a teak hull, veteran crew,
  bought at any port's shipyard.

## Play

Open `game/index.html` in a desktop browser — or serve the folder:

```sh
node serve.ts   # then http://localhost:8080
```

Fully offline: the sea, the ships, the charts and every sound are
procedural (canvas 2D and Web Audio synthesis), and no file in the game
ever makes a network request.

**Controls** — A/D helm · W/S sails · Click / Space fire the broadside
toward the cursor · E dock at a port · B buy / J sell cargo · K hire
crew · R repair the hull · L buy the next upgrade · H help.

**Screenshots** — the four staged shots live under `shots.json`:
`?shot=start`, `?shot=battle`, `?shot=port`, `?shot=victory` (with
`&seed=1` for the exact frame).

## Entry

Built for the [Make the best pirate game](https://make.fun/bounty/best-pirate-game-20261130-1000)
bounty on make.fun. `main.ts` (Node 22, standard library only) hands the
game in: it copies `game/` and `screenshots/` to `/output` and writes
`/output/dossier.json` with the kit's `vendor/makefun-game.ts`.
