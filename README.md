# The Clockmaker's Vault

[![make.fun · best-escape-room-game-20261221-1600](https://make.fun/badge/best-escape-room-game-20261221-1600.svg)](https://make.fun/bounty/best-escape-room-game-20261221-1600?utm_source=github&utm_medium=readme&utm_campaign=best-escape-room-game-20261221-1600)
[![rank](https://make.fun/badge/best-escape-room-game-20261221-1600/clousese/clockmakers-vault-escape/rank.svg)](https://make.fun/bounty/best-escape-room-game-20261221-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-escape-room-game-20261221-1600)
[![reward](https://make.fun/badge/best-escape-room-game-20261221-1600/clousese/clockmakers-vault-escape/reward.svg)](https://make.fun/bounty/best-escape-room-game-20261221-1600?utm_source=github&utm_medium=readme&utm_campaign=best-escape-room-game-20261221-1600)

A one-room escape game. Old Elias the clockmaker locked his study with three
different locks — a keypad drawer, a symbol-wheel safe, and a door whose
handle he hid somewhere in the room. Every code is hidden in plain sight:
read the room, and it will let you out.

![The study, mid-escape](screenshots/1-cover.jpg)

## How to play

- **Click** objects to examine them; hovering shows what you can touch.
- **Three locks, three mechanisms:**
  1. A **keypad** on the desk drawer — four digits, hidden somewhere in the room.
  2. A **symbol safe** with three rotating wheels — the order is painted on the wall.
  3. The **door** itself — it needs its missing handle found and fitted, then its brass key.
- Pick up tools into your **satchel**, select one, then click where to use it.
- Stuck? The **Hint** button (or `H`) gives escalating nudges. `Esc` closes
  panels, `R` restarts, and your keyboard digits work on the keypad.
- Escape to see your time, clicks, hints used, and a star rating.

## Run it

Static files, no build step, no network, no dependencies:

```sh
node serve.ts        # then open http://localhost:8123/
```

or serve the `game/` folder with any static file server, or just open
`game/index.html` in a browser.

`node main.ts` is the make.fun program/v1 entry point: it copies `game/` and
`screenshots/` into `$MAKEFUN_OUTPUT_DIR` (default `/output`) and writes
`dossier.json`.

## Layout

- `game/index.html`, `game/style.css` — page shell and styling
- `game/src/state.js` — puzzle data, game state, hint ladder
- `game/src/room.js` — the study drawn as one SVG frame, with hotspots
- `game/src/panels.js` — keypad, symbol dials, note, satchel
- `game/src/audio.js` — synthesized WebAudio sound effects (no audio files)
- `game/src/main.js` — game flow, item use, HUD, keyboard, screenshot states

MIT licensed. Built for the make.fun
[best escape room game bounty](https://make.fun/bounty/best-escape-room-game-20261221-1600).
