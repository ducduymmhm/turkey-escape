// The heads-up display over a run: score, metres to freedom on a route bar through the three
// stages, Barnaby's feathers (his lives), the sprint stamina, the farmer's distance, warnings for
// incoming knives and searches, the stage banner and the floating score popups.
import { FARMER, PALETTE as C, PX_PER_M, STAGES, TOTAL_METRES, TURKEY, TURKEY_SCREEN_X, VIEW } from './config.js';
import { drawCarvingKnife, rrect } from './art.js';
import { knifeBox, searchWarning } from './farmer.js';
import { cameraX, metres } from './world.js';

const TAU = Math.PI * 2;

function panel(g, x, y, w, h) {
  g.fillStyle = 'rgba(43,26,18,0.72)';
  rrect(g, x, y, w, h, 10);
  g.fill();
  g.strokeStyle = C.gold;
  g.lineWidth = 2;
  g.stroke();
}

export function text(g, s, x, y, size, colour = C.cream, align = 'left', outline = true) {
  g.font = `bold ${size}px "Trebuchet MS", "Segoe UI", sans-serif`;
  g.textAlign = align;
  g.textBaseline = 'middle';
  if (outline) {
    g.strokeStyle = C.ink;
    g.lineWidth = Math.max(3, size / 6);
    g.lineJoin = 'round';
    g.strokeText(s, x, y);
  }
  g.fillStyle = colour;
  g.fillText(s, x, y);
}

function featherIcon(g, x, y, full) {
  g.save();
  g.translate(x, y);
  g.rotate(0.5);
  g.strokeStyle = C.ink;
  g.lineWidth = 2;
  g.fillStyle = full ? C.pumpkin : 'rgba(255,243,220,0.18)';
  g.beginPath();
  g.ellipse(0, 0, 6, 14, 0, 0, TAU);
  g.fill();
  g.stroke();
  g.beginPath();
  g.moveTo(0, -14);
  g.lineTo(0, 18);
  g.stroke();
  g.restore();
}

function routeBar(g, world) {
  const x = 300;
  const y = 18;
  const w = 360;
  panel(g, x - 12, y - 8, w + 24, 50);
  let from = 0;
  const colours = { farm: '#8f8a3e', barn: '#8a4a2a', kitchen: '#b8443a' };
  for (const s of STAGES) {
    const sx = x + (from / TOTAL_METRES) * w;
    const sw = (s.length / TOTAL_METRES) * w;
    g.fillStyle = colours[s.id];
    g.fillRect(sx, y + 4, sw, 10);
    from += s.length;
  }
  g.strokeStyle = C.ink;
  g.lineWidth = 2;
  g.strokeRect(x, y + 4, w, 10);
  const m = Math.min(TOTAL_METRES, metres(world));
  const tx = x + (m / TOTAL_METRES) * w;
  const fm = Math.max(0, m - world.farmer.gap / PX_PER_M);
  const fx = x + (fm / TOTAL_METRES) * w;
  g.fillStyle = '#3d5a8a';
  g.beginPath();
  g.arc(fx, y + 9, 6, 0, TAU);
  g.fill();
  g.stroke();
  g.fillStyle = C.gold;
  g.beginPath();
  g.arc(tx, y + 9, 7, 0, TAU);
  g.fill();
  g.stroke();
  g.fillStyle = '#2f5a2a';
  g.beginPath();
  g.moveTo(x + w + 6, y + 16);
  g.lineTo(x + w + 13, y - 2);
  g.lineTo(x + w + 20, y + 16);
  g.closePath();
  g.fill();
  g.stroke();
  text(g, `${m} m / ${TOTAL_METRES} m to the woods`, x + w / 2, y + 30, 14, C.cream, 'center');
}

function gapMeter(g, world) {
  const f = world.farmer;
  const danger = 1 - Math.min(1, f.gap / 520);
  const x = 18;
  const y = 92;
  panel(g, x - 6, y - 6, 196, 40);
  text(g, 'FARMER', x + 4, y + 8, 13, C.cream);
  g.fillStyle = 'rgba(255,243,220,0.15)';
  g.fillRect(x + 66, y + 2, 116, 12);
  g.fillStyle = danger > 0.75 ? '#ff4a3a' : danger > 0.45 ? C.pumpkin : C.sage;
  g.fillRect(x + 66, y + 2, 116 * danger, 12);
  g.strokeStyle = C.ink;
  g.lineWidth = 2;
  g.strokeRect(x + 66, y + 2, 116, 12);
  const label = f.mode === 'search' ? 'SEARCHING' : f.mode === 'rush' ? 'CHARGING!' : danger > 0.75 ? 'TOO CLOSE!' : danger > 0.45 ? 'GAINING' : 'BEHIND';
  text(g, label, x + 124, y + 24, 11, danger > 0.75 || f.mode === 'rush' ? '#ffb0a0' : C.cream, 'center', false);
}

