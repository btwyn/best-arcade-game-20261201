// VOIDLIGHT — boot, loop, records, talents, sound hooks.
// ?seed=N fixes the run. ?shot=start|play|storm|end (with &seed=N) stages that scene
// instead of running the loop, paints it twice and sets window.__shotReady.
import { BEST_KEY, RECORDS_KEY, TALENT_KEY, LIVES, STEP, TALENTS } from './config.js';
import { createRandom } from './random.js';
import { createWorld, EVENT_HIT, EVENT_OVER, EVENT_PICKUP, EVENT_QUEST, EVENT_GATE } from './world.js';
import { ACTION_CONFIRM, ACTION_PAUSE, createInput } from './input.js';
import { createAudio } from './audio.js';
import { createRenderer, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { stageShot } from './shots.js';

const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const audio = createAudio();

function readJSON(key, fallback) {
  try { return JSON.parse(window.localStorage.getItem(key) ?? 'null') ?? fallback; } catch { return fallback; }
}
function writeJSON(key, value) {
  try { window.localStorage.setItem(key, JSON.stringify(value)); } catch { /* storage off */ }
}
function readBest() {
  try { return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0; } catch { return 0; }
}
function saveBest(value) {
  try { window.localStorage.setItem(BEST_KEY, String(value)); } catch { /* storage off */ }
}

let records = readJSON(RECORDS_KEY, { bestScore: 0, runs: 0, zonesCleared: 0, salvage: 0, bestTimes: [null, null, null, null] });
let talent = null;
try { talent = window.localStorage.getItem(TALENT_KEY); } catch { talent = null; }

const world = createWorld(createRandom(seed), talent);
const renderer = createRenderer(canvas);

function runShot(name) {
  const scene = stageShot(name, world);
  // Fixed clock so the same seed always paints the same frame, byte for byte.
  const t = 3.0;
  let painted = 0;
  function paint() {
    renderer.draw(world.state, scene.screen, scene.best, records, t);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  let screen = SCREEN_TITLE;
  let best = readBest();
  let accumulator = 0;
  let last = performance.now();
  let lastZone = 0;
  let lastZoneTime = 0;
  let pickedTalent = null;

  function announce(message) { status.textContent = message; }

  function startGame() {
    world.reset();
    lastZone = 0; lastZoneTime = 0; pickedTalent = null;
    accumulator = 0;
    screen = SCREEN_PLAY;
    announce('Playing. Reach the jump gate before the void collapses.');
  }

  function endGame() {
    screen = SCREEN_OVER;
    const s = world.state;
    records.runs += 1;
    records.zonesCleared = Math.max(records.zonesCleared, s.zone + (s.won ? 1 : 0));
    records.salvage += s.salvageRun;
    if (s.score > best) { best = s.score; saveBest(best); }
    if (s.score > records.bestScore) records.bestScore = s.score;
    writeJSON(RECORDS_KEY, records);
    audio.over();
    announce(`Game over. Score ${s.score}. Best ${best}.`);
  }

  function handleActions() {
    const actions = input.takeActions();
    if (screen === SCREEN_OVER) {
      if (actions & ACTION_CONFIRM) startGame();
      return;
    }
    if (actions & ACTION_CONFIRM && screen === SCREEN_TITLE) startGame();
    else if (actions & ACTION_PAUSE && screen === SCREEN_PLAY) { screen = SCREEN_PAUSED; announce('Paused.'); }
    else if (actions & (ACTION_PAUSE | ACTION_CONFIRM) && screen === SCREEN_PAUSED) { screen = SCREEN_PLAY; announce('Playing.'); }
  }

  function step() {
    if (screen === SCREEN_TITLE) {
      world.step(STEP, { mx: 0, my: 0, aimX: 700, aimY: 400, fire: false, dash: false }, true);
      return;
    }
    const s = world.state;
    const mv = input.move();
    const aim = input.aim();
    const events = world.step(STEP, {
      mx: mv.x, my: mv.y, aimX: aim.x, aimY: aim.y,
      fire: input.firing(), dash: input.takeDash(),
    }, false);
    // Zone best times: the frame before a zone flips holds that zone's time.
    if (s.zone !== lastZone) {
      if (lastZoneTime > 0 && (records.bestTimes[lastZone] === null || lastZoneTime < records.bestTimes[lastZone])) {
        records.bestTimes[lastZone] = Math.round(lastZoneTime);
        writeJSON(RECORDS_KEY, records);
      }
      lastZone = s.zone; lastZoneTime = 0;
    } else lastZoneTime = s.zoneTime;
    if (events & EVENT_HIT) audio.hurt();
    if (events & EVENT_PICKUP) audio.pickup();
    if (events & EVENT_QUEST) audio.quest();
    if (events & EVENT_GATE) audio.gate();
    if (events & EVENT_OVER) endGame();
    else if (events & EVENT_HIT) announce(s.player.hull === 1 ? 'Hit. 1 hull left.' : `Hit. ${s.player.hull} hull left.`);
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    handleActions();
    // Talent pick on the results screen: keys 1/2/3.
    if (screen === SCREEN_OVER) {
      const k = window.__talentKey;
      if (k && !pickedTalent) {
        const t = TALENTS[k - 1];
        if (t) {
          pickedTalent = t.id;
          try { window.localStorage.setItem(TALENT_KEY, t.id); } catch { /* storage off */ }
          announce(`Talent picked: ${t.name}. Press Space to run again.`);
        }
      }
    }
    if (screen === SCREEN_TITLE || screen === SCREEN_PLAY) {
      while (accumulator >= STEP && (screen === SCREEN_TITLE || screen === SCREEN_PLAY)) {
        step();
        accumulator -= STEP;
      }
    } else accumulator = 0;
    renderer.draw(world.state, screen, best, records, now / 1000);
  }

  window.addEventListener('keydown', (e) => {
    if (e.key === '1' || e.key === '2' || e.key === '3') window.__talentKey = Number(e.key);
    if (e.key === 'm' || e.key === 'M') { const m = audio.toggleMute(); announce(m ? 'Muted.' : 'Sound on.'); }
  });

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) { screen = SCREEN_PAUSED; announce('Paused.'); }
  });

  announce('VOIDLIGHT. Press Space or click to start.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
