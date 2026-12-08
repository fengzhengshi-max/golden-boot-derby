# Golden Boot Derby

A complete five-a-side soccer game for the make.fun bounty
**best-soccer-game-20261207-1600** ($100). It runs offline in a desktop
browser from static files — no network requests, no build step.

**Ember Foxes vs Harbor Gulls.** Two minutes on the clock, winner takes the
night.

## How to play

Open `game/index.html` in desktop Chrome (or serve `game/` with any static
server). Keyboard and mouse:

| Control | Action |
| --- | --- |
| WASD / arrow keys | Move the highlighted Foxes player (control auto-switches to the Fox nearest the ball) |
| Hold Space, release | Charge and shoot at the goal — aim with the mouse |
| X | Pass to the best teammate in the direction you face |
| Click | Pass toward the mouse (click near the goal to shoot) |
| Right-click | Pass toward the mouse |
| Shift | Sprint (drains stamina; tired players jog) |
| M | Mute |
| R | Play again after full time |

## What is in the game

- A full match: kickoff, a 02:00 clock counting down, goals, celebrations,
  and a full-time result screen with shots and possession.
- Two teams of five with distinct kits, roles (keeper, defenders, midfield,
  striker) and a goalkeeper who tracks the ball and smothers hard shots.
- Passing, pressing, shooting and stamina: shaping a move beats chasing the
  ball. Teammates make support runs; opponents press the carrier and block
  lanes.
- Feel: shots that rise and trail, a ball that spins as it rolls, a crowd
  that swells after a goal, confetti, a commentary ticker, and synthesized
  sound (whistle, boot thump, crowd roar — WebAudio, no audio files).
- A clean look: striped pitch with marked boxes and corner arcs, two goals
  with nets, a scoreboard with the clock, stamina and crowd meters.

## Files

- `game/index.html` — the page; `game/style.css` — page chrome
- `game/src/config.js` — pitch, teams, tuning
- `game/src/input.js` — keyboard and mouse
- `game/src/physics.js` — ball movement, collisions, goals
- `game/src/brain.js` — teammate and opponent AI, keepers
- `game/src/match.js` — clock, goals, stamina, commentary, state machine
- `game/src/render.js` — everything drawn on the canvas
- `game/src/audio.js` — synthesized sound, no audio files
- `game/src/main.js` — canvas setup and the frame loop
- `main.ts` — the make.fun entry program: copies `game/` and `screenshots/`
  to `/output` and writes `dossier.json`
- `screenshots/` — four real renders of the game running in a browser

## Screenshots

The four screenshots are real renders of this game's own code in headless
Chromium: the title screen, live play, a goal celebration, and full time.
`?demo=goal` and `?demo=end` stage the match at those moments by driving
the same `Match` class the player uses.

## License

MIT — see `LICENSE`.

[![make.fun · best-soccer-game-20261207-1600](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![rank](https://make.fun/badge/best-soccer-game-20261207-1600/fengzhengshi-max/golden-boot-derby/rank.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![reward](https://make.fun/badge/best-soccer-game-20261207-1600/fengzhengshi-max/golden-boot-derby/reward.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
