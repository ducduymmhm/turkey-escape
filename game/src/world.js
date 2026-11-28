// One run of the escape: the course, Barnaby, the farmer and the score, stepped together. It
// settles every touch (hazards, knives, ovens, pickups, hiding places), counts the close calls,
// and ends the run as caught or escaped. Events it emits drive the sound, the particles and the HUD.
import { FARMER, PX_PER_M, SPOT, STAGES, TURKEY, TURKEY_SCREEN_X } from './config.js';
import { buildCourse, stageAt } from './course.js';
import { createFarmer, farmerX, knifeBox, updateFarmer } from './farmer.js';
import { HAZARD_TYPES, hazardBox, isDangerous, ovenPhase, overlaps, updateHazard } from './hazards.js';
import { createTurkey, hideTurkey, hurtTurkey, turkeyBox, turkeyPace, unhideTurkey, updateTurkey } from './turkey.js';

export const RUN = 'run';
export const CAUGHT = 'caught';
export const ESCAPED = 'escaped';
const OUTRO = 2.2;

export function createWorld(random) {
  const course = buildCourse(random);
  const turkey = createTurkey(120);
  return {
    random,
    course,
    turkey,
    farmer: createFarmer(random, STAGES[0]),
    phase: RUN,
    outro: 0,
    time: 0,
    stageIndex: 0,
    stageBanner: 2.6,
    speed: STAGES[0].speed,
    score: 0,
    bonus: 0,
    stats: { corn: 0, pies: 0, closeCalls: 0, lost: 0, spotted: 0, hits: 0 },
    popups: [],
    events: [],
    shake: 0,
    flash: 0,
    cause: '',
  };
}

export function metres(world) {
  return Math.max(0, Math.floor((world.turkey.x - 120) / PX_PER_M));
}

export function cameraX(world) {
  return world.turkey.x - TURKEY_SCREEN_X;
}

function popup(world, text, x, y, colour = '#fff3dc') {
  world.popups.push({ text, x, y, colour, t: 0 });
}

function emit(world, type, data = {}) {
  world.events.push({ type, ...data });
}

function hit(world, what) {
  const t = world.turkey;
  if (t.invuln > 0 || t.hidden) return;
  hurtTurkey(t);
  world.stats.hits += 1;
  world.shake = 0.35;
  world.flash = 0.25;
  emit(world, 'hit', { what });
  popup(world, t.feathers > 0 ? 'OUCH!' : 'PLUCKED!', t.x, t.y - 80, '#ffb02e');
  // A stumble hands the farmer ground: he is on Barnaby's tail.
  if (t.feathers <= 0) end(world, CAUGHT, what);
}

function end(world, phase, cause) {
  if (world.phase !== RUN) return;
  world.phase = phase;
  world.cause = cause;
  world.outro = 0;
  if (phase === ESCAPED) {
    world.bonus += 1000 + world.turkey.feathers * 200;
    emit(world, 'escaped');
  } else emit(world, 'caught', { cause });
}

export function totalScore(world) {
  return metres(world) + world.bonus;
}

/** The nearest hiding place the turkey overlaps, if any. */
function hideSpotHere(world) {
  const box = turkeyBox(world.turkey);
  for (const h of world.course.hazards) {
    if (h.x > box.x + 200) break;
    if (h.effect === 'hide' && box.x + box.w > h.x + 8 && box.x < h.x + h.w - 8) return h;
  }
  return null;
}

/** A search-marked hiding place a short run ahead: the farmer raises his lantern when Barnaby nears one. */
function hideAhead(world) {
  const tx = world.turkey.x;
  for (const h of world.course.hazards) {
    if (h.x > tx + 520) break;
    if (h.effect === 'hide' && h.sweep && !h.used && h.x - tx > 150) {
      return h;
    }
  }
  return null;
}

