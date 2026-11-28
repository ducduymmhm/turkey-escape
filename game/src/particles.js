// Small moving bits that sell the action: loose feathers when Barnaby is hit, dust when he lands,
// sparkles on a pickup, and the ambient falling leaves, barn dust and kitchen steam.
import { GROUND_Y, PALETTE as C, VIEW } from './config.js';

const TAU = Math.PI * 2;
const MAX = 260;

export function createParticles(random) {
  return { list: [], random, ambientTimer: 0 };
}

function add(ps, p) {
  if (ps.list.length < MAX) ps.list.push({ life: 1, age: 0, spin: 0, vr: 0, ...p });
}

/** Screen-space bursts, at the turkey's screen position. */
export function burst(ps, kind, x, y) {
  const r = ps.random;
  if (kind === 'feathers') {
    const colours = [C.rust, C.pumpkin, C.cream, C.bark];
    for (let i = 0; i < 12; i += 1) add(ps, { kind: 'feather', x, y, vx: r.range(-160, 160), vy: r.range(-260, -60), g: 260, colour: r.pick(colours), life: r.range(0.9, 1.5), vr: r.range(-6, 6), drag: 2.5 });
  } else if (kind === 'dust') {
    for (let i = 0; i < 6; i += 1) add(ps, { kind: 'dust', x: x + r.range(-14, 14), y, vx: r.range(-80, 20), vy: r.range(-50, -10), g: 0, colour: 'rgba(222,196,150,0.8)', life: 0.45, size: r.range(4, 8), drag: 3 });
  } else if (kind === 'sparkle') {
    for (let i = 0; i < 8; i += 1) {
      const a = (i / 8) * TAU;
      add(ps, { kind: 'spark', x, y, vx: Math.cos(a) * 140, vy: Math.sin(a) * 140, g: 0, colour: C.gold, life: 0.4, size: 3, drag: 4 });
    }
  } else if (kind === 'smoke') {
    for (let i = 0; i < 10; i += 1) add(ps, { kind: 'dust', x: x + r.range(-30, 30), y: y + r.range(-20, 20), vx: r.range(-40, 40), vy: r.range(-90, -30), g: 0, colour: 'rgba(80,70,70,0.6)', life: 0.9, size: r.range(8, 16), drag: 1 });
  }
}

/** Keeps a light fall of the stage's own ambient bits on screen. */
function ambient(ps, stageId, dt, scroll) {
  const r = ps.random;
  ps.ambientTimer -= dt;
  if (ps.ambientTimer > 0) return;
  if (stageId === 'farm' || stageId === 'woods') {
    ps.ambientTimer = 0.18;
    add(ps, { kind: 'leaf', x: r.range(0, VIEW.width + 200), y: -10, vx: r.range(-90, -30), vy: r.range(40, 80), g: 0, colour: r.pick([C.pumpkin, C.rust, C.gold, C.leaf]), life: 7, vr: r.range(-3, 3), sway: r.range(0, 6), scroll: 0.6 });
  } else if (stageId === 'barn') {
    ps.ambientTimer = 0.12;
    add(ps, { kind: 'mote', x: r.range(0, VIEW.width), y: r.range(40, GROUND_Y), vx: r.range(-10, 10), vy: r.range(-12, 6), g: 0, colour: 'rgba(255,225,150,0.7)', life: 3, size: r.range(1.5, 3), scroll: 0.5 });
  } else {
    ps.ambientTimer = 0.3;
    add(ps, { kind: 'mote', x: r.range(0, VIEW.width), y: r.range(260, GROUND_Y), vx: 0, vy: -30, g: 0, colour: 'rgba(255,255,255,0.35)', life: 2.5, size: r.range(5, 10), scroll: 0.85 });
  }
  void scroll;
}

/** `scroll` is how far the camera moved this step, so world-bound bits drift with the scene. */
export function updateParticles(ps, dt, stageId, scroll) {
  ambient(ps, stageId, dt, scroll);
  for (const p of ps.list) {
    p.age += dt;
    if (p.drag) {
      p.vx -= p.vx * p.drag * dt;
      p.vy -= p.vy * p.drag * dt * 0.5;
    }
    p.vy += (p.g ?? 0) * dt;
    p.x += p.vx * dt - scroll * (p.scroll ?? 1);
    p.y += p.vy * dt;
    if (p.sway !== undefined) p.x += Math.sin(p.age * 2 + p.sway) * 30 * dt;
    p.spin += p.vr * dt;
  }
  ps.list = ps.list.filter((p) => p.age < p.life && p.y < VIEW.height + 20 && p.x > -60);
}

export function drawParticles(g, ps) {
  for (const p of ps.list) {
    const fade = Math.max(0, 1 - p.age / p.life);
    g.save();
    g.globalAlpha = p.kind === 'leaf' ? Math.min(1, fade * 3) : fade;
    g.translate(p.x, p.y);
    g.rotate(p.spin);
    g.fillStyle = p.colour;
    if (p.kind === 'feather' || p.kind === 'leaf') {
      g.strokeStyle = C.ink;
      g.lineWidth = 1.5;
      g.beginPath();
      g.ellipse(0, 0, p.kind === 'leaf' ? 7 : 4, p.kind === 'leaf' ? 4 : 10, 0, 0, TAU);
      g.fill();
      g.stroke();
    } else {
      g.beginPath();
      g.arc(0, 0, p.size ?? 3, 0, TAU);
      g.fill();
    }
    g.restore();
  }
}
