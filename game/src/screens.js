// The screens around a run: the title with its menu and controls card, the pause overlay, and the
// end screen for caught or escaped with the run's tally, a rank and buttons to run again.
import { PALETTE as C, STAGES, TOTAL_METRES, VIEW } from './config.js';
import { drawFarmer, drawTurkey, rrect } from './art.js';
import { drawBackdrop } from './scenery.js';
import { text } from './hud.js';
import { CAUGHT, metres } from './world.js';

const W = VIEW.width;
const H = VIEW.height;

function button(g, b, hover) {
  g.save();
  g.translate(b.x + b.w / 2, b.y + b.h / 2);
  if (hover) g.scale(1.05, 1.05);
  g.fillStyle = b.primary ? C.pumpkin : C.cream;
  g.strokeStyle = C.ink;
  g.lineWidth = 4;
  rrect(g, -b.w / 2, -b.h / 2, b.w, b.h, 14);
  g.fill();
  g.stroke();
  g.fillStyle = 'rgba(255,255,255,0.25)';
  rrect(g, -b.w / 2 + 6, -b.h / 2 + 5, b.w - 12, b.h / 2 - 6, 10);
  g.fill();
  text(g, b.label, 0, 2, b.primary ? 24 : 18, b.primary ? C.cream : C.ink, 'center', b.primary);
  g.restore();
}

function inside(b, p) {
  return p && p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h;
}

/** The button under a click, or null. */
export function buttonAt(buttons, p) {
  return buttons.find((b) => inside(b, p)) ?? null;
}

function logo(g, x, y, time) {
  g.save();
  g.translate(x, y);
  g.rotate(-0.04 + Math.sin(time * 1.5) * 0.015);
  g.fillStyle = C.cranberry;
  g.strokeStyle = C.ink;
  g.lineWidth = 5;
  rrect(g, -300, -62, 600, 124, 26);
  g.fill();
  g.stroke();
  g.strokeStyle = C.gold;
  g.lineWidth = 3;
  rrect(g, -288, -50, 576, 100, 18);
  g.stroke();
  text(g, 'NOT ON THE MENU!', 0, -12, 56, C.gold, 'center');
  text(g, 'Barnaby’s Great Thanksgiving Getaway', 0, 34, 20, C.cream, 'center');
  g.restore();
}

export function titleButtons(muted) {
  return [
    { id: 'start', label: 'RUN FOR IT!', x: W / 2 - 130, y: 300, w: 260, h: 60, primary: true },
    { id: 'sound', label: muted ? 'SOUND: OFF' : 'SOUND: ON', x: W / 2 - 130, y: 372, w: 260, h: 42 },
  ];
}

export function drawTitle(g, time, best, buttons, mouse) {
  const camX = time * 60;
  drawBackdrop(g, camX, [{ x: -Infinity, id: 'farm' }], time);
  g.fillStyle = 'rgba(43,26,18,0.18)';
  g.fillRect(0, 0, W, H);
  // Barnaby runs, the farmer gives chase with knife and fork.
  const run = time * 14;
  drawFarmer(g, 170 + Math.sin(time * 1.3) * 10, { runPhase: time * 11, pace: 300, mode: 'chase' }, time);
  drawTurkey(g, 740 + Math.sin(time * 2) * 8, 440 - Math.max(0, Math.sin(time * 3)) * 40, { runPhase: run, grounded: Math.sin(time * 3) <= 0, stumble: 0, fluttering: false, ducking: false }, time, { scale: 1.6, scared: true });
  logo(g, W / 2, 140, time);
  for (const b of buttons) button(g, b, inside(b, mouse));
  // The controls card.
  g.fillStyle = 'rgba(43,26,18,0.78)';
  rrect(g, W / 2 - 330, 458, 660, 76, 14);
  g.fill();
  g.strokeStyle = C.gold;
  g.lineWidth = 2;
  g.stroke();
  text(g, 'Escape the farmer from the farmyard, through the barn and the kitchen, to the woods!', W / 2, 474, 15, C.gold, 'center', false);
  text(g, 'SPACE / W / click: jump, hold to flutter    S: duck    D / Shift: dash    A: brake', W / 2, 496, 14, C.cream, 'center', false);
  text(g, 'E / right-click: hide when the lantern sweeps    Time the ovens, dodge the knives!', W / 2, 516, 14, C.cream, 'center', false);
  if (best > 0) text(g, `BEST ${best}`, W - 24, 28, 18, C.gold, 'right');
  text(g, 'ENTER to start', 24, 28, 14, C.cream, 'left');
}

