// The backdrops, layer by layer with parallax: the farmyard at harvest sunset, the dim barn, the
// farmhouse kitchen set for Thursday, and the free woods past the back door. Where two stages meet
// on screen each is clipped to its side and a doorway is drawn on the seam.
import { GROUND_Y, PALETTE as C, VIEW } from './config.js';
import { rrect } from './art.js';

const TAU = Math.PI * 2;
const W = VIEW.width;
const H = VIEW.height;

function hash(n) {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
}

function ink(g, w = 3) {
  g.strokeStyle = C.ink;
  g.lineWidth = w;
  g.lineJoin = 'round';
  g.lineCap = 'round';
}

/** Repeats `draw(i, x)` for every tile of width `step` visible at parallax `factor`. */
function tiles(g, camX, factor, step, draw) {
  const off = camX * factor;
  const first = Math.floor(off / step) - 1;
  for (let i = first; i < first + Math.ceil(W / step) + 3; i += 1) draw(i, i * step - off);
}

function autumnTree(g, x, base, size, seed) {
  ink(g, 3);
  g.fillStyle = C.bark;
  g.beginPath();
  g.moveTo(x - 6 * size, base);
  g.lineTo(x - 3 * size, base - 60 * size);
  g.lineTo(x + 3 * size, base - 60 * size);
  g.lineTo(x + 6 * size, base);
  g.closePath();
  g.fill();
  g.stroke();
  const colours = [C.pumpkin, C.rust, C.gold, C.leaf, C.cranberry];
  for (let k = 0; k < 5; k += 1) {
    g.fillStyle = colours[Math.floor(hash(seed * 7 + k) * colours.length)];
    g.beginPath();
    g.arc(x + (hash(seed + k) - 0.5) * 50 * size, base - 70 * size - hash(seed * 3 + k) * 40 * size, (22 + hash(seed * 5 + k) * 12) * size, 0, TAU);
    g.fill();
    g.stroke();
  }
}

function drawFarm(g, camX, time) {
  const sky = g.createLinearGradient(0, 0, 0, GROUND_Y);
  sky.addColorStop(0, '#f39a5b');
  sky.addColorStop(0.55, '#f7c88a');
  sky.addColorStop(1, '#fde3b0');
  g.fillStyle = sky;
  g.fillRect(0, 0, W, GROUND_Y);
  // A low harvest sun and a few streaky clouds.
  g.fillStyle = 'rgba(255,240,190,0.9)';
  g.beginPath();
  g.arc(720 - camX * 0.01, 170, 58, 0, TAU);
  g.fill();
  g.fillStyle = 'rgba(255,236,210,0.7)';
  tiles(g, camX, 0.04, 420, (i, x) => {
    const y = 70 + hash(i) * 70;
    rrect(g, x, y, 150 + hash(i + 9) * 90, 18, 9);
    g.fill();
  });
  // Far hills, two bands.
  ink(g, 3);
  for (const [factor, base, colour, amp] of [
    [0.1, 330, '#c77b4a', 50],
    [0.22, 360, '#9c7a3c', 36],
  ]) {
    g.fillStyle = colour;
    g.beginPath();
    g.moveTo(0, GROUND_Y);
    for (let x = 0; x <= W; x += 24) {
      const wx = x + camX * factor;
      g.lineTo(x, base - Math.sin(wx * 0.004) * amp - Math.sin(wx * 0.011) * amp * 0.4);
    }
    g.lineTo(W, GROUND_Y);
    g.closePath();
    g.fill();
    g.stroke();
  }
  // The farmhouse and silo far off, then rows of autumn trees.
  tiles(g, camX, 0.22, 1400, (i, x) => {
    const bx = x + 300;
    g.fillStyle = C.cranberry;
    g.fillRect(bx, 270, 90, 70);
    g.strokeRect(bx, 270, 90, 70);
    g.beginPath();
    g.moveTo(bx - 10, 272);
    g.lineTo(bx + 45, 236);
    g.lineTo(bx + 100, 272);
    g.closePath();
    g.fillStyle = '#7a1a28';
    g.fill();
    g.stroke();
    g.fillStyle = C.cream;
    g.fillRect(bx + 33, 300, 24, 40);
    g.fillStyle = '#b9b2a6';
    rrect(g, bx + 110, 220, 34, 120, 14);
    g.fill();
    g.stroke();
  });
  tiles(g, camX, 0.45, 170, (i, x) => {
    if (hash(i * 1.3) < 0.35) return;
    autumnTree(g, x + hash(i) * 60, 395, 0.75 + hash(i * 2) * 0.35, i);
  });
  // Ground: an autumn meadow, then the dirt track the chase runs on.
  g.fillStyle = '#8f8a3e';
  g.fillRect(0, 390, W, GROUND_Y - 390);
  g.fillStyle = '#7a7a34';
  tiles(g, camX, 0.8, 26, (i, x) => {
    g.beginPath();
    g.moveTo(x, GROUND_Y - 2);
    g.lineTo(x + 5, GROUND_Y - 14 - hash(i) * 10);
    g.lineTo(x + 10, GROUND_Y - 2);
    g.fill();
  });
  // Pumpkins dotted along the verge.
  tiles(g, camX, 0.8, 260, (i, x) => {
    if (hash(i * 4.1) < 0.5) return;
    ink(g, 2.5);
    g.fillStyle = C.pumpkin;
    g.beginPath();
    g.ellipse(x + 40, GROUND_Y - 10, 16, 11, 0, 0, TAU);
    g.fill();
    g.stroke();
    g.strokeStyle = C.sage;
    g.lineWidth = 3;
    g.beginPath();
    g.moveTo(x + 40, GROUND_Y - 20);
    g.lineTo(x + 44, GROUND_Y - 27);
    g.stroke();
  });
  drawFloor(g, camX, '#a8743f', '#8f5f30');
}

