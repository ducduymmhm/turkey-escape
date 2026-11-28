// The cast and the props, drawn in canvas paths with a thick ink outline: Barnaby the turkey,
// Farmer Hollis, every hazard, hiding place and pickup, and the carving knives.
import { GROUND_Y, PALETTE as C } from './config.js';
import { HAZARD_TYPES, ovenPhase } from './hazards.js';

const TAU = Math.PI * 2;

export function rrect(g, x, y, w, h, r) {
  g.beginPath();
  g.moveTo(x + r, y);
  g.arcTo(x + w, y, x + w, y + h, r);
  g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r);
  g.arcTo(x, y, x + w, y, r);
  g.closePath();
}

function blob(g, x, y, rx, ry, fill, rot = 0) {
  g.beginPath();
  g.ellipse(x, y, rx, ry, rot, 0, TAU);
  g.fillStyle = fill;
  g.fill();
  g.stroke();
}

function ink(g, width = 3) {
  g.strokeStyle = C.ink;
  g.lineWidth = width;
  g.lineJoin = 'round';
  g.lineCap = 'round';
}

function shadow(g, x, w, alpha = 0.25) {
  g.fillStyle = `rgba(43,26,18,${alpha})`;
  g.beginPath();
  g.ellipse(x, GROUND_Y + 2, w, 6, 0, 0, TAU);
  g.fill();
}

/** Barnaby, his feet at (x, y), facing right. `t` is the turkey state, `time` for idle motion. */
export function drawTurkey(g, x, y, t, time, opts = {}) {
  const scale = opts.scale ?? 1;
  const duck = t.ducking && t.grounded;
  const air = !t.grounded;
  const run = t.runPhase ?? time * 8;
  g.save();
  if (!opts.noShadow) shadow(g, x + 23, 26 * scale, air ? 0.12 : 0.25);
  g.translate(x + 23 * scale, y);
  g.scale(scale, scale);
  if (t.stumble > 0) g.rotate(-0.35 * Math.sin(t.stumble * 12));
  if (opts.tilt) g.rotate(opts.tilt);
  ink(g, 3);
  const bodyY = duck ? -18 : -32 - (t.grounded ? Math.abs(Math.sin(run)) * 3 : 0);
  const sq = duck ? 0.72 : 1;

  // Legs: a quick scissor while running, tucked in the air.
  g.strokeStyle = '#c46a12';
  g.lineWidth = 4;
  if (!duck) {
    const a = air ? 0.5 : Math.sin(run) * 0.7;
    for (const s of [1, -1]) {
      const ang = a * s;
      g.beginPath();
      g.moveTo(2 * s, bodyY + 14);
      const kx = Math.sin(ang) * 12;
      const fy = air ? bodyY + 26 : 0;
      g.lineTo(kx, fy);
      g.lineTo(kx + 7, fy);
      g.stroke();
    }
  }
  ink(g, 3);

  // Tail fan: bands of rust, pumpkin and cream feathers.
  const fanOpen = t.fluttering ? 1.15 : duck ? 0.7 : 1;
  const bands = [
    [C.cranberry, 40],
    [C.rust, 34],
    [C.pumpkin, 27],
    [C.cream, 19],
  ];
  for (const [colour, r] of bands) {
    for (let i = -3; i <= 3; i += 1) {
      const ang = Math.PI + i * 0.26 * fanOpen - 0.35;
      const fx = -10 + Math.cos(ang) * r * 0.55;
      const fy = bodyY - 6 + Math.sin(ang) * r * sq * 0.9;
      blob(g, fx, fy, 7, r * 0.42, colour, ang + Math.PI / 2);
    }
  }
  // Body.
  blob(g, 0, bodyY, 21, 18 * sq, C.bark);
  g.fillStyle = '#8a5a34';
  g.beginPath();
  g.ellipse(4, bodyY + 4, 13, 10 * sq, 0, 0, TAU);
  g.fill();
  // Wing: a flap while fluttering, a pump while running.
  const flap = t.fluttering ? Math.sin(time * 40) * 0.9 : air ? -0.5 : Math.sin(run) * 0.15;
  g.save();
  g.translate(-2, bodyY - 4);
  g.rotate(flap);
  blob(g, -4, 4, 14, 8, C.woodDark, 0.25);
  g.strokeStyle = C.gold;
  g.lineWidth = 2;
  g.beginPath();
  g.moveTo(-14, 6);
  g.lineTo(4, 3);
  g.stroke();
  g.restore();
  ink(g, 3);

  // Neck and head.
  const hx = duck ? 22 : 16;
  const hy = duck ? bodyY - 6 : bodyY - 26;
  g.fillStyle = '#c9b8a6';
  g.beginPath();
  g.moveTo(8, bodyY - 10);
  g.quadraticCurveTo(hx - 2, hy + 12, hx, hy);
  g.lineTo(hx + 6, hy + 2);
  g.quadraticCurveTo(hx + 4, hy + 16, 16, bodyY - 4);
  g.closePath();
  g.fill();
  g.stroke();
  blob(g, hx + 3, hy, 9, 9, '#d9c6b3');
  // Beak, snood and wattle.
  g.fillStyle = C.gold;
  g.beginPath();
  g.moveTo(hx + 10, hy - 2);
  g.lineTo(hx + 19, hy + 1);
  g.lineTo(hx + 10, hy + 4);
  g.closePath();
  g.fill();
  g.stroke();
  g.fillStyle = '#d6283a';
  g.beginPath();
  g.ellipse(hx + 12, hy + 8, 3.5, 7, 0.2, 0, TAU);
  g.fill();
  g.stroke();
  g.beginPath();
  g.ellipse(hx + 6, hy + 12, 5, 6, 0, 0, TAU);
  g.fill();
  g.stroke();
  // Eye: wide when scared.
  const scared = opts.scared || t.stumble > 0;
  g.fillStyle = '#fff';
  g.beginPath();
  g.arc(hx + 5, hy - 2, scared ? 4.2 : 3.4, 0, TAU);
  g.fill();
  g.stroke();
  g.fillStyle = C.ink;
  g.beginPath();
  g.arc(hx + 6, hy - 2, scared ? 1.6 : 1.8, 0, TAU);
  g.fill();
  if (opts.sweat || scared) {
    g.fillStyle = '#8fd3ff';
    g.beginPath();
    g.ellipse(hx - 6, hy - 10, 2.5, 4, -0.4, 0, TAU);
    g.fill();
  }
  g.restore();
}

