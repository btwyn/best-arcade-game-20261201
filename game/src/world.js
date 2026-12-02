// VOIDLIGHT — world: 4 zones, 3 waves each, 8-state drone AI, dual gates, quests.
import { FIELD, STEP, ZONES, ENEMY, STATES, PLAYER } from './config.js';

export const EVENT_HIT = 1;
export const EVENT_OVER = 2;
export const EVENT_ZONE = 4;
export const EVENT_QUEST = 8;
export const EVENT_GATE = 16;
export const EVENT_PICKUP = 32;

// Waves are stored flat per zone: [wave1, wave2, wave3] each a list of [type, count].
const WAVE_TABLE = [
  [[['drifter', 4]], [['drifter', 5], ['hunter', 1]], [['drifter', 6], ['hunter', 2]]],
  [[['drifter', 5], ['hunter', 2]], [['drifter', 4], ['hunter', 3], ['stalker', 1]], [['hunter', 5], ['stalker', 2]]],
  [[['hunter', 4], ['stalker', 2]], [['hunter', 3], ['stalker', 3], ['warden', 1]], [['stalker', 4], ['warden', 2]]],
  [[['hunter', 5], ['stalker', 2], ['warden', 1]], [['stalker', 4], ['warden', 3]], [['hunter', 6], ['stalker', 3], ['warden', 2]]],
];

function dist(ax, ay, bx, by) { const dx = ax - bx, dy = ay - by; return Math.sqrt(dx * dx + dy * dy); }

