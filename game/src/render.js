// VOIDLIGHT — renderer: neon field, cream UI cards, full HUD, title + results screens.
import { FIELD, ZONES, ENEMY, STATES, TALENTS } from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

const CREAM = '#f7f2e7';
const INK = '#141414';
const PANEL = 'rgba(247,242,231,0.94)';

function fmtTime(s) {
  const v = Math.max(0, Math.ceil(s));
  return `${Math.floor(v / 60)}:${String(v % 60).padStart(2, '0')}`;
}
function fmtNum(n) { return n.toLocaleString('en-US'); }

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const W = FIELD.width, H = FIELD.height;
  canvas.width = W; canvas.height = H;
  // Seeded starfield, fixed for the session.
  const stars = [];
  let s = 1234567;
  const rnd = () => { s = (s * 1103515245 + 12345) & 0x7fffffff; return s / 0x7fffffff; };
  for (let i = 0; i < 130; i += 1) stars.push({ x: rnd() * W, y: rnd() * H, r: rnd() * 1.6 + 0.4, tw: rnd() * 6.28 });

  function rr(x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function card(x, y, w, h, title, accent) {
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.45)'; ctx.shadowBlur = 14; ctx.shadowOffsetY = 4;
    rr(x, y, w, h, 10); ctx.fillStyle = PANEL; ctx.fill();
    ctx.restore();
    ctx.fillStyle = INK; rr(x, y, w, 26, 10); ctx.fill();
    ctx.fillRect(x, y + 14, w, 12);
    ctx.fillStyle = '#fff'; ctx.font = 'bold 12px system-ui, sans-serif';
    ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    ctx.fillText(title, x + 10, y + 14);
    if (accent) { ctx.fillStyle = accent; ctx.fillRect(x + w - 26, y + 8, 16, 10); }
  }

  function drawBackground(state, t) {
    const z = ZONES[state.zone];
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, z.bg[0]); g.addColorStop(1, z.bg[1]);
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    // Stars.
    for (const st of stars) {
      const a = 0.35 + 0.35 * Math.sin(t * 1.5 + st.tw);
      ctx.fillStyle = `rgba(255,255,255,${a.toFixed(2)})`;
      ctx.fillRect(st.x, st.y, st.r, st.r);
    }
    // Faint grid.
    ctx.strokeStyle = 'rgba(255,255,255,0.045)'; ctx.lineWidth = 1;
    for (let x = 0; x <= W; x += 80) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
    for (let y = 0; y <= H; y += 80) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
    // Storm lane: top band, faster current, denser salvage.
    ctx.save();
    ctx.fillStyle = 'rgba(255,255,255,0.05)'; ctx.fillRect(0, 40, W, 150);
    ctx.strokeStyle = z.accent; ctx.globalAlpha = 0.35; ctx.setLineDash([14, 10]);
    ctx.beginPath(); ctx.moveTo(0, 40); ctx.lineTo(W, 40); ctx.moveTo(0, 190); ctx.lineTo(W, 190); ctx.stroke();
    ctx.setLineDash([]); ctx.globalAlpha = 1;
    ctx.fillStyle = z.accent; ctx.font = 'bold 11px system-ui, sans-serif'; ctx.textAlign = 'left';
    ctx.fillText('STORM LANE · +15% SPEED · RICH SALVAGE', 14, 58);
    ctx.restore();
    // Surge warning.
    if (state.surge) {
      ctx.save();
      ctx.fillStyle = 'rgba(255,79,216,0.10)'; ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = '#ff4fd8'; ctx.font = 'bold 22px system-ui, sans-serif'; ctx.textAlign = 'center';
      ctx.fillText('⚡ STORM SURGE — HOLD ON ⚡', W / 2, 120);
      ctx.restore();
    }
  }

  function drawRocks(state) {
    for (const r of state.rocks) {
      ctx.save();
      ctx.translate(r.x + r.w / 2, r.y + r.h / 2); ctx.rotate(r.rot);
      ctx.fillStyle = '#1b2133'; rr(-r.w / 2, -r.h / 2, r.w, r.h, 12); ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.22)'; ctx.lineWidth = 2; ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.06)';
      rr(-r.w / 2 + 8, -r.h / 2 + 8, r.w - 16, 10, 5); ctx.fill();
      ctx.restore();
    }
  }

  function drawGates(state, t) {
    if (!state.gateOpen) return;
    for (const g of state.gates) {
      const col = g.kind === 'storm' ? '#ff4fd8' : '#22e6ff';
      ctx.save();
      ctx.translate(g.x, g.y);
      for (let i = 0; i < 3; i += 1) {
        ctx.beginPath();
        ctx.arc(0, 0, 46 - i * 10, t * 2 + i, t * 2 + i + Math.PI * 1.4);
        ctx.strokeStyle = col; ctx.globalAlpha = 0.9 - i * 0.25; ctx.lineWidth = 5 - i; ctx.stroke();
      }
      ctx.globalAlpha = 1;
      ctx.fillStyle = col; ctx.beginPath(); ctx.arc(0, 0, 10 + Math.sin(t * 4) * 2, 0, 6.29); ctx.fill();
      ctx.restore();
      ctx.textAlign = 'center';
      ctx.fillStyle = '#fff'; ctx.font = 'bold 13px system-ui, sans-serif';
      ctx.fillText(g.label, g.x, g.y - 62);
      ctx.fillStyle = col; ctx.font = '11px system-ui, sans-serif';
      ctx.fillText(g.sub, g.x, g.y - 46);
    }
  }

  function drawPickups(state, t) {
    for (const pk of state.pickups) {
      const bob = Math.sin(t * 3 + pk.x) * 3;
      ctx.save(); ctx.translate(pk.x, pk.y + bob);
      if (pk.kind === 'salvage') {
        ctx.rotate(Math.PI / 4);
        ctx.fillStyle = '#ffd23e'; ctx.shadowColor = '#ffd23e'; ctx.shadowBlur = 12;
        ctx.fillRect(-7, -7, 14, 14);
      } else if (pk.kind === 'shield') {
        ctx.fillStyle = '#4fa8ff'; ctx.shadowColor = '#4fa8ff'; ctx.shadowBlur = 12;
        ctx.beginPath();
        for (let i = 0; i < 6; i += 1) { const a = i * Math.PI / 3; ctx[i === 0 ? 'moveTo' : 'lineTo'](Math.cos(a) * 11, Math.sin(a) * 11); }
        ctx.closePath(); ctx.fill();
      } else if (pk.kind === 'emp') {
        ctx.fillStyle = '#c86bff'; ctx.shadowColor = '#c86bff'; ctx.shadowBlur = 14;
        ctx.beginPath();
        for (let i = 0; i < 10; i += 1) { const a = i * Math.PI / 5 - Math.PI / 2; const r = i % 2 === 0 ? 13 : 5; ctx[i === 0 ? 'moveTo' : 'lineTo'](Math.cos(a) * r, Math.sin(a) * r); }
        ctx.closePath(); ctx.fill();
      } else {
        ctx.fillStyle = '#59ff8a'; ctx.shadowColor = '#59ff8a'; ctx.shadowBlur = 10;
        ctx.beginPath(); ctx.arc(0, 0, 10, 0, 6.29); ctx.fill();
        ctx.fillStyle = '#0b2b16'; ctx.font = 'bold 10px system-ui'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText('D', 0, 1);
      }
      ctx.restore();
    }
    if (state.decoy) {
      ctx.save();
      ctx.strokeStyle = '#59ff8a'; ctx.setLineDash([6, 6]); ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(state.decoy.x, state.decoy.y, 26 + Math.sin(t * 5) * 4, 0, 6.29); ctx.stroke();
      ctx.restore();
    }
  }

  function drawPlayer(state, t) {
    const p = state.player;
    if (p.invulnT > 0 && Math.floor(t * 12) % 2 === 0) return; // blink while invulnerable
    ctx.save();
    ctx.translate(p.x, p.y);
    if (p.dashT > 0) {
      ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(-p.dashX * 34, -p.dashY * 34); ctx.lineTo(0, 0); ctx.stroke();
    }
    ctx.rotate(p.aim);
    // Thrust flame.
    const fl = 12 + Math.sin(t * 30) * 4 + Math.hypot(p.vx, p.vy) * 0.03;
    ctx.fillStyle = '#ff9d2e';
    ctx.beginPath(); ctx.moveTo(-14, -6); ctx.lineTo(-14 - fl, 0); ctx.lineTo(-14, 6); ctx.closePath(); ctx.fill();
    // Hull.
    ctx.fillStyle = '#eaf6ff'; ctx.shadowColor = '#22e6ff'; ctx.shadowBlur = 16;
    ctx.beginPath(); ctx.moveTo(20, 0); ctx.lineTo(-12, -12); ctx.lineTo(-6, 0); ctx.lineTo(-12, 12); ctx.closePath(); ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#ff4fd8'; ctx.beginPath(); ctx.arc(2, 0, 4.5, 0, 6.29); ctx.fill();
    ctx.restore();
    if (p.shield > 0) {
      ctx.save();
      ctx.strokeStyle = 'rgba(79,168,255,0.8)'; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.arc(p.x, p.y, 26 + Math.sin(t * 3) * 2, 0, 6.29); ctx.stroke();
      ctx.restore();
    }
  }

  function drawEnemies(state, t) {
    for (const e of state.enemies) {
      const def = ENEMY[e.type];
      ctx.save();
      ctx.translate(e.x, e.y);
      const flash = e.flashT > 0;
      ctx.fillStyle = flash ? '#ffffff' : def.color;
      ctx.shadowColor = def.color; ctx.shadowBlur = flash ? 22 : 12;
      if (e.type === 'drifter') {
        ctx.rotate(Math.PI / 4); ctx.fillRect(-11, -11, 22, 22);
      } else if (e.type === 'hunter') {
        ctx.rotate(Math.atan2(e.vy, e.vx) || 0);
        ctx.beginPath(); ctx.moveTo(18, 0); ctx.lineTo(-12, -11); ctx.lineTo(-6, 0); ctx.lineTo(-12, 11); ctx.closePath(); ctx.fill();
      } else if (e.type === 'stalker') {
        ctx.beginPath(); ctx.arc(0, 0, 15, 0.4, Math.PI * 2 - 0.4); ctx.lineTo(0, 0); ctx.closePath(); ctx.fill();
      } else {
        ctx.beginPath();
        for (let i = 0; i < 6; i += 1) { const a = i * Math.PI / 3; ctx[i === 0 ? 'moveTo' : 'lineTo'](Math.cos(a) * 19, Math.sin(a) * 19); }
        ctx.closePath(); ctx.fill();
      }
      ctx.shadowBlur = 0;
      // State ring: telegraphs the intent.
      const stateColor = e.state === 'LUNGE' ? '#ff2e2e' : e.state === 'CHASING' ? '#ffb02e' : e.state === 'STUNNED' ? '#c86bff' : 'rgba(255,255,255,0.5)';
      ctx.strokeStyle = stateColor; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(0, 0, 24, 0, 6.29); ctx.stroke();
      if (e.state === 'LUNGE' && e.stateT > 0.15) {
        ctx.strokeStyle = '#ff2e2e'; ctx.setLineDash([5, 5]);
        ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(e.lungeX - e.x, e.lungeY - e.y); ctx.stroke();
        ctx.setLineDash([]);
      }
      // HP pips for tough enemies.
      if (def.hp > 1) {
        ctx.fillStyle = '#fff';
        for (let i = 0; i < def.hp; i += 1) ctx.fillRect(-10 + i * 9, -32, 7, 4);
        ctx.fillStyle = def.color;
        for (let i = 0; i < e.hp; i += 1) ctx.fillRect(-10 + i * 9, -32, 7, 4);
      }
      ctx.restore();
      // Tiny state label above the drone.
      ctx.fillStyle = 'rgba(255,255,255,0.85)'; ctx.font = 'bold 9px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(e.state, e.x, e.y - 28);
    }
  }

  function drawBullets(state) {
    ctx.save();
    for (const b of state.bullets) {
      ctx.strokeStyle = '#aef7ff'; ctx.lineWidth = 3; ctx.shadowColor = '#22e6ff'; ctx.shadowBlur = 8;
      ctx.beginPath(); ctx.moveTo(b.x - b.vx * 0.02, b.y - b.vy * 0.02); ctx.lineTo(b.x, b.y); ctx.stroke();
    }
    for (const b of state.ebullets) {
      ctx.fillStyle = '#ff5a3c'; ctx.shadowColor = '#ff5a3c'; ctx.shadowBlur = 10;
      ctx.beginPath(); ctx.arc(b.x, b.y, 5, 0, 6.29); ctx.fill();
    }
    ctx.restore();
  }

  function drawMinimap(state) {
    const mw = 190, mh = 110, mx = W - mw - 16, my = H - mh - 16;
    ctx.save();
    rr(mx, my, mw, mh, 8); ctx.fillStyle = 'rgba(10,14,28,0.82)'; ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 1; ctx.stroke();
    const sx = mw / W, sy = mh / H;
    ctx.fillStyle = 'rgba(255,255,255,0.25)';
    for (const r of state.rocks) ctx.fillRect(mx + r.x * sx, my + r.y * sy, Math.max(2, r.w * sx), Math.max(2, r.h * sy));
    for (const g of state.gates) { ctx.fillStyle = g.kind === 'storm' ? '#ff4fd8' : '#22e6ff'; ctx.beginPath(); ctx.arc(mx + g.x * sx, my + g.y * sy, 4, 0, 6.29); ctx.fill(); }
    for (const e of state.enemies) { ctx.fillStyle = ENEMY[e.type].color; ctx.beginPath(); ctx.arc(mx + e.x * sx, my + e.y * sy, 2.5, 0, 6.29); ctx.fill(); }
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(mx + state.player.x * sx, my + state.player.y * sy, 3.5, 0, 6.29); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.7)'; ctx.font = 'bold 9px system-ui'; ctx.textAlign = 'left';
    ctx.fillText('MAP', mx + 6, my + 12);
    ctx.restore();
  }

  function drawTopBar(state) {
    const z = ZONES[state.zone];
    ctx.save();
    ctx.fillStyle = 'rgba(8,10,20,0.88)'; ctx.fillRect(0, 0, W, 46);
    ctx.fillStyle = z.accent; ctx.fillRect(0, 46, W, 3);
    ctx.textBaseline = 'middle';
    // Left: zone + wave.
    ctx.fillStyle = '#fff'; ctx.font = 'bold 15px system-ui, sans-serif'; ctx.textAlign = 'left';
    ctx.fillText(`ZONE ${state.zone + 1}/4 · ${z.name}`, 14, 24);
    ctx.fillStyle = z.accent; ctx.font = 'bold 12px system-ui, sans-serif';
    ctx.fillText(`WAVE ${state.wave}/3`, 14, 40);
    // Centre: score.
    ctx.fillStyle = '#fff'; ctx.font = 'bold 26px system-ui, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(fmtNum(state.score), W / 2, 22);
    ctx.fillStyle = 'rgba(255,255,255,0.65)'; ctx.font = '11px system-ui, sans-serif';
    ctx.fillText('SCORE', W / 2, 40);
    // Combo.
    if (state.combo > 1) {
      ctx.fillStyle = '#ffd23e'; ctx.font = 'bold 15px system-ui, sans-serif'; ctx.textAlign = 'center';
      ctx.fillText(`COMBO ×${(1 + Math.min(state.combo, 20) * 0.1).toFixed(1)} · ${state.combo} CHAIN`, W / 2 + 190, 24);
    }
    // Right: lives + timer.
    ctx.textAlign = 'right';
    let hx = W - 14;
    for (let i = 0; i < state.player.maxHull; i += 1) {
      ctx.fillStyle = i < state.player.hull ? '#ff4d6d' : 'rgba(255,255,255,0.25)';
      ctx.font = '18px system-ui, sans-serif';
      ctx.fillText('♥', hx, 24); hx -= 22;
    }
    if (state.player.shield > 0) {
      ctx.fillStyle = '#4fa8ff'; ctx.font = 'bold 12px system-ui, sans-serif';
      ctx.fillText(`SHIELD ×${state.player.shield}`, hx - 6, 24);
    }
    const tcol = state.collapse ? '#ff2e2e' : state.zoneTimer < 20 ? '#ffb02e' : '#fff';
    ctx.fillStyle = tcol; ctx.font = 'bold 16px system-ui, sans-serif';
    ctx.fillText(state.collapse ? '⚠ VOID COLLAPSE' : `⏱ ${fmtTime(state.zoneTimer)}`, W - 14, 41);
    ctx.restore();
  }

  function drawLeftPanel(state, bestTimes) {
    const x = 14, y = 210, w = 196;
    const h = 34 + ZONES.length * 24 + 30 + state.quests.length * 22 + 14;
    card(x, y, w, h, 'ZONE PLAN · BEST TIMES', ZONES[state.zone].accent);
    let yy = y + 40;
    ctx.textBaseline = 'middle';
    ZONES.forEach((z, i) => {
      const cur = i === state.zone;
      const done = i < state.zone;
      ctx.fillStyle = cur ? '#141414' : 'rgba(20,20,20,0.55)';
      ctx.font = (cur ? 'bold ' : '') + '12px system-ui, sans-serif'; ctx.textAlign = 'left';
      ctx.fillText(`${done ? '✓' : cur ? '▶' : '·'} ${i + 1} ${z.short}`, x + 10, yy);
      const bt = bestTimes[i];
      ctx.textAlign = 'right';
      ctx.fillText(bt ? fmtTime(bt) : '—', x + w - 10, yy);
      yy += 24;
    });
    yy += 8;
    const zoneDone = state.quests.filter((q) => q.done).length;
    ctx.fillStyle = '#141414'; ctx.font = 'bold 12px system-ui, sans-serif'; ctx.textAlign = 'left';
    ctx.fillText(`SIDE QUESTS ${zoneDone}/${state.quests.length}`, x + 10, yy);
    yy += 20;
    for (const q of state.quests) {
      ctx.fillStyle = q.done ? '#0a7d2e' : 'rgba(20,20,20,0.75)';
      ctx.font = '12px system-ui, sans-serif';
      ctx.fillText(`${q.done ? '☑' : '☐'} ${q.label}`, x + 10, yy);
      yy += 22;
    }
    // Bottom-left meters: stamina / noise.
    const by = H - 118;
    card(14, by, 196, 102, 'SHIP SYSTEMS', null);
    const p = state.player;
    const bar = (label, val, col, yy2) => {
      ctx.fillStyle = 'rgba(20,20,20,0.7)'; ctx.font = 'bold 11px system-ui, sans-serif'; ctx.textAlign = 'left';
      ctx.fillText(label, 24, yy2);
      ctx.fillStyle = 'rgba(20,20,20,0.18)'; rr(24, yy2 + 6, 176, 9, 4); ctx.fill();
      ctx.fillStyle = col; rr(24, yy2 + 6, Math.max(6, 176 * val), 9, 4); ctx.fill();
    };
    bar('STAMINA · SHIFT DASH', p.stamina / 100, '#22e6ff', by + 40);
    bar('NOISE · DRONES HEAR YOU', p.noise / 100, p.noise > 55 ? '#ff2e2e' : '#ffb02e', by + 70);
    ctx.fillStyle = 'rgba(20,20,20,0.6)'; ctx.font = '10px system-ui, sans-serif';
    ctx.fillText(`SALVAGE ${p.salvage} · KILLS ${state.kills} · CLOSE CALLS ${state.closeCalls}`, 24, by + 96);
  }

  function drawRightPanel(state) {
    const x = W - 210, y = 210, w = 196;
    const h = 34 + STATES.length * 20 + 58;
    card(x, y, w, h, 'VOID DRONES — INTENT', '#ff4fd8');
    // Current states across live enemies.
    const live = {};
    let nearest = null; let nd = Infinity;
    for (const e of state.enemies) {
      live[e.state] = (live[e.state] || 0) + 1;
      const d = Math.hypot(e.x - state.player.x, e.y - state.player.y);
      if (d < nd) { nd = d; nearest = e; }
    }
    let yy = y + 40;
    ctx.textBaseline = 'middle';
    for (const s of STATES) {
      const n = live[s] || 0;
      const on = n > 0;
      ctx.fillStyle = on ? '#141414' : 'rgba(20,20,20,0.35)';
      ctx.font = (on ? 'bold ' : '') + '12px system-ui, sans-serif'; ctx.textAlign = 'left';
      ctx.fillText(`${on ? '●' : '○'} ${s}`, x + 10, yy);
      ctx.textAlign = 'right';
      ctx.fillText(n ? `×${n}` : '', x + w - 10, yy);
      yy += 20;
    }
    yy += 6;
    ctx.fillStyle = '#141414'; ctx.font = 'bold 11px system-ui, sans-serif'; ctx.textAlign = 'left';
    if (nearest) {
      ctx.fillText(`NEAREST: ${ENEMY[nearest.type].label}`, x + 10, yy);
      ctx.fillText(`${Math.round(nd)}m · ${nearest.state}`, x + 10, yy + 16);
      // Countdown bar: time until this drone acts.
      const frac = Math.max(0, Math.min(1, nearest.stateT / 2.5));
      ctx.fillStyle = 'rgba(20,20,20,0.18)'; rr(x + 10, yy + 26, w - 20, 7, 3); ctx.fill();
      ctx.fillStyle = '#ff4fd8'; rr(x + 10, yy + 26, Math.max(4, (w - 20) * frac), 7, 3); ctx.fill();
    } else {
      ctx.fillText('NO DRONES NEARBY', x + 10, yy);
    }
    drawMinimap(state);
    // Controls hint, bottom centre.
    ctx.fillStyle = 'rgba(255,255,255,0.75)'; ctx.font = '12px system-ui, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('WASD / ARROWS move · MOUSE aim · CLICK / SPACE fire · SHIFT dash · P pause · M mute', W / 2, H - 10);
  }

  function grade(score) {
    if (score >= 12000) return 'S';
    if (score >= 8000) return 'A';
    if (score >= 4500) return 'B';
    return 'C';
  }

  function drawTitle(state, best, records) {
    const z = ZONES[0];
    ctx.save();
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#070b1a'); g.addColorStop(0.55, '#101a3a'); g.addColorStop(1, '#1a0b2e');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    for (const st of stars) {
      ctx.fillStyle = `rgba(255,255,255,${(0.3 + 0.4 * Math.abs(Math.sin(st.tw))).toFixed(2)})`;
      ctx.fillRect(st.x, st.y, st.r + 0.6, st.r + 0.6);
    }
    // Neon rings decoration.
    ctx.strokeStyle = 'rgba(34,230,255,0.35)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(150, 130, 70, 0, 6.29); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,79,216,0.35)';
    ctx.beginPath(); ctx.arc(1130, 120, 52, 0, 6.29); ctx.stroke();
    ctx.beginPath(); ctx.arc(1150, 680, 90, 0, 6.29); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,178,46,0.3)';
    ctx.beginPath(); ctx.arc(120, 660, 44, 0, 6.29); ctx.stroke();

    ctx.textAlign = 'center';
    ctx.fillStyle = '#22e6ff'; ctx.font = 'bold 15px system-ui, sans-serif';
    ctx.fillText('A NEON ARCADE ESCAPE · 4 ZONES · 8 DRONE STATES · 12 SIDE QUESTS · 3 TALENTS', W / 2, 92);
    ctx.save();
    ctx.shadowColor = '#22e6ff'; ctx.shadowBlur = 34;
    ctx.fillStyle = '#fff'; ctx.font = 'bold 96px system-ui, sans-serif';
    ctx.fillText('VOIDLIGHT', W / 2, 190);
    ctx.restore();
    ctx.fillStyle = '#ff4fd8'; ctx.font = 'bold 20px system-ui, sans-serif';
    ctx.fillText('— OUTRUN THE COLLAPSING VOID —', W / 2, 224);
    ctx.fillStyle = 'rgba(255,255,255,0.92)'; ctx.font = '16px system-ui, sans-serif';
    ctx.fillText('Courier Vex stole the Core\'s last jump charge. The void is collapsing behind her.', W / 2, 262);
    ctx.fillText('Race 4 zones, outsmart drones that telegraph every move, and reach the jump gate.', W / 2, 286);

    // Menu.
    ctx.fillStyle = '#ffd23e'; ctx.font = 'bold 20px system-ui, sans-serif';
    ctx.fillText('▶  START RUN  —  press SPACE or click', W / 2, 336);
    ctx.fillStyle = 'rgba(255,255,255,0.75)'; ctx.font = '15px system-ui, sans-serif';
    ctx.fillText('TALENTS — pick one after every run · HOW TO PLAY — WASD move · mouse aim · SHIFT dash', W / 2, 366);

    // Zone map strip.
    const zx = W / 2 - 340, zy = 400, zw = 170, zh = 92;
    ZONES.forEach((zz, i) => {
      const x = zx + i * zw;
      ctx.save();
      rr(x, zy, zw - 12, zh, 10); ctx.fillStyle = 'rgba(247,242,231,0.95)'; ctx.fill();
      ctx.fillStyle = INK; rr(x, zy, zw - 12, 24, 10); ctx.fill(); ctx.fillRect(x, zy + 12, zw - 12, 12);
      ctx.fillStyle = '#fff'; ctx.font = 'bold 11px system-ui, sans-serif'; ctx.textAlign = 'left';
      ctx.fillText(`${i + 1} · ${zz.name}`, x + 8, zy + 13);
      ctx.fillStyle = zz.accent; ctx.fillRect(x + zw - 30, zy + 7, 14, 10);
      ctx.fillStyle = 'rgba(20,20,20,0.8)'; ctx.font = '12px system-ui, sans-serif';
      ctx.fillText(`⏱ ${fmtTime(zz.timer)}`, x + 8, zy + 44);
      ctx.fillText(`BEST ${records.bestTimes[i] ? fmtTime(records.bestTimes[i]) : '—'}`, x + 8, zy + 64);
      ctx.fillStyle = 'rgba(20,20,20,0.55)'; ctx.font = '11px system-ui, sans-serif';
      ctx.fillText('3 SIDE QUESTS', x + 8, zy + 82);
      ctx.restore();
      if (i < 3) { ctx.fillStyle = '#fff'; ctx.font = 'bold 18px system-ui'; ctx.textAlign = 'center'; ctx.fillText('→', x + zw - 4, zy + 46); }
    });

    // Records panel.
    const rx = W / 2 - 260, ry = 520, rw = 520, rh = 118;
    card(rx, ry, rw, rh, 'RECORDS', '#ffd23e');
    ctx.textBaseline = 'middle';
    const recs = [
      ['BEST SCORE', fmtNum(Math.max(best, records.bestScore || 0))],
      ['RUNS', String(records.runs || 0)],
      ['ZONES CLEARED', String(records.zonesCleared || 0)],
      ['SALVAGE BANKED', fmtNum(records.salvage || 0)],
    ];
    recs.forEach(([label, val], i) => {
      const x = rx + 24 + (i % 2) * 260;
      const y = ry + 48 + Math.floor(i / 2) * 34;
      ctx.fillStyle = 'rgba(20,20,20,0.6)'; ctx.font = '11px system-ui, sans-serif'; ctx.textAlign = 'left';
      ctx.fillText(label, x, y);
      ctx.fillStyle = '#141414'; ctx.font = 'bold 20px system-ui, sans-serif';
      ctx.fillText(val, x, y + 18);
    });
    ctx.fillStyle = 'rgba(255,255,255,0.6)'; ctx.font = '12px system-ui, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('v1.0 · original game · all art, sound and code made for this entry', W / 2, H - 24);
    ctx.restore();
  }

  function drawOver(state, best, records) {
    const p = state.player;
    ctx.save();
    ctx.fillStyle = 'rgba(5,7,16,0.82)'; ctx.fillRect(0, 0, W, H);
    const won = state.won;
    ctx.textAlign = 'center';
    ctx.fillStyle = won ? '#59ff8a' : '#ff5a3c';
    ctx.font = 'bold 54px system-ui, sans-serif';
    ctx.fillText(won ? 'ESCAPED!' : 'LOST IN THE VOID', W / 2, 92);
    ctx.fillStyle = 'rgba(255,255,255,0.9)'; ctx.font = '16px system-ui, sans-serif';
    if (won) ctx.fillText(`Jumped out with ${fmtTime(state.zoneTimer)} to spare — the void never caught Vex.`, W / 2, 122);
    else ctx.fillText(`The void took Vex in ${ZONES[state.zone].name} — zone ${state.zone + 1} of 4.`, W / 2, 122);

    const g = grade(state.score);
    ctx.fillStyle = '#ffd23e'; ctx.font = 'bold 64px system-ui, sans-serif';
    ctx.fillText(`GRADE ${g}`, W / 2, 196);
    ctx.fillStyle = '#fff'; ctx.font = 'bold 30px system-ui, sans-serif';
    ctx.fillText(`FINAL SCORE ${fmtNum(state.score)}`, W / 2, 236);
    ctx.fillStyle = 'rgba(255,255,255,0.7)'; ctx.font = '13px system-ui, sans-serif';
    ctx.fillText(`BEST ${fmtNum(Math.max(best, state.score))}`, W / 2, 260);

    // Tally card.
    const tx = W / 2 - 300, ty = 284, tw = 600, th = 244;
    card(tx, ty, tw, th, 'THE TALLY', '#ffd23e');
    const rows = [
      ['Drone kills', state.kills, state.kills * 100],
      ['Salvage banked', state.salvageRun, state.salvageRun * 25],
      ['Side quests', state.questDone, state.questDone * 200],
      ['Close calls', state.closeCalls, state.closeCalls * 15],
      ['Zones cleared', state.zone, state.zone * 500],
      ['Time bonus', won ? Math.round(state.zoneTimer) : 0, won ? Math.round(state.zoneTimer) * 10 : 0],
    ];
    let yy = ty + 44;
    ctx.textBaseline = 'middle';
    for (const [label, count, pts] of rows) {
      ctx.fillStyle = 'rgba(20,20,20,0.75)'; ctx.font = '13px system-ui, sans-serif'; ctx.textAlign = 'left';
      ctx.fillText(label, tx + 16, yy);
      ctx.textAlign = 'right';
      ctx.fillText(`${fmtNum(count)} → ${fmtNum(pts)} pts`, tx + tw - 16, yy);
      yy += 22;
    }
    // Proximity curve.
    const px = tx + 16, py = ty + th - 46, pw = tw - 32, ph = 30;
    ctx.fillStyle = 'rgba(20,20,20,0.6)'; ctx.font = 'bold 11px system-ui, sans-serif'; ctx.textAlign = 'left';
    ctx.fillText('HOW CLOSE THEY CAME — nearest drone distance over the run (lower = closer)', px, py - 8);
    ctx.strokeStyle = 'rgba(20,20,20,0.2)';
    ctx.strokeRect(px, py, pw, ph);
    const prox = state.proximity.length > 1 ? state.proximity : [400, 300, 200, 350, 150, 250];
    ctx.strokeStyle = '#ff4fd8'; ctx.lineWidth = 2; ctx.beginPath();
    prox.forEach((v, i) => {
      const x = px + (i / (prox.length - 1)) * pw;
      const y = py + ph - Math.min(1, v / 500) * ph;
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    });
    ctx.stroke();
    const minP = Math.min(...prox);
    ctx.fillStyle = '#ff2e2e'; ctx.font = 'bold 11px system-ui, sans-serif';
    ctx.fillText(`CLOSEST ${minP}m`, px + pw - 90, py - 8);

    // Talent pick.
    const ay = ty + th + 18;
    ctx.fillStyle = '#fff'; ctx.font = 'bold 15px system-ui, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('PICK A TALENT FOR YOUR NEXT RUN — press 1 / 2 / 3', W / 2, ay);
    TALENTS.forEach((t, i) => {
      const x = W / 2 - 330 + i * 226;
      ctx.save();
      rr(x, ay + 12, 214, 56, 10); ctx.fillStyle = 'rgba(247,242,231,0.95)'; ctx.fill();
      ctx.strokeStyle = '#ffd23e'; ctx.lineWidth = 2; ctx.stroke();
      ctx.fillStyle = '#141414'; ctx.font = 'bold 13px system-ui, sans-serif'; ctx.textAlign = 'left';
      ctx.fillText(`${i + 1} · ${t.name}`, x + 12, ay + 32);
      ctx.fillStyle = 'rgba(20,20,20,0.7)'; ctx.font = '12px system-ui, sans-serif';
      ctx.fillText(t.desc, x + 12, ay + 52);
      ctx.restore();
    });
    ctx.fillStyle = 'rgba(255,255,255,0.8)'; ctx.font = '15px system-ui, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('SPACE / CLICK — run it again', W / 2, ay + 92);
    ctx.restore();
  }

  function draw(state, screen, best, records, t) {
    ctx.save();
    if (state.shake > 0) {
      // Deterministic shake (seeded by the clock, never Math.random) so shots retake exactly.
      const s = state.shake * 14;
      ctx.translate(Math.sin(t * 47.3) * s, Math.cos(t * 39.1) * s);
    }
    if (screen === SCREEN_TITLE) { drawTitle(state, best, records || { bestTimes: [null, null, null, null] }); ctx.restore(); return; }
    drawBackground(state, t);
    drawRocks(state);
    drawGates(state, t);
    drawPickups(state, t);
    drawEnemies(state, t);
    drawPlayer(state, t);
    drawBullets(state);
    drawTopBar(state);
    drawLeftPanel(state, (records && records.bestTimes) || [null, null, null, null]);
    drawRightPanel(state);
    if (screen === SCREEN_OVER) drawOver(state, best, records || { bestTimes: [null, null, null, null] });
    if (screen === SCREEN_PAUSED) {
      ctx.fillStyle = 'rgba(5,7,16,0.7)'; ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = '#fff'; ctx.font = 'bold 48px system-ui, sans-serif'; ctx.textAlign = 'center';
      ctx.fillText('PAUSED', W / 2, H / 2 - 10);
      ctx.font = '16px system-ui, sans-serif';
      ctx.fillText('P / SPACE to resume · M to mute', W / 2, H / 2 + 26);
    }
    ctx.restore();
  }

  return { draw, SCREEN_TITLE, SCREEN_PLAY, SCREEN_PAUSED, SCREEN_OVER };
}
