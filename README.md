# Fuwa Mofu Pinball — Dream Fluff Fever

[![make.fun bounty](https://make.fun/badge/best-pinball-game-20261208-1600.svg)](https://make.fun/bounty/best-pinball-game-20261208-1600)
[![rank](https://make.fun/badge/best-pinball-game-20261208-1600/hiyamahym-web/fuwa-mofu-pinball/rank.svg)](https://make.fun/bounty/best-pinball-game-20261208-1600)
[![reward](https://make.fun/badge/best-pinball-game-20261208-1600/hiyamahym-web/fuwa-mofu-pinball/reward.svg)](https://make.fun/bounty/best-pinball-game-20261208-1600)

A complete, original pinball game that plays offline in a desktop browser
from its own static files — an entry for make.fun's
[Make the best pinball game](https://make.fun/bounty/best-pinball-game-20261208-1600) bounty.

**The chain, in one sentence:** Star Bumpers pump Fuwa's Fluff Meter; a full
meter bursts into **MOFU FEVER** — everything scores x5 and the Dream Ramp's
cloud gate blows open; clear the Dream Ramp during Fever for the
**50,000 Fluff Jackpot**.

Art direction: **Yume-Mofu Pastel Print** — cream paper, candy colours, thick
ink outlines and halftone dots, with the fluffy pink Fuwa at the centre of
the table wearing her own Fluff Meter as a crown of lights.

## On the table

3 star bumpers · 2 ramps (Rainbow Ramp, Dream Ramp) · 5 FUWA drop targets ·
4 MOFU rollover lanes · 1 cloud spinner · 2 kick slingshots · combos to x8 ·
bonus multiplier to x5 · fever x5 · an 8-second Ball Save on every launch ·
a Kickback hiding in the left outlane · 3 balls a game.

## Play it

```sh
node serve.ts   # then open http://localhost:8903
```

Flippers: `Z` / `←` and `/` / `→`, or click a side of the table.
Plunger: hold `↓` / `Space` (or hold the lane) and release.
`Enter` starts, `G` toggles the numbered guide, `M` mutes.

## Layout

- `main.ts` — the hand-in program (Node 22): copies `game/` and
  `screenshots/` to the output and writes `dossier.json` with the vendored
  library.
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged.
- `game/` — the game itself, static files only: `index.html`, `style.css`,
  and one module per job under `game/src/` (`table.js` geometry,
  `physics.js` ball and collisions, `flippers.js`, `scoring.js` the rules,
  `render.js` the pastel-print drawing, `sound.js` oscillator sounds,
  `input.js`, `shots.js` the staged screenshot scenes, `main.js` the game).
- `screenshots/` — 4 screenshots of the game, taken from its `?shot=` scenes.
- `serve.ts` — a small static server for local play.

## License

MIT — see `LICENSE`.