function drawFloor(g, camX, top, dark) {
  ink(g, 3);
  g.fillStyle = top;
  g.fillRect(0, GROUND_Y, W, H - GROUND_Y);
  g.beginPath();
  g.moveTo(0, GROUND_Y);
  g.lineTo(W, GROUND_Y);
  g.stroke();
  g.fillStyle = dark;
  tiles(g, camX, 1, 90, (i, x) => {
    rrect(g, x + hash(i) * 40, GROUND_Y + 18 + hash(i * 3) * 50, 30 + hash(i * 7) * 30, 6, 3);
    g.fill();
  });
}

function drawBarn(g, camX, time) {
  g.fillStyle = '#4a2b1c';
  g.fillRect(0, 0, W, GROUND_Y);
  // Vertical wall planks with gaps that let in the evening light.
  tiles(g, camX, 0.5, 44, (i, x) => {
    g.fillStyle = i % 3 === 0 ? '#5a3522' : i % 3 === 1 ? '#633b25' : '#55321f';
    g.fillRect(x, 0, 42, GROUND_Y);
    g.fillStyle = 'rgba(255,190,110,0.55)';
    if (hash(i) > 0.6) g.fillRect(x + 42, 40, 2, 300);
  });
  // Light shafts through the hayloft window.
  tiles(g, camX, 0.5, 620, (i, x) => {
    g.save();
    g.globalAlpha = 0.16 + 0.04 * Math.sin(time * 1.5 + i);
    g.fillStyle = '#ffd98a';
    g.beginPath();
    g.moveTo(x + 120, 40);
    g.lineTo(x + 190, 40);
    g.lineTo(x + 330, GROUND_Y);
    g.lineTo(x + 180, GROUND_Y);
    g.closePath();
    g.fill();
    g.restore();
    ink(g, 3);
    g.fillStyle = '#ffd98a';
    g.fillRect(x + 120, 30, 70, 50);
    g.strokeRect(x + 120, 30, 70, 50);
    g.beginPath();
    g.moveTo(x + 155, 30);
    g.lineTo(x + 155, 80);
    g.moveTo(x + 120, 55);
    g.lineTo(x + 190, 55);
    g.stroke();
  });
  // Rafters, the hayloft and a row of stalls.
  ink(g, 4);
  g.fillStyle = '#3a2216';
  g.fillRect(0, 100, W, 18);
  g.strokeRect(-4, 100, W + 8, 18);
  tiles(g, camX, 0.75, 300, (i, x) => {
    ink(g, 3);
    g.fillStyle = '#3a2216';
    g.fillRect(x, 118, 16, GROUND_Y - 118);
    g.strokeRect(x, 118, 16, GROUND_Y - 118);
    g.fillStyle = '#6b4226';
    g.fillRect(x + 16, 330, 284, 14);
    g.strokeRect(x + 16, 330, 284, 14);
    g.fillRect(x + 16, 372, 284, 14);
    g.strokeRect(x + 16, 372, 284, 14);
    if (hash(i * 2.2) > 0.5) {
      // A tool board: a hanging horseshoe and a rope coil.
      g.strokeStyle = '#9aa4ab';
      g.lineWidth = 5;
      g.beginPath();
      g.arc(x + 110, 220, 14, 0.3, Math.PI - 0.3, true);
      g.stroke();
      ink(g, 3);
      g.strokeStyle = '#c9a46a';
      g.lineWidth = 6;
      g.beginPath();
      g.arc(x + 200, 230, 18, 0, TAU);
      g.stroke();
    }
  });
  drawFloor(g, camX, '#b8924a', '#94733a');
  // Straw strewn over the boards.
  g.strokeStyle = '#e3c46a';
  g.lineWidth = 2;
  tiles(g, camX, 1, 30, (i, x) => {
    g.beginPath();
    g.moveTo(x, GROUND_Y + 6 + hash(i) * 40);
    g.lineTo(x + 14, GROUND_Y + 2 + hash(i * 5) * 44);
    g.stroke();
  });
}

