# VOIDLIGHT — a neon arcade escape

[![make.fun · best-arcade-game-20261201-2000](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/btwyn/best-arcade-game-20261201-2000/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/btwyn/best-arcade-game-20261201-2000/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)

Courier Vex stole the Core's last jump charge. The void is collapsing behind her.
**VOIDLIGHT** is a neon arcade escape: pilot Vex through **4 zones, 8 readable drone
states, 12 side quests and 3 post-run talents** — and reach the jump gate before the
void collapse timer runs out.

## The run

- **Move** with WASD / arrows. **Aim with the mouse** — **click or Space** fires.
  **Shift** dashes (costs stamina, stuns drones it passes through).
- **Drones telegraph everything**: PATROL · HEARD · CHASING · LUNGE · SEARCHING ·
  CORNERING · DISTRACTED · STUNNED. The intent panel on the right shows all 8 states,
  highlights the live ones, and counts down the nearest drone's next move.
- **Every zone ends in a choice**: the **STORM GATE** (fast, +250, wakes hunters) or
  the **SHADOW GATE** (safe, no bonus, no wake). The storm lane up top is faster and
  richer in salvage — and in zones 2–4 it throws storm surges at you.
- **3 side quests per zone** (salvage runs, never being chased, dash-throughs, EMP
  stuns, warden hunts), a **combo multiplier** for chained kills and pickups, and a
  **noise meter** — shooting and dashing are loud, and loud pilots get heard.
- **After every run, pick 1 of 3 talents** for the next run: reinforced hull, light
  dash, or magnet core. Records (best score, runs, zones cleared, best zone times)
  persist on the title screen.

## Screens

Score at the top, hull hearts and the collapse timer in the corner, zone and wave
numbers, a minimap, zone plan with best times, ship systems, and a results screen
with a per-part tally, an S/A/B grade, and a "how close they came" proximity curve.

Serve locally with `node serve.ts` and open http://localhost:8080 — no build step,
no network requests, all art and sound made for this entry.
