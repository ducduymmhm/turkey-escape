// A simple pilot that plays Barnaby by rule: jump what is low, duck what hangs, dodge each knife by
// its lane, brake or dash to slip past an oven between blasts, and dive into hiding when the
// lantern comes out. The screenshot scenes use it to play real runs forward.
import { OVEN, TURKEY } from './config.js';
import { HAZARD_TYPES } from './hazards.js';
import { knifeBox } from './farmer.js';

const CYCLE = OVEN.closed + OVEN.glow + OVEN.blast;

function blastingAt(h, later) {
  const t = (((h.timer + later) % CYCLE) + CYCLE) % CYCLE;
  return t >= OVEN.closed + OVEN.glow - 0.05;
}

/** Whether running at `speed` past this oven meets a blast anywhere on the way. */
function ovenClashes(h, front, back, speed) {
  const arrive = (h.x - 8 - front) / speed;
  const leave = (h.x + h.w + 8 - back) / speed;
  for (let s = Math.max(0, arrive); s <= leave; s += 0.05) if (blastingAt(h, s)) return true;
  return false;
}

export function createPilot(skill = 1) {
  return { skill, holdUntil: -Infinity, duckUntil: -Infinity };
}

export function pilotControls(pilot, world) {
  const t = world.turkey;
  const f = world.farmer;
  const speed = Math.max(120, t.speed || world.speed);
  const front = t.x + TURKEY.width;
  const c = { jumpHeld: false, duck: false, sprint: false, brake: false, jumpPressed: false, hidePressed: false };

  // A search: get to the nearest hiding place and stay in it.
  if (f.search && !f.search.spotted) {
    if (t.hidden) return c;
    for (const h of world.course.hazards) {
      if (h.effect !== 'hide' || h.x + h.w < t.x) continue;
      if (h.x > t.x + 700) break;
      if (t.x + 20 > h.x + 10 && t.x + 26 < h.x + h.w - 10) c.hidePressed = true;
      else c.sprint = h.x - t.x > 200;
      break;
    }
  }

  for (const h of world.course.hazards) {
    if (h.x + h.w < t.x) continue;
    const dist = h.x - front;
    if (dist > speed * 1.4) break;
    const type = HAZARD_TYPES[h.kind];
    if (h.effect === 'fire') {
      if (dist < speed * 1.0 && ovenClashes(h, front, t.x, speed)) {
        if (!ovenClashes(h, front, t.x, speed * TURKEY.sprintBoost) && t.stamina > 1) c.sprint = true;
        else c.brake = true;
      }
      continue;
    }
    if (h.effect === 'hit' && type.place === 'hang') {
      if (dist < 40 * pilot.skill + 10) c.duck = true;
      continue;
    }
    if (h.effect === 'hit' || h.effect === 'mud') {
      const closing = speed - (type.speed ?? 0);
      const lead = closing * (h.h > 80 ? 0.2 : 0.11) * pilot.skill;
      if (dist < lead && dist > -10 && t.grounded) {
        c.jumpPressed = true;
        pilot.holdUntil = h.x + h.w;
      }
    }
  }
  if (!t.grounded && t.x < pilot.holdUntil) c.jumpHeld = true;

  for (const k of f.knives) {
    const kb = knifeBox(k);
    if (kb.x > t.x + TURKEY.width) continue;
    const eta = (t.x - (kb.x + kb.w)) / Math.max(1, k.speed - speed);
    // Already in the air: flutter to stay over a low knife until it has gone by.
    if (k.lane === 'low' && !t.grounded && eta < 0.7 && eta > -0.3) c.jumpHeld = true;
    if (eta < 0.3 * pilot.skill && eta > -0.2) {
      if (k.lane === 'high') {
        c.duck = true;
        c.jumpPressed = false;
      } else if (t.grounded) {
        c.jumpPressed = true;
        pilot.holdUntil = t.x + 120;
      }
    }
  }
  // No dash while a knife is on its way: it only lets the knife catch the flutter's end.
  if (f.knives.some((k) => knifeBox(k).x < t.x)) c.sprint = false;
  if (c.duck) c.jumpHeld = c.jumpHeld && !t.grounded;
  // Keep a lead on the farmer when there is stamina to spare.
  if (!c.brake && f.gap < 220 && t.stamina > 0.8) c.sprint = true;
  return c;
}