function knifeWarnings(g, world) {
  const cam = cameraX(world);
  for (const k of world.farmer.knives) {
    const kb = knifeBox(k);
    const sx = kb.x - cam;
    if (sx > 10) continue;
    const eta = (world.turkey.x - kb.x) / Math.max(1, k.speed - world.turkey.speed);
    const pulse = 0.6 + 0.4 * Math.sin(world.time * 25);
    g.save();
    g.globalAlpha = pulse;
    g.fillStyle = '#ff4a3a';
    rrect(g, 8, kb.y - 18, 92, 36, 10);
    g.fill();
    g.strokeStyle = C.ink;
    g.lineWidth = 3;
    g.stroke();
    g.restore();
    drawCarvingKnife(g, 50, kb.y, 0, 0.9);
    text(g, k.lane === 'high' ? 'DUCK!' : 'JUMP!', 54, kb.y - 26, 15, '#ffe3a0', 'center');
    text(g, `${Math.max(0, eta).toFixed(1)}s`, 108, kb.y, 12, C.cream);
  }
  if (world.farmer.mode === 'windup') text(g, 'HE’S THROWING!', 20, 150, 16, '#ffb0a0');
}

function searchBanner(g, world) {
  const warn = searchWarning(world.farmer);
  if (warn <= 0) return;
  const t = world.turkey;
  g.save();
  g.globalAlpha = 0.7 + 0.3 * Math.sin(world.time * 18);
  panel(g, VIEW.width / 2 - 210, 120, 420, 50);
  text(g, t.hidden ? 'Stay still…' : 'LANTERN! HIDE!  (E / right-click)', VIEW.width / 2, 145, 20, t.hidden ? C.cream : '#ffe3a0', 'center');
  g.restore();
}

export function drawHud(g, world, best) {
  const t = world.turkey;
  // Score and best, top left.
  panel(g, 12, 12, 196, 70);
  text(g, `${world.score}`, 26, 36, 28, C.gold);
  text(g, 'SCORE', 26, 62, 12, C.cream);
  text(g, `BEST ${Math.max(best, world.score)}`, 196, 62, 12, C.cream, 'right');
  text(g, `CORN ${world.stats.corn}`, 196, 36, 14, C.cream, 'right', false);

  routeBar(g, world);

  // Feathers and stamina, top right.
  panel(g, VIEW.width - 228, 12, 216, 70);
  for (let i = 0; i < TURKEY.maxFeathers; i += 1) {
    if (i >= TURKEY.feathers && i >= t.feathers) continue;
    featherIcon(g, VIEW.width - 206 + i * 28, 36, i < t.feathers);
  }
  text(g, 'FEATHERS', VIEW.width - 92, 36, 12, C.cream);
  const sw = 150;
  g.fillStyle = 'rgba(255,243,220,0.15)';
  g.fillRect(VIEW.width - 214, 58, sw, 10);
  g.fillStyle = t.sprinting ? C.gold : '#9fc46a';
  g.fillRect(VIEW.width - 214, 58, sw * (t.stamina / TURKEY.staminaMax), 10);
  g.strokeStyle = C.ink;
  g.lineWidth = 2;
  g.strokeRect(VIEW.width - 214, 58, sw, 10);
  text(g, 'DASH', VIEW.width - 56, 63, 11, C.cream);

  gapMeter(g, world);
  knifeWarnings(g, world);
  searchBanner(g, world);

  // The farmer right behind: a red pulse at the edges.
  if (world.farmer.gap < FARMER.lungeGap * 1.6) {
    const a = (1 - world.farmer.gap / (FARMER.lungeGap * 1.6)) * (0.35 + 0.15 * Math.sin(world.time * 12));
    const grad = g.createLinearGradient(0, 0, 220, 0);
    grad.addColorStop(0, `rgba(220,30,30,${a})`);
    grad.addColorStop(1, 'rgba(220,30,30,0)');
    g.fillStyle = grad;
    g.fillRect(0, 0, 220, VIEW.height);
    text(g, 'HE’S RIGHT BEHIND YOU!', TURKEY_SCREEN_X + 20, 205, 22, '#ffb0a0', 'center');
  }

  // The stage banner.
  if (world.stageBanner > 0) {
    const s = STAGES[world.stageIndex];
    const a = Math.min(1, world.stageBanner * 2, (2.6 - world.stageBanner) * 4);
    g.save();
    g.globalAlpha = a;
    text(g, `STAGE ${world.stageIndex + 1}: ${s.name.toUpperCase()}`, VIEW.width / 2, 215, 34, C.gold, 'center');
    text(g, s.tagline, VIEW.width / 2, 252, 18, C.cream, 'center');
    g.restore();
  }

  // Popups float up from where they happened.
  const cam = cameraX(world);
  for (const p of world.popups) {
    g.save();
    g.globalAlpha = 1 - p.t / 1.1;
    text(g, p.text, p.x - cam + 20, p.y - p.t * 50, 18, p.colour, 'center');
    g.restore();
  }
}

/** The first seconds of a run: the controls, in the corner. */
export function drawControlsHint(g, alpha) {
  if (alpha <= 0) return;
  g.save();
  g.globalAlpha = alpha;
  panel(g, VIEW.width / 2 - 300, VIEW.height - 70, 600, 52);
  text(g, 'SPACE / click: jump (hold to flutter)  ·  S: duck  ·  D / Shift: dash', VIEW.width / 2, VIEW.height - 53, 14, C.cream, 'center', false);
  text(g, 'A: brake  ·  E / right-click: hide  ·  P: pause  ·  M: sound', VIEW.width / 2, VIEW.height - 33, 14, C.cream, 'center', false);
  g.restore();
}