export function createWorld(rng, talent) {
  const state = {
    player: null, enemies: [], bullets: [], ebullets: [], pickups: [], rocks: [],
    gates: [], gateOpen: false, zone: 0, wave: 1, spawnQueue: [], spawnT: 0,
    zoneTimer: ZONES[0].timer, collapse: false, collapseT: 0, zoneTime: 0,
    quests: [], questDone: 0, score: 0, combo: 0, comboT: 0, kills: 0,
    closeCalls: 0, salvageRun: 0, won: false, over: false, proximity: [], proxT: 0,
    surge: false, surgeT: 0, surgeIn: 8, stormLaneT: 0, surgeSurvived: false,
    counters: {}, decoy: null, shake: 0, time: 0,
  };
  const talentId = talent || null;

  function makePlayer() {
    const maxHull = talentId === 'hull' ? 4 : 3;
    return {
      x: 120, y: FIELD.height / 2, vx: 0, vy: 0, aim: 0,
      hull: maxHull, maxHull, shield: 0, stamina: 100,
      noise: 0, salvage: 0, fireT: 0, dashT: 0, dashX: 0, dashY: 0, dashCd: 0, invulnT: 0,
    };
  }

  function makeQuests(zone) {
    return ZONES[zone].quests.map((q) => ({ id: q.id, label: q.label, done: false }));
  }

  function placeRocks() {
    state.rocks = [];
    const n = 4 + state.zone;
    for (let i = 0; i < n; i += 1) {
      const w = rng.range(70, 150); const h = rng.range(50, 110);
      state.rocks.push({
        x: rng.range(220, FIELD.width - 260), y: rng.range(120, FIELD.height - 160),
        w, h, rot: rng.range(-0.4, 0.4),
      });
    }
  }

  function losBlocked(ax, ay, bx, by) {
    for (let s = 0; s <= 8; s += 1) {
      const x = ax + (bx - ax) * (s / 8); const y = ay + (by - ay) * (s / 8);
      for (const r of state.rocks) {
        if (x > r.x - 4 && x < r.x + r.w + 4 && y > r.y - 4 && y < r.y + r.h + 4) return true;
      }
    }
    return false;
  }

  function spawnEnemy(type) {
    const side = rng.int(0, 3);
    let x, y;
    if (side === 0) { x = -30; y = rng.range(60, FIELD.height - 60); }
    else if (side === 1) { x = FIELD.width + 30; y = rng.range(60, FIELD.height - 60); }
    else if (side === 2) { x = rng.range(60, FIELD.width - 60); y = -30; }
    else { x = rng.range(60, FIELD.width - 60); y = FIELD.height + 30; }
    const def = ENEMY[type];
    state.enemies.push({
      type, x, y, vx: 0, vy: 0, hp: def.hp, state: 'PATROL', stateT: rng.range(1, 2.5),
      wx: rng.range(150, FIELD.width - 150), wy: rng.range(100, FIELD.height - 100),
      lastX: x, lastY: y, loseT: 0, fireT: rng.range(1, 2), lungeX: 0, lungeY: 0,
      closeCalled: false, flashT: 0,
    });
  }

  function startWave() {
    const table = WAVE_TABLE[state.zone][state.wave - 1];
    state.spawnQueue = [];
    for (const [type, count] of table) for (let i = 0; i < count; i += 1) state.spawnQueue.push(type);
    // Shuffle the queue a little so waves don't arrive in type blocks.
    for (let i = state.spawnQueue.length - 1; i > 0; i -= 1) {
      const j = Math.floor(rng.next() * (i + 1));
      [state.spawnQueue[i], state.spawnQueue[j]] = [state.spawnQueue[j], state.spawnQueue[i]];
    }
    state.spawnT = 0.5;
  }

  function openGates() {
    state.gateOpen = true;
    state.gates = [
      { kind: 'storm', x: FIELD.width - 90, y: 150, label: 'STORM GATE', sub: 'FAST · +250' },
      { kind: 'shadow', x: FIELD.width - 90, y: FIELD.height - 150, label: 'SHADOW GATE', sub: 'SAFE · no wake' },
    ];
  }

  function checkQuest(id) {
    const q = state.quests.find((qq) => qq.id === id);
    if (q && !q.done) {
      q.done = true; state.questDone += 1; state.score += 200;
      return true;
    }
    return false;
  }

  function addScore(base) {
    const mult = 1 + Math.min(state.combo, 20) * 0.1;
    state.score += Math.round(base * mult);
  }

  function dropPickup(x, y, kind) {
    state.pickups.push({ kind, x, y, t: 0, vx: rng.range(-20, 20), vy: rng.range(-20, 20) });
  }

  function reset() {
    state.player = makePlayer();
    state.enemies = []; state.bullets = []; state.ebullets = []; state.pickups = [];
    state.gates = []; state.gateOpen = false;
    state.zone = 0; state.wave = 1; state.zoneTimer = ZONES[0].timer; state.collapse = false;
    state.collapseT = 0; state.zoneTime = 0; state.quests = makeQuests(0); state.questDone = 0;
    state.score = 0; state.combo = 0; state.comboT = 0; state.kills = 0; state.closeCalls = 0;
    state.salvageRun = 0; state.won = false; state.over = false; state.proximity = [];
    state.proxT = 0; state.surge = false; state.surgeT = 0; state.surgeIn = 8;
    state.stormLaneT = 0; state.surgeSurvived = false;
    state.counters = { salvage: 0, hunters: 0, dashHits: 0, stuns: 0, hullLostZone: 0, wardens: 0 };
    state.decoy = null; state.shake = 0; state.time = 0;
    placeRocks();
    startWave();
    // Opening salvage so the first seconds already pay.
    for (let i = 0; i < 5; i += 1) dropPickup(rng.range(250, 900), rng.range(120, 680), 'salvage');
  }

  function advanceZone(kind) {
    const p = state.player;
    if (kind === 'storm') {
      state.score += 250;
      for (let i = 0; i < 2; i += 1) spawnEnemy('hunter');
    }
    const zt = state.zoneTime;
    state.zoneTime = 0;
    state.zone += 1;
    if (state.zone >= ZONES.length) {
      state.won = true; state.over = true;
      state.score += Math.round(state.zoneTimer) * 10;
      return { zoneTime: zt };
    }
    state.wave = 1;
    state.zoneTimer = ZONES[state.zone].timer + 25;
    state.collapse = false; state.collapseT = 0;
    state.quests = makeQuests(state.zone);
    state.counters.hullLostZone = 0;
    state.gates = []; state.gateOpen = false;
    state.bullets = []; state.ebullets = [];
    p.x = 120; p.y = FIELD.height / 2; p.vx = 0; p.vy = 0;
    p.hull = Math.min(p.maxHull, p.hull + 1);
    placeRocks();
    startWave();
    return { zoneTime: zt };
  }

  function killEnemy(e, index) {
    const def = ENEMY[e.type];
    state.enemies.splice(index, 1);
    state.kills += 1; state.combo += 1; state.comboT = 3;
    addScore(def.score);
    if (e.type === 'hunter') { state.counters.hunters += 1; if (state.counters.hunters >= 6) checkQuest('hunters6'); }
    if (e.type === 'warden') { state.counters.wardens += 1; if (state.counters.wardens >= 2) checkQuest('wardens2'); }
    if (rng.next() < 0.6) dropPickup(e.x, e.y, 'salvage');
    else if (rng.next() < 0.12) dropPickup(e.x, e.y, 'shield');
  }

  function hurtPlayer() {
    const p = state.player;
    if (p.invulnT > 0 || state.over) return 0;
    if (p.shield > 0) { p.shield -= 1; p.invulnT = 0.8; return 1; }
    p.hull -= 1; p.invulnT = 1.2; p.combo = 0; p.noise = Math.min(100, p.noise + 20);
    state.counters.hullLostZone += 1;
    state.shake = 0.35;
    if (p.hull <= 0) { state.over = true; }
    return 2;
  }

  function stepEnemy(e, dt) {
    const p = state.player;
    const d = dist(e.x, e.y, p.x, p.y);
    const hearR = 200 + p.noise * 1.2;
    e.stateT -= dt; e.flashT = Math.max(0, e.flashT - dt);
    const def = ENEMY[e.type];

    if (e.state === 'STUNNED') { if (e.stateT <= 0) { e.state = 'SEARCHING'; e.stateT = 2; } return; }
    if (e.state === 'DISTRACTED' && state.decoy) {
      const dd = dist(e.x, e.y, state.decoy.x, state.decoy.y);
      if (dd > 24) { const a = Math.atan2(state.decoy.y - e.y, state.decoy.x - e.x); e.vx = Math.cos(a) * def.speed; e.vy = Math.sin(a) * def.speed; }
      else { e.vx = 0; e.vy = 0; }
      if (e.stateT <= 0) { e.state = 'PATROL'; e.stateT = 1.5; }
      e.x += e.vx * dt; e.y += e.vy * dt;
      return;
    }

    const seen = d < 460 && !losBlocked(e.x, e.y, p.x, p.y);
    if (seen) { e.lastX = p.x; e.lastY = p.y; e.loseT = 0; } else e.loseT += dt;

    switch (e.state) {
      case 'PATROL': {
        const wd = dist(e.x, e.y, e.wx, e.wy);
        if (wd < 30) { e.wx = rng.range(150, FIELD.width - 150); e.wy = rng.range(100, FIELD.height - 100); }
        else { const a = Math.atan2(e.wy - e.y, e.wx - e.x); e.vx = Math.cos(a) * def.speed * 0.5; e.vy = Math.sin(a) * def.speed * 0.5; }
        if (d < hearR || (seen && d < 300)) { e.state = 'HEARD'; e.stateT = 0.5; }
        break;
      }
      case 'HEARD': if (e.stateT <= 0) { e.state = 'CHASING'; } break;
      case 'CHASING': {
        const a = Math.atan2(p.y - e.y, p.x - e.x);
        let sp = def.speed;
        if (e.type === 'stalker') {
          // Flank: circle the player instead of charging straight in.
          const perp = a + Math.PI / 2 * (e.y > p.y ? 1 : -1);
          const mix = 0.6;
          e.vx = (Math.cos(a) * (1 - mix) + Math.cos(perp) * mix) * sp;
          e.vy = (Math.sin(a) * (1 - mix) + Math.sin(perp) * mix) * sp;
        } else if (e.type === 'warden') {
          // Hold range and shoot.
          const want = 300;
          const dir = d > want + 30 ? 1 : d < want - 30 ? -1 : 0;
          e.vx = Math.cos(a) * sp * dir * 0.8; e.vy = Math.sin(a) * sp * dir * 0.8;
          e.fireT -= dt;
          if (e.fireT <= 0 && seen) {
            e.fireT = 1.7;
            state.ebullets.push({ x: e.x, y: e.y, vx: Math.cos(a) * 260, vy: Math.sin(a) * 260, life: 3 });
          }
        } else {
          e.vx = Math.cos(a) * sp; e.vy = Math.sin(a) * sp;
        }
        if (e.type !== 'warden' && d < 150) { e.state = 'LUNGE'; e.stateT = 0.45; e.lungeX = p.x; e.lungeY = p.y; }
        else if (e.loseT > 2) { e.state = 'SEARCHING'; e.stateT = 2.5; }
        else if (state.gateOpen && d < 420) {
          const g = state.gates[0];
          if (g && dist(p.x, p.y, g.x, g.y) < 220) { e.state = 'CORNERING'; e.stateT = 2; }
        }
        break;
      }
      case 'LUNGE': {
        if (e.stateT > 0.15) { e.vx = 0; e.vy = 0; }
        else {
          const a = Math.atan2(e.lungeY - e.y, e.lungeX - e.x);
          e.vx = Math.cos(a) * 430; e.vy = Math.sin(a) * 430;
          if (e.stateT <= 0) { e.state = 'CHASING'; }
        }
        break;
      }
      case 'SEARCHING': {
        const a = Math.atan2(e.lastY - e.y, e.lastX - e.x);
        e.vx = Math.cos(a) * def.speed * 0.7; e.vy = Math.sin(a) * def.speed * 0.7;
        if (dist(e.x, e.y, e.lastX, e.lastY) < 30 || e.stateT <= 0) { e.state = 'PATROL'; e.stateT = 1.5; }
        if (seen && d < 300) { e.state = 'HEARD'; e.stateT = 0.4; }
        break;
      }
      case 'CORNERING': {
        const g = state.gates[0];
        if (g) {
          const tx = (p.x + g.x) / 2; const ty = (p.y + g.y) / 2;
          const a = Math.atan2(ty - e.y, tx - e.x);
          e.vx = Math.cos(a) * def.speed * 1.15; e.vy = Math.sin(a) * def.speed * 1.15;
        }
        if (d < 120) { e.state = 'LUNGE'; e.stateT = 0.45; e.lungeX = p.x; e.lungeY = p.y; }
        else if (e.stateT <= 0 || !state.gateOpen) { e.state = 'CHASING'; }
        break;
      }
      default: break;
    }
    e.x += e.vx * dt; e.y += e.vy * dt;
    e.x = Math.max(20, Math.min(FIELD.width - 20, e.x));
    e.y = Math.max(20, Math.min(FIELD.height - 20, e.y));
  }

  function step(dt, input, demo) {
    if (state.over) return 0;
    let events = 0;
    const p = state.player;
    state.time += dt; state.zoneTime += dt;
    state.shake = Math.max(0, state.shake - dt);

    // --- countdown ---
    state.zoneTimer -= dt;
    if (state.zoneTimer <= 0 && !state.collapse) { state.collapse = true; state.collapseT = 0; }
    if (state.collapse) {
      state.collapseT += dt;
      if (state.collapseT >= 5) { state.collapseT = 0; const r = hurtPlayer(); if (r) events |= EVENT_HIT; if (state.over) events |= EVENT_OVER; }
    }

    // --- storm surges (zones 2-4) ---
    if (ZONES[state.zone].storm) {
      state.surgeIn -= dt;
      if (state.surgeIn <= 0 && !state.surge) { state.surge = true; state.surgeT = 2.2; state.surgeIn = rng.range(9, 13); }
      if (state.surge) {
        state.surgeT -= dt;
        p.vx += 160 * dt;
        if (state.surgeT <= 0) {
          state.surge = false;
          if (!state.surgeSurvived) { state.surgeSurvived = true; checkQuest('surge'); }
        }
      }
    }

    // --- storm lane: top band, faster + more salvage ---
    const inLane = p.y < 190 && p.y > 40;
    if (inLane) {
      state.stormLaneT += dt;
      if (state.stormLaneT >= 3) checkQuest('stormlane');
    }

    // --- player movement ---
    const speedMul = inLane ? 1.15 : 1;
    if (p.dashT > 0) {
      p.dashT -= dt;
      p.vx = p.dashX * PLAYER.dashSpeed; p.vy = p.dashY * PLAYER.dashSpeed;
    } else {
      p.vx += input.mx * PLAYER.accel * dt * speedMul;
      p.vy += input.my * PLAYER.accel * dt * speedMul;
      const sp = Math.hypot(p.vx, p.vy);
      const max = PLAYER.maxSpeed * speedMul;
      if (sp > max) { p.vx *= max / sp; p.vy *= max / sp; }
      p.vx *= Math.pow(0.12, dt); p.vy *= Math.pow(0.12, dt);
    }
    p.x = Math.max(20, Math.min(FIELD.width - 20, p.x + p.vx * dt));
    p.y = Math.max(20, Math.min(FIELD.height - 20, p.y + p.vy * dt));
    p.aim = Math.atan2(input.aimY - p.y, input.aimX - p.x);
    p.stamina = Math.min(100, p.stamina + 12 * dt);
    p.dashCd = Math.max(0, p.dashCd - dt);
    p.invulnT = Math.max(0, p.invulnT - dt);
    p.fireT -= dt;
    p.noise = Math.max(0, p.noise - 10 * dt);
    if (input.dash && p.dashCd <= 0 && p.stamina >= (talentId === 'dash' ? 17 : PLAYER.dashCost) && p.dashT <= 0) {
      const dx = input.mx; const dy = input.my;
      const len = Math.hypot(dx, dy) || 1;
      p.dashX = dx / len; p.dashY = dy / len;
      if (dx === 0 && dy === 0) { p.dashX = Math.cos(p.aim); p.dashY = Math.sin(p.aim); }
      p.dashT = PLAYER.dashTime; p.dashCd = 0.45;
      p.stamina -= talentId === 'dash' ? 17 : PLAYER.dashCost;
      p.noise = Math.min(100, p.noise + 12);
    }
    if (input.fire && p.fireT <= 0) {
      p.fireT = PLAYER.fireRate;
      state.bullets.push({ x: p.x + Math.cos(p.aim) * 22, y: p.y + Math.sin(p.aim) * 22, vx: Math.cos(p.aim) * PLAYER.bulletSpeed, vy: Math.sin(p.aim) * PLAYER.bulletSpeed, life: 1.1 });
      p.noise = Math.min(100, p.noise + 6);
    }

    // --- dash stuns enemies it passes through ---
    if (p.dashT > 0) {
      for (const e of state.enemies) {
        if (e.state !== 'STUNNED' && dist(p.x, p.y, e.x, e.y) < ENEMY[e.type].radius + PLAYER.radius + 6) {
          e.state = 'STUNNED'; e.stateT = 1.2;
          state.counters.dashHits += 1;
          if (state.counters.dashHits >= 3) checkQuest('dash3');
        }
      }
    }

    // --- spawning ---
    if (state.spawnQueue.length > 0) {
      state.spawnT -= dt;
      if (state.spawnT <= 0) { spawnEnemy(state.spawnQueue.shift()); state.spawnT = 0.7; }
    } else if (state.enemies.length === 0 && !state.gateOpen && !state.over) {
      if (state.wave < 3) { state.wave += 1; state.score += 250; startWave(); }
      else openGates();
    }

    // --- enemies ---
    for (const e of state.enemies) stepEnemy(e, dt);

    // --- bullets ---
    for (let i = state.bullets.length - 1; i >= 0; i -= 1) {
      const b = state.bullets[i];
      b.x += b.vx * dt; b.y += b.vy * dt; b.life -= dt;
      let dead = b.life <= 0 || b.x < 0 || b.x > FIELD.width || b.y < 0 || b.y > FIELD.height;
      if (!dead) for (const r of state.rocks) if (b.x > r.x && b.x < r.x + r.w && b.y > r.y && b.y < r.y + r.h) { dead = true; break; }
      if (!dead) {
        for (let j = state.enemies.length - 1; j >= 0; j -= 1) {
          const e = state.enemies[j];
          if (dist(b.x, b.y, e.x, e.y) < ENEMY[e.type].radius + 5) {
            e.hp -= 1; e.flashT = 0.12; dead = true;
            if (e.hp <= 0) killEnemy(e, j);
            break;
          }
        }
      }
      if (dead) state.bullets.splice(i, 1);
    }
    for (let i = state.ebullets.length - 1; i >= 0; i -= 1) {
      const b = state.ebullets[i];
      b.x += b.vx * dt; b.y += b.vy * dt; b.life -= dt;
      let dead = b.life <= 0 || b.x < 0 || b.x > FIELD.width || b.y < 0 || b.y > FIELD.height;
      if (!dead) for (const r of state.rocks) if (b.x > r.x && b.x < r.x + r.w && b.y > r.y && b.y < r.y + r.h) { dead = true; break; }
      if (!dead && dist(b.x, b.y, p.x, p.y) < PLAYER.radius + 5) {
        dead = true;
        const r = hurtPlayer(); if (r) events |= EVENT_HIT; if (state.over) events |= EVENT_OVER;
      }
      if (dead) state.ebullets.splice(i, 1);
    }

    // --- enemy contact + close calls ---
    for (const e of state.enemies) {
      const d = dist(p.x, p.y, e.x, e.y);
      if (d < ENEMY[e.type].radius + PLAYER.radius) {
        const r = hurtPlayer();
        if (r) {
          events |= EVENT_HIT;
          // Knock the enemy back so one touch is not a double hit.
          const a = Math.atan2(e.y - p.y, e.x - p.x);
          e.x += Math.cos(a) * 60; e.y += Math.sin(a) * 60;
          if (state.over) events |= EVENT_OVER;
        }
      } else if (!e.closeCalled && d < 70) {
        e.closeCalled = true; state.closeCalls += 1; addScore(15);
      }
    }

    // --- pickups ---
    state.pickupT = (state.pickupT || 0) - dt;
    if (state.pickupT <= 0) {
      state.pickupT = inLane ? 2.2 : 4;
      const kind = rng.next() < 0.08 ? 'emp' : rng.next() < 0.2 ? 'shield' : rng.next() < 0.3 ? 'decoy' : 'salvage';
      dropPickup(rng.range(80, FIELD.width - 80), rng.range(80, FIELD.height - 80), kind);
    }
    for (let i = state.pickups.length - 1; i >= 0; i -= 1) {
      const pk = state.pickups[i];
      pk.t += dt;
      pk.x += pk.vx * dt; pk.y += pk.vy * dt;
      if (pk.t > 14) { state.pickups.splice(i, 1); continue; }
      if (dist(p.x, p.y, pk.x, pk.y) < PLAYER.radius + 14) {
        state.pickups.splice(i, 1);
        events |= EVENT_PICKUP;
        if (pk.kind === 'salvage') {
          state.combo += 1; state.comboT = 3;
          const v = Math.round(25 * (talentId === 'salvage' ? 1.25 : 1));
          addScore(v);
          state.counters.salvage += 1; state.salvageRun += 1;
          if (state.counters.salvage >= 8) checkQuest('salvage8');
          if (state.counters.salvage >= 10) checkQuest('salvage10');
        } else if (pk.kind === 'shield') { p.shield = Math.min(2, p.shield + 1); }
        else if (pk.kind === 'emp') {
          let n = 0;
          for (const e of state.enemies) if (e.state !== 'STUNNED') { e.state = 'STUNNED'; e.stateT = 1.5; n += 1; }
          state.counters.stuns += n;
          if (state.counters.stuns >= 4) checkQuest('stun4');
        } else if (pk.kind === 'decoy') {
          state.decoy = { x: pk.x, y: pk.y, t: 3 };
          for (const e of state.enemies) if (e.state !== 'STUNNED') { e.state = 'DISTRACTED'; e.stateT = 3; }
        }
      }
    }
    if (state.decoy) { state.decoy.t -= dt; if (state.decoy.t <= 0) state.decoy = null; }

    // --- gates ---
    if (state.gateOpen) {
      for (const g of state.gates) {
        if (dist(p.x, p.y, g.x, g.y) < 52) {
          const zt = advanceZone(g.kind);
          events |= EVENT_GATE | EVENT_ZONE;
          if (state.over) events |= EVENT_OVER;
          break;
        }
      }
    }

    // --- quests that depend on running totals ---
    if (state.score >= 5000) checkQuest('score5000');
    if (state.zoneTimer >= 60 && state.gateOpen) checkQuest('clock60');
    if (state.zone === 2 && state.counters.hullLostZone === 0 && state.gateOpen) checkQuest('nohull');
    if (state.zone === 0) {
      let chased = false;
      for (const e of state.enemies) if (e.state === 'CHASING' || e.state === 'LUNGE') chased = true;
      if (chased) state.counters.seenChased = true;
    }
    // 'Never be chased' completes only when the zone is cleared without ever being chased.
    if (state.quests.some((q) => q.id === 'unseen')) {
      if (state.gateOpen && !state.counters.seenChased) checkQuest('unseen');
    }

    // --- combo decay + proximity sampling ---
    if (state.comboT > 0) { state.comboT -= dt; if (state.comboT <= 0) state.combo = 0; }
    state.proxT -= dt;
    if (state.proxT <= 0) {
      state.proxT = 0.5;
      let m = 999;
      for (const e of state.enemies) m = Math.min(m, dist(p.x, p.y, e.x, e.y));
      state.proximity.push(Math.round(m));
      if (state.proximity.length > 200) state.proximity.shift();
    }

    // Quest events: re-check — checkQuest returns true only on first completion; surface it.
    return events;
  }

  // Wrap step to surface quest completions as events (checkQuest is called inside step).
  const rawStep = step;
  function stepWithEvents(dt, input, demo) {
    const before = state.questDone;
    const ev = rawStep(dt, input, demo);
    return state.questDone > before ? ev | EVENT_QUEST : ev;
  }

  reset();
  return { state, reset, step: stepWithEvents, STATES };
}