export function stepWorld(world, controls, dt) {
  world.events.length = 0;
  world.time += dt;
  world.shake = Math.max(0, world.shake - dt);
  world.flash = Math.max(0, world.flash - dt);
  world.stageBanner = Math.max(0, world.stageBanner - dt);
  for (const p of world.popups) p.t += dt;
  world.popups = world.popups.filter((p) => p.t < 1.1);

  const t = world.turkey;
  const f = world.farmer;
  if (world.phase !== RUN) {
    world.outro += dt;
    if (world.phase === ESCAPED) {
      t.speed = world.speed * 1.1;
      t.x += t.speed * dt;
      t.runPhase += t.speed * dt * 0.045;
    } else f.gap = Math.max(0, f.gap - 400 * dt);
    return;
  }

  const bound = stageAt(world.course.bounds, t.x);
  if (bound.index !== world.stageIndex) {
    world.stageIndex = bound.index;
    world.stageBanner = 2.6;
    emit(world, 'stage', { index: bound.index });
  }
  const stage = bound.stage;
  world.speed += (stage.speed - world.speed) * Math.min(1, dt * 0.8);

  // Hiding: in or out of a hiding place.
  if (controls.hidePressed) {
    if (t.hidden) {
      unhideTurkey(t);
      emit(world, 'unhide');
    } else {
      const spot = hideSpotHere(world);
      if (spot && t.grounded) {
        hideTurkey(t, spot);
        spot.used = true;
        emit(world, 'hide');
      }
    }
  } else if (t.hidden && (controls.jumpPressed || controls.sprint) && t.hideTimer > 0.25) {
    unhideTurkey(t);
    emit(world, 'unhide');
  }
  // Out of hiding once the search is over and he has gone by.
  if (t.hidden && f.mode !== 'search' && t.hideTimer > 0.6) {
    unhideTurkey(t);
    emit(world, 'unhide');
  }

  const pace = turkeyPace(t, controls, world.speed, dt);
  for (const e of updateTurkey(t, t.hidden ? {} : controls, pace, dt)) emit(world, e);
  t.mud = false;

  const ahead = hideAhead(world);
  for (const e of updateFarmer(f, { turkey: t, stage, random: world.random, hideAhead: ahead !== null }, dt)) {
    if (e.type === 'search' && ahead) ahead.used = true;
    if (e.type === 'spotted') {
      world.stats.spotted += 1;
      popup(world, 'SPOTTED!', t.x - 10, t.y - 90, '#ff5a3c');
      world.shake = 0.2;
    }
    if (e.type === 'lost') {
      world.stats.lost += 1;
      world.bonus += SPOT.lostBonus;
      f.gap = Math.min(FARMER.maxGap, f.gap + 220);
      popup(world, `LOST HIM! +${SPOT.lostBonus}`, t.x - 30, t.y - 90, '#f2b33d');
    }
    emit(world, e.type, e);
  }

  const box = turkeyBox(t);
  for (const h of world.course.hazards) {
    if (h.x > t.x + 1400) break;
    if (h.x + h.w < t.x - 900) continue;
    updateHazard(h, dt);
    if (h.effect === 'fire') {
      const state = ovenPhase(h).state;
      if (state === 'blast' && h.lastState !== 'blast' && Math.abs(h.x - t.x) < 900) emit(world, 'oven', { x: h.x });
      h.lastState = state;
    }
    const hb = hazardBox(h);
    if (h.effect === 'mud' && t.grounded && overlaps(box, hb)) t.mud = true;
    if (isDangerous(h) && overlaps(box, hb, 5)) hit(world, HAZARD_TYPES[h.kind].label);
    else if (h.effect === 'hit' && !h.passed && hb.x + hb.w < box.x) {
      h.passed = true;
      // A clean pass with little room to spare is a close call.
      const room = HAZARD_TYPES[h.kind].place === 'hang' ? hb.y + hb.h - box.y : box.y + box.h - hb.y;
      if (room > -14 && t.invuln <= 0) {
        world.stats.closeCalls += 1;
        world.bonus += SPOT.closeCall;
        popup(world, `CLOSE ONE! +${SPOT.closeCall}`, t.x, t.y - 80);
        emit(world, 'close');
      }
    }
  }

  for (const k of f.knives) {
    const kb = knifeBox(k);
    if (overlaps(box, kb, 3)) {
      if (!t.hidden && t.invuln <= 0) {
        k.done = true;
        hit(world, 'carving knife');
      }
    } else if (!k.near && kb.x > box.x + box.w) {
      k.near = true;
      const miss = k.lane === 'high' ? kb.y + kb.h - box.y : box.y + box.h - kb.y;
      if (miss > -26 && !t.hidden) {
        world.stats.closeCalls += 1;
        world.bonus += SPOT.closeCall;
        popup(world, `NEAR MISS! +${SPOT.closeCall}`, t.x, t.y - 90);
        emit(world, 'close');
      }
    }
  }

  for (const p of world.course.pickups) {
    if (p.taken || p.x > t.x + 200 || p.x + p.w < t.x - 40) continue;
    if (overlaps(box, { x: p.x, y: p.y, w: p.w, h: p.h })) {
      p.taken = true;
      if (p.kind === 'corn') {
        world.stats.corn += 1;
        world.bonus += SPOT.corn;
      } else if (p.kind === 'pie') {
        world.stats.pies += 1;
        world.bonus += SPOT.pie;
        popup(world, `PIE! +${SPOT.pie}`, p.x, p.y - 20, '#f2b33d');
      } else if (p.kind === 'feather') {
        t.feathers = Math.min(TURKEY.maxFeathers, t.feathers + 1);
        popup(world, '+1 FEATHER', p.x, p.y - 20, '#f2b33d');
      }
      emit(world, 'pickup', { kind: p.kind, x: p.x, y: p.y });
    }
  }

  world.score = totalScore(world);
  if (f.gap < FARMER.lungeGap) emit(world, 'close-farmer');
  if (f.gap <= 0) end(world, CAUGHT, 'the farmer');
  if (t.x >= world.course.end) end(world, ESCAPED, '');
}

export function outroDone(world) {
  return world.phase !== RUN && world.outro >= OUTRO;
}

export function farmerScreenX(world) {
  return farmerX(world.farmer, world.turkey) - cameraX(world);
}