export function drawPause(g) {
  g.fillStyle = 'rgba(43,26,18,0.6)';
  g.fillRect(0, 0, W, H);
  text(g, 'PAUSED', W / 2, H / 2 - 20, 54, C.gold, 'center');
  text(g, 'P or Esc to keep running  ·  M toggles sound', W / 2, H / 2 + 30, 18, C.cream, 'center');
}

/** A title for the run, from how it went. */
export function rankFor(world) {
  const m = metres(world);
  if (world.phase !== CAUGHT) {
    if (world.stats.hits === 0) return 'Untouchable Tom';
    if (world.stats.lost >= 2) return 'Gravy Ghost';
    return 'Free-Range Legend';
  }
  if (m < STAGES[0].length * 0.4) return 'Fresh Out of the Pen';
  if (m < STAGES[0].length) return 'Farmyard Flapper';
  if (m < STAGES[0].length + STAGES[1].length) return 'Barn Stormer';
  return 'So Close to the Back Door';
}

export function endButtons() {
  return [
    { id: 'again', label: 'RUN AGAIN', x: W / 2 + 40, y: 448, w: 220, h: 58, primary: true },
    { id: 'title', label: 'TITLE', x: W / 2 + 280, y: 456, w: 120, h: 44 },
  ];
}

export function drawEnd(g, world, best, newBest, buttons, mouse, time) {
  const caught = world.phase === CAUGHT;
  drawBackdrop(g, time * 20, [{ x: -Infinity, id: caught ? 'kitchen' : 'woods' }], time);
  g.fillStyle = caught ? 'rgba(60,10,10,0.35)' : 'rgba(43,26,18,0.15)';
  g.fillRect(0, 0, W, H);

  if (caught) {
    // The roasting pan waits on the table; the farmer holds Barnaby up by the scruff.
    g.fillStyle = '#7a7f86';
    g.strokeStyle = C.ink;
    g.lineWidth = 4;
    rrect(g, 24, 410, 190, 42, 10);
    g.fill();
    g.stroke();
    text(g, 'ROASTING PAN', 119, 432, 14, C.cream, 'center');
    drawFarmer(g, 300, { runPhase: 0, pace: 0, mode: 'grab' }, time, { turkey: true });
  } else {
    drawTurkey(g, 160 + Math.sin(time * 4) * 6, 452 - Math.abs(Math.sin(time * 5)) * 30, { runPhase: time * 10, grounded: true, stumble: 0, fluttering: Math.sin(time * 5) > 0.5, ducking: false }, time, { scale: 2.2 });
  }

  const px = W / 2 - 60;
  g.fillStyle = 'rgba(43,26,18,0.82)';
  rrect(g, px, 40, 440, 390, 18);
  g.fill();
  g.strokeStyle = C.gold;
  g.lineWidth = 3;
  g.stroke();
  text(g, caught ? 'CAUGHT!' : 'ESCAPED!', px + 220, 88, 54, caught ? '#ff7a5a' : C.gold, 'center');
  text(g, caught ? `Grabbed by ${world.cause === 'the farmer' ? 'the farmer' : 'the farmer after a ' + world.cause}.` : 'Barnaby is free in the woods. Thursday is tofu.', px + 220, 132, 16, C.cream, 'center', false);
  const rows = [
    ['Distance', `${Math.min(TOTAL_METRES, metres(world))} m of ${TOTAL_METRES} m`],
    ['Corn pecked', `${world.stats.corn}`],
    ['Pies grabbed', `${world.stats.pies}`],
    ['Close calls', `${world.stats.closeCalls}`],
    ['Lost the farmer', `${world.stats.lost} times`],
    ['Feathers left', `${Math.max(0, world.turkey.feathers)}`],
  ];
  rows.forEach(([k, v], i) => {
    text(g, k, px + 40, 172 + i * 28, 17, C.cream, 'left', false);
    text(g, v, px + 400, 172 + i * 28, 17, C.gold, 'right', false);
  });
  text(g, `SCORE ${world.score}`, px + 220, 352, 34, C.gold, 'center');
  text(g, newBest ? 'NEW BEST!' : `BEST ${best}`, px + 220, 386, 18, newBest ? '#9fe08a' : C.cream, 'center');
  text(g, `Rank: ${rankFor(world)}`, px + 220, 412, 16, C.cream, 'center', false);
  for (const b of buttons) button(g, b, inside(b, mouse));
  text(g, 'ENTER to run again', W / 2 - 260, 500, 14, C.cream, 'left');
}