function drawKitchen(g, camX, time) {
  // Wallpaper: cream with cranberry stripes and a little leaf motif.
  g.fillStyle = '#f6e2c0';
  g.fillRect(0, 0, W, GROUND_Y);
  tiles(g, camX, 0.6, 60, (i, x) => {
    g.fillStyle = 'rgba(158,31,50,0.18)';
    g.fillRect(x, 0, 16, GROUND_Y);
  });
  // A window onto the night, the turkey's goal glimpsed outside; shelves and a calendar.
  tiles(g, camX, 0.6, 720, (i, x) => {
    ink(g, 4);
    g.fillStyle = '#2a2a52';
    g.fillRect(x + 80, 70, 150, 120);
    g.fillStyle = '#f6f0c8';
    g.beginPath();
    g.arc(x + 190, 100, 14, 0, TAU);
    g.fill();
    g.fillStyle = '#1b3a2a';
    for (let k = 0; k < 4; k += 1) {
      g.beginPath();
      g.moveTo(x + 90 + k * 38, 190);
      g.lineTo(x + 108 + k * 38, 140);
      g.lineTo(x + 126 + k * 38, 190);
      g.fill();
    }
    g.strokeRect(x + 80, 70, 150, 120);
    g.beginPath();
    g.moveTo(x + 155, 70);
    g.lineTo(x + 155, 190);
    g.moveTo(x + 80, 130);
    g.lineTo(x + 230, 130);
    g.stroke();
    g.fillStyle = C.cranberry;
    rrect(g, x + 70, 60, 170, 20, 6);
    g.fill();
    g.stroke();
    // The calendar on the wall, with Thursday circled.
    ink(g, 3);
    g.fillStyle = '#fff';
    g.fillRect(x + 330, 90, 76, 90);
    g.strokeRect(x + 330, 90, 76, 90);
    g.fillStyle = C.cranberry;
    g.fillRect(x + 330, 90, 76, 20);
    g.fillStyle = '#fff';
    g.font = 'bold 12px "Trebuchet MS", sans-serif';
    g.textAlign = 'center';
    g.fillText('NOVEMBER', x + 368, 104);
    g.fillStyle = '#9aa4ab';
    for (let r = 0; r < 4; r += 1) for (let c = 0; c < 5; c += 1) g.fillRect(x + 336 + c * 14, 118 + r * 14, 9, 8);
    g.strokeStyle = '#d6283a';
    g.lineWidth = 3;
    g.beginPath();
    g.arc(x + 384, 146, 10, 0, TAU);
    g.stroke();
    // A shelf of jars.
    ink(g, 3);
    g.fillStyle = C.woodDark;
    g.fillRect(x + 470, 150, 190, 10);
    g.strokeRect(x + 470, 150, 190, 10);
    const jars = [C.cranberry, C.gold, C.pumpkin, C.sage];
    for (let k = 0; k < 4; k += 1) {
      g.fillStyle = jars[k];
      rrect(g, x + 482 + k * 44, 112, 30, 38, 6);
      g.fill();
      g.stroke();
    }
  });
  // Counter and cabinets along the back wall.
  tiles(g, camX, 0.85, 240, (i, x) => {
    ink(g, 3);
    g.fillStyle = '#c98a4e';
    g.fillRect(x, 300, 236, GROUND_Y - 300);
    g.strokeRect(x, 300, 236, GROUND_Y - 300);
    g.fillStyle = '#dca36a';
    rrect(g, x + 12, 320, 100, 112, 6);
    g.fill();
    g.stroke();
    rrect(g, x + 124, 320, 100, 112, 6);
    g.fill();
    g.stroke();
    g.fillStyle = C.gold;
    g.beginPath();
    g.arc(x + 100, 376, 4, 0, TAU);
    g.arc(x + 136, 376, 4, 0, TAU);
    g.fill();
    g.fillStyle = '#e9dcc8';
    g.fillRect(x - 2, 288, 240, 14);
    g.strokeRect(x - 2, 288, 240, 14);
  });
  // Checkered floor tiles.
  g.fillStyle = C.cream;
  g.fillRect(0, GROUND_Y, W, H - GROUND_Y);
  g.fillStyle = '#b8443a';
  tiles(g, camX, 1, 44, (i, x) => {
    for (let r = 0; r < 3; r += 1) if ((i + r) % 2 === 0) g.fillRect(x, GROUND_Y + r * 30, 44, 30);
  });
  ink(g, 3);
  g.beginPath();
  g.moveTo(0, GROUND_Y);
  g.lineTo(W, GROUND_Y);
  g.stroke();
}

