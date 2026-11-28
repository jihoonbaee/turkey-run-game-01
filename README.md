# Gobble Dash

[![Make.fun bounty](https://make.fun/badge/turkey-run-game-01.svg)](https://make.fun/c/turkey-run-game-01)
[![Rank](https://make.fun/badge/turkey-run-game-01/jihoonbaee/turkey-run-game-01/rank.svg)](https://make.fun/c/turkey-run-game-01/leaderboard)
[![Reward](https://make.fun/badge/turkey-run-game-01/jihoonbaee/turkey-run-game-01/reward.svg)](https://make.fun/c/turkey-run-game-01)

A turkey escape game for make.fun's ["Make the best turkey escape game"](https://make.fun/bounty/turkey-run-game-01) bounty ($250 in USDC).

You are a turkey escaping becoming Thanksgiving dinner. Outrun Farmer Bram across 1200 m — through the farmyard, then the kitchen — jumping fences and ovens, dodging falling carving knives, hiding in the hay, and grabbing corn on the way to the forest gate.

## How to play

- **↑ / Space / click** — jump
- **Shift** — dash
- **↓** — hide in the hay (the farmer searches, then gives up)
- **M** — sound, **P** — pause, **R** — restart

3 lives. Score = distance × 10 + corn × 50 + near-miss × 25. Caught when the farmer's lead bar empties; escape at 1200 m.

## The game

- `game/` — static files, no build step, no network requests. Plain canvas + JavaScript, no libraries.
  - `main.js` — game loop and states (title, play, caught, escaped)
  - `turkey.js` — the turkey (run, jump, dash, hide)
  - `farmer.js` — Farmer Bram (chase, search, corner)
  - `dangers.js` — falling knives, ovens, fences
  - `stages.js` — Farmyard → Kitchen, rising difficulty
  - `art.js` — original canvas art (autumn palette)
  - `sound.js` — synthesized WebAudio sounds
  - `rng.js`, `shots.js`, `index.html`, `style.css`
- `main.ts` — copies `game/` and `screenshots/` to `/output` and writes `/output/dossier.json`.
- `screenshots/` — 4 real renders: title, farmyard run, kitchen, end screen.

Serve locally with `node serve.ts` and open `game/index.html` in desktop Chrome.