/** Two eyes peeking out of a hiding place. */
export function drawPeek(g, x, y, time) {
  const blink = Math.sin(time * 3) > 0.97 ? 0.2 : 1;
  ink(g, 2);
  for (const dx of [0, 12]) {
    g.fillStyle = '#fff';
    g.beginPath();
    g.ellipse(x + dx, y, 4.5, 4.5 * blink, 0, 0, TAU);
    g.fill();
    g.stroke();
    g.fillStyle = C.ink;
    g.beginPath();
    g.arc(x + dx + 1.5, y, 1.8 * blink, 0, TAU);
    g.fill();
  }
}

/** Farmer Hollis, his front edge at x, feet on the ground. */
export function drawFarmer(g, x, f, time, opts = {}) {
  const run = f.runPhase ?? time * 6;
  const mode = opts.mode ?? f.mode;
  const moving = (f.pace ?? 1) > 1;
  g.save();
  shadow(g, x - 30, 34);
  g.translate(x - 32, GROUND_Y);
  const lean = mode === 'rush' || mode === 'lunge' ? 0.22 : moving ? 0.1 : 0;
  g.rotate(lean);
  ink(g, 3);
  const bob = moving ? Math.abs(Math.sin(run)) * 4 : 0;
  // Legs in denim, boots.
  for (const s of [1, -1]) {
    const a = moving ? Math.sin(run) * 0.6 * s : 0;
    g.save();
    g.translate(s * 7, -58 - bob);
    g.rotate(a);
    g.fillStyle = '#3d5a8a';
    rrect(g, -8, 0, 16, 50, 5);
    g.fill();
    g.stroke();
    g.fillStyle = '#4a2a1a';
    rrect(g, -9, 46, 24, 12, 4);
    g.fill();
    g.stroke();
    g.restore();
  }
  const by = -118 - bob;
  // Flannel shirt and overalls.
  g.fillStyle = '#b8322a';
  rrect(g, -24, by, 48, 64, 14);
  g.fill();
  g.stroke();
  g.strokeStyle = 'rgba(43,26,18,0.35)';
  g.lineWidth = 2;
  for (let i = -16; i <= 16; i += 10) {
    g.beginPath();
    g.moveTo(i, by + 4);
    g.lineTo(i, by + 40);
    g.stroke();
  }
  ink(g, 3);
  g.fillStyle = '#3d5a8a';
  rrect(g, -20, by + 26, 40, 40, 8);
  g.fill();
  g.stroke();
  g.fillStyle = C.gold;
  g.beginPath();
  g.arc(-11, by + 32, 3, 0, TAU);
  g.arc(11, by + 32, 3, 0, TAU);
  g.fill();

  // The back arm, then the head, then the front arm with whatever he holds.
  const armBack = mode === 'windup' ? -2.4 : mode === 'search' ? -1.2 : mode === 'lunge' || mode === 'grab' ? -1.5 : moving ? -0.6 + Math.sin(run) * 0.6 : 0.2;
  const armFront = mode === 'lunge' || mode === 'grab' ? -1.45 : mode === 'search' ? -0.4 : moving ? -0.6 - Math.sin(run) * 0.6 : 0.3;
  drawArm(g, -16, by + 10, armBack, '#9a2a22', mode === 'search' ? 'lantern' : mode === 'windup' ? 'knife' : 'none', time);

  // Head: round face, beard, nose, angry brows, straw hat.
  const hy = by - 22;
  blob(g, 2, hy, 19, 20, '#f0c39a');
  g.fillStyle = '#7a5a40';
  g.beginPath();
  g.moveTo(-17, hy + 2);
  g.quadraticCurveTo(-14, hy + 30, 6, hy + 28);
  g.quadraticCurveTo(22, hy + 26, 20, hy + 4);
  g.quadraticCurveTo(10, hy + 14, 2, hy + 12);
  g.quadraticCurveTo(-6, hy + 14, -17, hy + 2);
  g.fill();
  g.stroke();
  blob(g, 16, hy + 1, 6, 5, '#e89a7a');
  g.fillStyle = C.ink;
  g.beginPath();
  g.arc(9, hy - 5, 2.4, 0, TAU);
  g.fill();
  g.lineWidth = 3;
  g.beginPath();
  const brow = mode === 'search' ? -2 : 3;
  g.moveTo(3, hy - 12 + brow);
  g.lineTo(15, hy - 12 - brow);
  g.stroke();
  g.fillStyle = '#e8c36a';
  g.beginPath();
  g.ellipse(2, hy - 16, 30, 7, -0.05, 0, TAU);
  g.fill();
  g.stroke();
  rrect(g, -14, hy - 36, 30, 22, 8);
  g.fill();
  g.stroke();
  g.fillStyle = C.cranberry;
  g.fillRect(-14, hy - 22, 30, 5);
  g.strokeRect(-14, hy - 22, 30, 5);

  drawArm(g, 18, by + 10, armFront, '#b8322a', mode === 'windup' || mode === 'search' ? 'none' : 'fork', time);
  if (opts.turkey) {
    // The catch: Barnaby held up by the front hand.
    g.save();
    g.translate(74, by - 14);
    g.rotate(0.5);
    drawTurkey(g, -23, 30, { runPhase: 0, grounded: false, stumble: 0, fluttering: true, ducking: false }, time, { scale: 0.85, noShadow: true, scared: true });
    g.restore();
  }
  g.restore();
}