function drawWoods(g, camX, time) {
  const sky = g.createLinearGradient(0, 0, 0, GROUND_Y);
  sky.addColorStop(0, '#5a3a6a');
  sky.addColorStop(0.6, '#e58f5b');
  sky.addColorStop(1, '#f7c88a');
  g.fillStyle = sky;
  g.fillRect(0, 0, W, GROUND_Y);
  g.fillStyle = 'rgba(255,240,200,0.8)';
  for (let k = 0; k < 20; k += 1) g.fillRect(hash(k) * W, hash(k * 3) * 150, 2, 2);
  tiles(g, camX, 0.3, 120, (i, x) => autumnTree(g, x, 400, 1.1 + hash(i) * 0.4, i + 50));
  tiles(g, camX, 0.6, 150, (i, x) => autumnTree(g, x + 40, 440, 1.4 + hash(i * 2) * 0.3, i + 90));
  g.fillStyle = '#6b5a2a';
  g.fillRect(0, GROUND_Y, W, H - GROUND_Y);
  drawFloor(g, camX, '#7a6a34', '#5e5028');
}

const DRAW = { farm: drawFarm, barn: drawBarn, kitchen: drawKitchen, woods: drawWoods };

/** Paints the backdrop for the camera at `camX`, stage by stage across the seams in `seams`. */
export function drawBackdrop(g, camX, seams, time) {
  // seams: [{ x, id }] in world order, the id of the stage that begins at x (the first at -Infinity).
  for (let i = 0; i < seams.length; i += 1) {
    const from = seams[i].x - camX;
    const to = i + 1 < seams.length ? seams[i + 1].x - camX : Infinity;
    if (to < 0 || from > W) continue;
    g.save();
    g.beginPath();
    g.rect(Math.max(0, from), 0, Math.min(W, to) - Math.max(0, from), H);
    g.clip();
    DRAW[seams[i].id](g, camX, time);
    g.restore();
  }
}

/** The doorway on a seam, drawn in front of the backdrop and behind the cast. */
export function drawDoorway(g, sx, kind) {
  ink(g, 4);
  const top = 150;
  const colour = kind === 'barn' ? C.cranberry : kind === 'kitchen' ? '#c98a4e' : '#5a3a22';
  g.fillStyle = colour;
  g.fillRect(sx - 40, 0, 40, GROUND_Y);
  g.strokeRect(sx - 40, -4, 40, GROUND_Y + 4);
  g.fillRect(sx - 40, top - 30, 120, 30);
  g.strokeRect(sx - 40, top - 30, 120, 30);
  g.fillStyle = C.cream;
  g.font = 'bold 18px "Trebuchet MS", sans-serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  const label = kind === 'barn' ? 'BARN' : kind === 'kitchen' ? 'KITCHEN' : 'FREEDOM';
  g.fillText(label, sx + 20, top - 15);
  if (kind === 'woods') {
    // A hand-painted sign at the back door.
    g.fillStyle = C.wood;
    g.fillRect(sx + 30, 300, 8, GROUND_Y - 300);
    g.strokeRect(sx + 30, 300, 8, GROUND_Y - 300);
    g.fillRect(sx - 10, 290, 110, 34);
    g.strokeRect(sx - 10, 290, 110, 34);
    g.fillStyle = C.cream;
    g.font = 'bold 14px "Trebuchet MS", sans-serif';
    g.fillText('WOODS  →', sx + 45, 307);
  }
}
