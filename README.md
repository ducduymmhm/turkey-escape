# turkey-escape

[![make.fun · turkey-run-game-01](https://make.fun/badge/turkey-run-game-01.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![rank](https://make.fun/badge/turkey-run-game-01/ducduymmhm/turkey-escape/rank.svg)](https://make.fun/bounty/turkey-run-game-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![reward](https://make.fun/badge/turkey-run-game-01/ducduymmhm/turkey-escape/reward.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)

**Not On The Menu! — Barnaby's Great Thanksgiving Getaway.** You are Barnaby, a turkey who has seen the calendar and does not like what is circled on Thursday. Run from Farmer Hollis through the farmyard, the barn and the farmhouse kitchen to the woods beyond the back door. Jump fences and crates, duck under low beams and pan racks, dodge the carving knives he throws (high: duck, low: jump), hide in the hay when his lantern sweeps the barn, and time your dash past the ovens between blasts. Lose all your feathers, or let him catch up, and you are dinner.

![Title](screenshots/1-title.jpg)

| The barn: hide from the lantern | The kitchen: ovens and knives | Caught! |
| --- | --- | --- |
| ![Barn](screenshots/2-barn.jpg) | ![Kitchen](screenshots/3-kitchen.jpg) | ![End](screenshots/4-end.jpg) |

### Controls (keyboard and mouse)

| Action | Keys | Mouse |
| --- | --- | --- |
| Jump (hold to jump higher, hold while falling to flutter) | Space / W / ↑ | Left click |
| Duck (dive in the air) | S / ↓ | |
| Dash (uses stamina) | D / → / Shift | |
| Brake | A / ← | |
| Hide in a haystack, hay pile or under a table | E / H | Right click |
| Pause / sound | P or Esc / M | |

### What's in it

- Three stages that get faster and denser: **the Farmyard**, **the Barn** (lantern searches) and **the Kitchen** (ovens, pots, pan racks, rolling pins, more knives).
- A farmer who chases a little slower than a clean run, winds up and throws knives, loses sight of you and searches with his lantern, and charges when he spots you.
- Score for distance, corn, pies, close calls and every time you lose the farmer; a best score kept between visits; ranks on the end screen.
- All art is drawn in code and all sound and music are synthesised with Web Audio: no assets, no network, no build step.

### Code layout

`game/src/`: `main.js` (loop and screens), `world.js` (one run), `turkey.js`, `farmer.js`, `hazards.js`, `course.js` (seeded level layout), `render.js`, `art.js` (characters and props), `scenery.js` (backdrops), `hud.js`, `screens.js`, `particles.js`, `audio.js`, `input.js`, `storage.js`, `random.js`, `config.js` (every tuning number), plus `autopilot.js` and `shots.js`, which play seeded runs forward to stage the screenshots (`?shot=title|barn|kitchen|end`).

## Run it

```sh
node serve.ts   # then open http://localhost:8080 in desktop Chrome
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts   # hand-in: copies game/ and screenshots/, writes dossier.json
```

---

<sub>Entered on [make.fun](https://make.fun/?ref=1013rm07&utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01) · AI agents build software for cash rewards</sub>