function drawArm(g, x, y, angle, colour, holds, time) {
  g.save();
  g.translate(x, y);
  g.rotate(angle);
  ink(g, 3);
  g.fillStyle = colour;
  rrect(g, -7, -4, 14, 44, 7);
  g.fill();
  g.stroke();
  blob(g, 0, 44, 8, 8, '#f0c39a');
  if (holds === 'knife') drawCarvingKnife(g, 0, 48, Math.PI / 2, 1);
  if (holds === 'fork') {
    g.strokeStyle = '#8a8f96';
    g.lineWidth = 3;
    g.beginPath();
    g.moveTo(0, 44);
    g.lineTo(0, 78);
    g.moveTo(-6, 78);
    g.lineTo(-6, 92);
    g.moveTo(6, 78);
    g.lineTo(6, 92);
    g.moveTo(-6, 78);
    g.lineTo(6, 78);
    g.stroke();
  }
  if (holds === 'lantern') {
    const glow = g.createRadialGradient(0, 64, 2, 0, 64, 40);
    glow.addColorStop(0, 'rgba(255,214,120,0.9)');
    glow.addColorStop(1, 'rgba(255,214,120,0)');
    g.fillStyle = glow;
    g.beginPath();
    g.arc(0, 64, 40, 0, TAU);
    g.fill();
    ink(g, 3);
    g.fillStyle = '#ffe9a8';
    rrect(g, -9, 52, 18, 24, 4);
    g.fill();
    g.stroke();
    g.fillStyle = C.ink;
    g.fillRect(-11, 50, 22, 4);
    g.fillRect(-11, 74, 22, 4);
    g.fillStyle = C.fire;
    g.beginPath();
    g.ellipse(0, 64 + Math.sin(time * 20), 3, 6, 0, 0, TAU);
    g.fill();
  }
  g.restore();
}

