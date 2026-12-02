// Screenshot scenes: each plays the real rules forward from a fresh world for a fixed
// number of steps, steered by an autopilot, so the frame is what a short game really
// looks like and the same seed always gives the same frame.
import { FIELD, STEP } from './config.js';
import { EVENT_OVER } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const SAMPLE = 1 / 30;

function nearest(state, list, maxD) {
  let best = null; let bd = maxD;
  for (const it of list) {
    const d = Math.hypot(it.x - state.player.x, it.y - state.player.y);
    if (d < bd) { bd = d; best = it; }
  }
  return best;
}

/** Good pilot: chase salvage, flee close drones, shoot the nearest drone, dash out of trouble. */
function autopilot(state, good) {
  const p = state.player;
  let mx = 0, my = 0, fire = false, dash = false;
  let aimX = p.x + 100, aimY = p.y;
  const enemy = nearest(state, state.enemies, 9999);
  const orb = nearest(state, state.pickups.filter((k) => k.kind === 'salvage'), 520);

  if (!good) {
    // Hurried player: drifts to the middle, never fires, never dashes.
    const dx = FIELD.width / 2 - p.x, dy = FIELD.height / 2 - p.y;
    const len = Math.hypot(dx, dy) || 1;
    return { mx: dx / len * 0.5, my: dy / len * 0.5, aimX, aimY, fire: false, dash: false };
  }

  let tx = null, ty = null;
  if (state.gateOpen) {
    // Prefer the storm gate (fast + bonus) when hull is healthy.
    const g = p.hull >= 2 ? state.gates[0] : state.gates[1];
    tx = g.x; ty = g.y;
  } else if (orb) { tx = orb.x; ty = orb.y; }
  else if (enemy) { tx = enemy.x; ty = enemy.y; }
  else { tx = FIELD.width / 2; ty = FIELD.height / 2; }

  // Flee anything too close.
  if (enemy) {
    const d = Math.hypot(enemy.x - p.x, enemy.y - p.y);
    if (d < 110) { tx = p.x + (p.x - enemy.x); ty = p.y + (p.y - enemy.y); }
    if (d < 90 && p.dashCd <= 0 && p.stamina > 40) dash = true;
    if (d < 460) { aimX = enemy.x; aimY = enemy.y; fire = true; }
  }
  const dx = tx - p.x, dy = ty - p.y;
  const len = Math.hypot(dx, dy) || 1;
  mx = dx / len; my = dy / len;
  return { mx, my, aimX, aimY, fire, dash };
}

export function stageShot(name, world) {
  world.reset();
  const state = world.state;
  if (name !== 'play' && name !== 'storm' && name !== 'end') {
    for (let i = 0; i < 5 / STEP; i += 1) world.step(STEP, { mx: 0, my: 0, aimX: 700, aimY: 400, fire: false, dash: false }, true);
    return { screen: SCREEN_TITLE, best: 0 };
  }
  const seconds = name === 'play' ? 19 : name === 'storm' ? 82 : 600;
  const good = name !== 'end';
  for (let i = 0; i < seconds / STEP; i += 1) {
    const ev = world.step(STEP, autopilot(state, good), true);
    if (ev & EVENT_OVER) break;
  }
  const over = state.over;
  return { screen: over ? SCREEN_OVER : SCREEN_PLAY, best: state.score };
}
