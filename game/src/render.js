// Paints one frame of a run, back to front: the backdrop and doorways, the hazards and hiding
// places, the lantern beam, pickups, Barnaby, the farmer, the knives, particles, and the HUD.
import { FARMER, GROUND_Y, PALETTE as C, VIEW } from './config.js';
import { drawCarvingKnife, drawFarmer, drawHazard, drawPeek, drawPickup, drawTurkey } from './art.js';
import { beamScreenX, knifeBox } from './farmer.js';
import { drawBackdrop, drawDoorway } from './scenery.js';
import { drawParticles } from './particles.js';
import { drawControlsHint, drawHud } from './hud.js';
import { cameraX, CAUGHT, ESCAPED, farmerScreenX } from './world.js';

const W = VIEW.width;
const H = VIEW.height;

function seamsOf(course) {
  const b = course.bounds;
  return [{ x: -Infinity, id: b[0].stage.id }, ...b.slice(1).map((s) => ({ x: s.from, id: s.stage.id })), { x: course.end, id: 'woods' }];
}

function drawBeam(g, world) {
  const f = world.farmer;
  if (!f.search) return;
  g.save();
  g.fillStyle = 'rgba(10,8,20,0.38)';
  g.fillRect(0, 0, W, H);
  const bx = beamScreenX(f);
  if (bx !== null) {
    // The lantern's cone, from behind and above, sweeping across the floor.
    const half = FARMER.beamWidth / 2;
    const grad = g.createLinearGradient(bx, 0, bx, GROUND_Y);
    grad.addColorStop(0, 'rgba(255,225,140,0.05)');
    grad.addColorStop(1, 'rgba(255,225,140,0.55)');
    g.fillStyle = grad;
    g.beginPath();
    g.moveTo(bx - 60, -20);
    g.lineTo(bx - 10, -20);
    g.lineTo(bx + half, GROUND_Y + 30);
    g.lineTo(bx - half, GROUND_Y + 30);
    g.closePath();
    g.fill();
    g.fillStyle = 'rgba(255,240,180,0.35)';
    g.beginPath();
    g.ellipse(bx, GROUND_Y + 6, half, 14, 0, 0, Math.PI * 2);
    g.fill();
  }
  g.restore();
}

export function drawPlay(g, world, particles, best, time) {
  const cam = cameraX(world);
  g.save();
  if (world.shake > 0) g.translate((Math.sin(time * 90) * world.shake) * 18, (Math.cos(time * 70) * world.shake) * 10);

  drawBackdrop(g, cam, seamsOf(world.course), time);
  for (const d of world.course.doors) {
    const sx = d.x - cam;
    if (sx > -140 && sx < W + 140) drawDoorway(g, sx, d.kind);
  }
  // The barn is dim away from its light shafts.
  const stageId = world.course.bounds[world.stageIndex].stage.id;
  if (stageId === 'barn') {
    const v = g.createRadialGradient(W / 2, H / 2, 200, W / 2, H / 2, 620);
    v.addColorStop(0, 'rgba(0,0,0,0)');
    v.addColorStop(1, 'rgba(20,10,5,0.55)');
    g.fillStyle = v;
    g.fillRect(0, 0, W, H);
  }

  for (const h of world.course.hazards) {
    const sx = h.x - cam;
    if (sx > W + 40) break;
    if (sx + h.w < -40) continue;
    drawHazard(g, h, sx, time);
  }

  drawBeam(g, world);

  for (const p of world.course.pickups) {
    if (p.taken) continue;
    const sx = p.x - cam;
    if (sx > -40 && sx < W + 40) drawPickup(g, p, sx, time);
  }

  const t = world.turkey;
  const tx = t.x - cam;
  if (t.hidden) {
    drawPeek(g, tx + 14, GROUND_Y - 30, time);
  } else if (world.phase !== CAUGHT || world.outro < 0.35) {
    const blink = t.invuln > 0 && Math.floor(time * 16) % 2 === 0;
    if (!blink) drawTurkey(g, tx, t.y, t, time, { scared: world.farmer.gap < FARMER.lungeGap * 1.5 || world.farmer.mode === 'rush' });
  }

  let fx = farmerScreenX(world);
  // Searching from far behind, he leans in at the screen's edge with his lantern up.
  if (world.farmer.mode === 'search' && world.phase === 'run') fx = Math.max(fx, 70);
  if (fx > -120 && fx < W + 200) {
    const f = world.farmer;
    const mode = world.phase === CAUGHT ? 'grab' : f.gap < FARMER.lungeGap ? 'lunge' : f.mode;
    drawFarmer(g, fx, f, time, { mode, turkey: world.phase === CAUGHT && world.outro >= 0.35 });
  }

  for (const k of world.farmer.knives) {
    const kb = knifeBox(k);
    const sx = kb.x - cam;
    if (sx < -60 || sx > W + 60) continue;
    // Thrown knives tumble end over end, with a streak behind.
    g.strokeStyle = 'rgba(255,255,255,0.55)';
    g.lineWidth = 3;
    g.beginPath();
    g.moveTo(sx - 50, kb.y + 7);
    g.lineTo(sx, kb.y + 7);
    g.stroke();
    drawCarvingKnife(g, sx + 20, kb.y + 7, k.spin, 1);
  }

  drawParticles(g, particles);

  if (world.flash > 0) {
    g.fillStyle = `rgba(220,40,30,${world.flash})`;
    g.fillRect(-20, -20, W + 40, H + 40);
  }
  g.restore();

  if (world.phase === ESCAPED) {
    g.fillStyle = `rgba(255,236,190,${Math.min(0.6, world.outro * 0.4)})`;
    g.fillRect(0, 0, W, H);
  }
  drawHud(g, world, best);
  drawControlsHint(g, world.time < 7 ? Math.min(1, 7 - world.time) : 0);
  if (world.phase === CAUGHT) {
    g.save();
    g.globalAlpha = Math.min(1, world.outro * 2);
    g.fillStyle = C.cranberry;
    g.font = 'bold 72px "Trebuchet MS", sans-serif';
    g.textAlign = 'center';
    g.strokeStyle = C.ink;
    g.lineWidth = 8;
    g.strokeText('GOTCHA!', W / 2, 260);
    g.fillText('GOTCHA!', W / 2, 260);
    g.restore();
  }
}