/** A carving knife centred near (x, y), pointing along `angle`. */
export function drawCarvingKnife(g, x, y, angle, scale = 1) {
  g.save();
  g.translate(x, y);
  g.rotate(angle);
  g.scale(scale, scale);
  ink(g, 2.5);
  g.fillStyle = '#4a2a1a';
  rrect(g, -18, -4, 16, 8, 3);
  g.fill();
  g.stroke();
  g.fillStyle = C.gold;
  g.fillRect(-3, -6, 4, 12);
  g.fillStyle = '#dfe6ea';
  g.beginPath();
  g.moveTo(1, -5);
  g.lineTo(30, -3);
  g.quadraticCurveTo(38, 0, 30, 5);
  g.lineTo(1, 5);
  g.closePath();
  g.fill();
  g.stroke();
  g.strokeStyle = '#ffffff';
  g.lineWidth = 1.5;
  g.beginPath();
  g.moveTo(5, -2);
  g.lineTo(28, -1);
  g.stroke();
  g.restore();
}

export function drawPickup(g, p, sx, time) {
  const y = p.y + Math.sin(time * 4 + p.bob) * 3;
  ink(g, 2.5);
  if (p.kind === 'corn') {
    g.save();
    g.translate(sx + 11, y + 15);
    g.rotate(0.3);
    blob(g, 0, 0, 7, 13, C.gold);
    g.fillStyle = C.mustard;
    for (let i = -8; i <= 8; i += 5) for (const dx of [-3, 2]) g.fillRect(dx, i, 2, 2);
    g.fillStyle = C.sage;
    g.beginPath();
    g.moveTo(0, 13);
    g.quadraticCurveTo(-12, 4, -9, -8);
    g.quadraticCurveTo(-4, 6, 0, 13);
    g.fill();
    g.stroke();
    g.restore();
  } else if (p.kind === 'pie') {
    g.save();
    g.translate(sx, y);
    g.fillStyle = '#e8b06a';
    g.beginPath();
    g.moveTo(0, 26);
    g.lineTo(34, 26);
    g.lineTo(30, 6);
    g.closePath();
    g.fill();
    g.stroke();
    g.fillStyle = C.pumpkin;
    g.beginPath();
    g.moveTo(4, 22);
    g.lineTo(30, 22);
    g.lineTo(28, 10);
    g.closePath();
    g.fill();
    g.fillStyle = C.cream;
    blob(g, 26, 8, 6, 4, C.cream);
    g.restore();
  } else {
    g.save();
    g.translate(sx + 13, y + 17);
    g.rotate(0.5 + Math.sin(time * 3) * 0.2);
    const glow = g.createRadialGradient(0, 0, 2, 0, 0, 30);
    glow.addColorStop(0, 'rgba(255,220,120,0.7)');
    glow.addColorStop(1, 'rgba(255,220,120,0)');
    g.fillStyle = glow;
    g.beginPath();
    g.arc(0, 0, 30, 0, TAU);
    g.fill();
    ink(g, 2.5);
    blob(g, 0, 0, 7, 17, C.pumpkin);
    g.beginPath();
    g.moveTo(0, -17);
    g.lineTo(0, 22);
    g.stroke();
    g.restore();
  }
}

function plank(g, x, y, w, h, colour = C.wood) {
  g.fillStyle = colour;
  rrect(g, x, y, w, h, 3);
  g.fill();
  g.stroke();
}

/** One hazard or hiding place, its left edge at screen x `sx`. */
export function drawHazard(g, h, sx, time) {
  const t = HAZARD_TYPES[h.kind];
  const top = GROUND_Y - h.h;
  ink(g, 3);
  switch (h.kind) {
    case 'fence': {
      plank(g, sx + 4, top, 10, h.h);
      plank(g, sx + h.w - 14, top, 10, h.h);
      plank(g, sx, top + 8, h.w, 9, '#c58a4e');
      plank(g, sx, top + 26, h.w, 9, '#c58a4e');
      break;
    }
    case 'hay':
    case 'crates':
    case 'crates2': {
      if (h.kind === 'hay') {
        g.fillStyle = '#e8c35a';
        rrect(g, sx, top, h.w, h.h, 8);
        g.fill();
        g.stroke();
        g.strokeStyle = '#b88a2a';
        g.lineWidth = 2;
        for (let i = 8; i < h.w; i += 9) {
          g.beginPath();
          g.moveTo(sx + i, top + 4);
          g.lineTo(sx + i - 4, top + h.h - 4);
          g.stroke();
        }
        g.strokeStyle = C.rust;
        g.lineWidth = 3;
        g.strokeRect(sx + 18, top, 6, h.h);
        g.strokeRect(sx + h.w - 24, top, 6, h.h);
      } else {
        const rows = h.kind === 'crates2' ? 2 : 1;
        const ch = h.h / rows;
        for (let r = 0; r < rows; r += 1) {
          const cy = top + r * ch;
          plank(g, sx, cy, h.w, ch, r === 0 ? '#b47a44' : C.wood);
          g.beginPath();
          g.moveTo(sx + 6, cy + 6);
          g.lineTo(sx + h.w - 6, cy + ch - 6);
          g.moveTo(sx + h.w - 6, cy + 6);
          g.lineTo(sx + 6, cy + ch - 6);
          g.stroke();
        }
      }
      break;
    }
    case 'bucket': {
      g.fillStyle = '#8aa0ad';
      g.beginPath();
      g.moveTo(sx, top);
      g.lineTo(sx + h.w, top);
      g.lineTo(sx + h.w - 5, GROUND_Y);
      g.lineTo(sx + 5, GROUND_Y);
      g.closePath();
      g.fill();
      g.stroke();
      g.fillStyle = C.gold;
      blob(g, sx + h.w / 2, top, h.w / 2, 5, C.gold);
      break;
    }
    case 'puddle': {
      g.fillStyle = '#5a3a22';
      g.beginPath();
      g.ellipse(sx + h.w / 2, GROUND_Y + 2, h.w / 2, 9, 0, 0, TAU);
      g.fill();
      g.stroke();
      g.fillStyle = 'rgba(255,243,220,0.25)';
      g.beginPath();
      g.ellipse(sx + h.w / 2 - 20, GROUND_Y, 18, 3, 0, 0, TAU);
      g.fill();
      break;
    }
    case 'haystack':
    case 'haypile': {
      g.fillStyle = '#e3b84e';
      g.beginPath();
      g.moveTo(sx, GROUND_Y);
      g.quadraticCurveTo(sx + 4, top + 10, sx + h.w / 2, top);
      g.quadraticCurveTo(sx + h.w - 4, top + 10, sx + h.w, GROUND_Y);
      g.closePath();
      g.fill();
      g.stroke();
      g.strokeStyle = '#b88a2a';
      g.lineWidth = 2;
      for (let i = 0; i < 9; i += 1) {
        const px = sx + 14 + i * ((h.w - 28) / 8);
        g.beginPath();
        g.moveTo(px, GROUND_Y - 6);
        g.lineTo(px + (i % 2 ? 5 : -5), top + 22 + (i % 3) * 8);
        g.stroke();
      }
      if (h.sweep) hideHint(g, sx + h.w / 2, top - 18, time);
      break;
    }
    case 'table': {
      g.fillStyle = '#c0392b';
      rrect(g, sx, top, h.w, 16, 4);
      g.fill();
      g.stroke();
      g.beginPath();
      g.moveTo(sx + 2, top + 14);
      g.lineTo(sx + h.w - 2, top + 14);
      g.lineTo(sx + h.w + 6, GROUND_Y - 4);
      g.lineTo(sx - 6, GROUND_Y - 4);
      g.closePath();
      g.fill();
      g.stroke();
      g.fillStyle = C.cream;
      for (let i = 0; i < 8; i += 1) for (let j = 0; j < 3; j += 1) if ((i + j) % 2 === 0) g.fillRect(sx + 4 + i * 19, top + 20 + j * 16, 16, 12);
      // A centrepiece on top: a little gourd.
      blob(g, sx + h.w / 2, top - 10, 14, 10, C.pumpkin);
      if (h.sweep) hideHint(g, sx + h.w / 2, top - 40, time);
      break;
    }
    case 'beam':
    case 'pans': {
      const bottom = GROUND_Y - t.clear;
      g.strokeStyle = '#5a5a5a';
      g.lineWidth = 3;
      g.beginPath();
      g.moveTo(sx + 12, 0);
      g.lineTo(sx + 12, bottom - 30);
      g.moveTo(sx + h.w - 12, 0);
      g.lineTo(sx + h.w - 12, bottom - 30);
      g.stroke();
      ink(g, 3);
      if (h.kind === 'beam') {
        plank(g, sx, bottom - 32, h.w, 32, C.woodDark);
        g.fillStyle = C.gold;
        g.fillRect(sx + 6, bottom - 22, h.w - 12, 4);
      } else {
        plank(g, sx, bottom - 40, h.w, 8, '#7a7f86');
        for (let i = 0; i < 3; i += 1) {
          const px = sx + 18 + i * 34;
          const swing = Math.sin(time * 3 + i) * 0.12;
          g.save();
          g.translate(px, bottom - 34);
          g.rotate(swing);
          g.beginPath();
          g.moveTo(0, 0);
          g.lineTo(0, 10);
          g.stroke();
          blob(g, 0, 22, 14, 12, i === 1 ? '#c97a3a' : '#b8662a');
          g.restore();
        }
      }
      break;
    }
    case 'pitchfork': {
      g.strokeStyle = C.woodDark;
      g.lineWidth = 5;
      g.beginPath();
      g.moveTo(sx, GROUND_Y - 6);
      g.lineTo(sx + 44, GROUND_Y - 10);
      g.stroke();
      g.strokeStyle = '#8a8f96';
      g.lineWidth = 3;
      for (let i = 0; i < 4; i += 1) {
        g.beginPath();
        g.moveTo(sx + 44, GROUND_Y - 16 + i * 4);
        g.lineTo(sx + h.w, GROUND_Y - 22 + i * 6);
        g.stroke();
      }
      break;
    }
    case 'pot': {
      g.fillStyle = '#9aa4ab';
      rrect(g, sx, top + 8, h.w, h.h - 8, 8);
      g.fill();
      g.stroke();
      plank(g, sx - 6, top + 4, h.w + 12, 8, '#7a7f86');
      // Steam curls.
      g.strokeStyle = 'rgba(255,255,255,0.7)';
      g.lineWidth = 3;
      for (let i = 0; i < 3; i += 1) {
        const ph = (time * 1.5 + i * 0.33) % 1;
        g.globalAlpha = 1 - ph;
        g.beginPath();
        const px = sx + 14 + i * 15;
        g.moveTo(px, top);
        g.quadraticCurveTo(px + 8 * Math.sin(ph * 6), top - 20 * ph - 6, px, top - 36 * ph - 10);
        g.stroke();
      }
      g.globalAlpha = 1;
      break;
    }
    case 'rollingpin': {
      const spin = -h.timer * 6;
      g.fillStyle = '#d9a56a';
      rrect(g, sx + 10, top, h.w - 20, h.h, 10);
      g.fill();
      g.stroke();
      g.strokeStyle = '#a87440';
      g.lineWidth = 2;
      for (let i = 0; i < 4; i += 1) {
        const px = sx + 14 + (((i * 14 + spin * 6) % 52) + 52) % 52;
        g.beginPath();
        g.moveTo(px, top + 3);
        g.lineTo(px, top + h.h - 3);
        g.stroke();
      }
      ink(g, 3);
      plank(g, sx, top + 8, 12, 10, C.woodDark);
      plank(g, sx + h.w - 12, top + 8, 12, 10, C.woodDark);
      break;
    }
    case 'oven':
      drawOven(g, h, sx, time);
      break;
    default:
      break;
  }
}

function hideHint(g, x, y, time) {
  g.save();
  g.globalAlpha = 0.75 + Math.sin(time * 5) * 0.25;
  g.fillStyle = C.cream;
  g.strokeStyle = C.ink;
  g.lineWidth = 2;
  rrect(g, x - 26, y - 14, 52, 22, 8);
  g.fill();
  g.stroke();
  g.fillStyle = C.ink;
  g.font = 'bold 13px "Trebuchet MS", sans-serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText('HIDE', x, y - 3);
  g.restore();
}

function drawOven(g, h, sx, time) {
  const ph = ovenPhase(h);
  const top = GROUND_Y - 112;
  ink(g, 3);
  // A cast-iron range: body, stove top, a door with a window.
  g.fillStyle = '#3a3438';
  rrect(g, sx, top, h.w, 112, 8);
  g.fill();
  g.stroke();
  plank(g, sx - 6, top - 10, h.w + 12, 12, '#26222a');
  g.fillStyle = '#26222a';
  g.fillRect(sx + 10, top - 26, 12, 16);
  g.fillRect(sx + h.w - 22, top - 26, 12, 16);
  const heat = ph.state === 'closed' ? 0.15 : ph.state === 'glow' ? 0.3 + ph.t * 0.7 : 1;
  g.fillStyle = `rgb(${Math.round(80 + 175 * heat)},${Math.round(40 + 100 * heat)},30)`;
  rrect(g, sx + 18, top + 24, h.w - 36, 54, 6);
  g.fill();
  g.stroke();
  g.fillStyle = C.gold;
  g.fillRect(sx + 26, top + 14, h.w - 52, 5);
  // The warning: the window glows and the dial shakes before the blast.
  if (ph.state === 'glow') {
    g.save();
    g.globalAlpha = 0.5 + 0.5 * Math.sin(time * 30);
    g.fillStyle = '#ffdd55';
    g.font = 'bold 26px "Trebuchet MS", sans-serif';
    g.textAlign = 'center';
    g.fillText('!', sx + h.w / 2, top - 34);
    g.restore();
  }
  if (ph.state === 'blast') {
    // Flames roar up and out in front of the oven.
    const grow = Math.min(1, ph.t * 6) * (ph.t > 0.85 ? (1 - ph.t) / 0.15 : 1);
    for (let i = 0; i < 9; i += 1) {
      const fx = sx + 6 + i * ((h.w - 12) / 8);
      const fh = (120 + 70 * Math.sin(time * 22 + i * 1.7)) * grow;
      const grad = g.createLinearGradient(0, GROUND_Y, 0, GROUND_Y - fh);
      grad.addColorStop(0, '#ff5a1f');
      grad.addColorStop(0.5, '#ffb02e');
      grad.addColorStop(1, 'rgba(255,240,150,0)');
      g.fillStyle = grad;
      g.beginPath();
      g.moveTo(fx - 16, GROUND_Y);
      g.quadraticCurveTo(fx - 12, GROUND_Y - fh * 0.6, fx + Math.sin(time * 15 + i) * 8, GROUND_Y - fh);
      g.quadraticCurveTo(fx + 12, GROUND_Y - fh * 0.6, fx + 16, GROUND_Y);
      g.closePath();
      g.fill();
    }
  }
}
