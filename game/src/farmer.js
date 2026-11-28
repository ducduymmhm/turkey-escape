// Farmer Hollis, who wants a turkey for Thursday. He chases a little slower than a clean run,
// winds up and throws carving knives (high or low), loses sight of a turkey that gets far ahead
// and searches with his lantern, storms in when he spots one, and reaches out to grab when close.
import { FARMER, GROUND_Y, TURKEY_SCREEN_X, VIEW } from './config.js';

export const LANE_HIGH = 'high';
export const LANE_LOW = 'low';
const SEARCH_WARN = 1.25;
const SEARCH_SWEEP = 2.1;

export function createFarmer(random, stage) {
  return {
    gap: FARMER.startGap,
    mode: 'chase',
    timer: 0,
    throwTimer: random.range(stage.throwEvery[0], stage.throwEvery[1]) * 0.6,
    lane: LANE_LOW,
    knives: [],
    search: null,
    searchCooldown: 4,
    runPhase: 0,
    pace: 0,
  };
}

/** The farmer's world x (his front edge), from the turkey's. */
export function farmerX(f, turkey) {
  return turkey.x - f.gap;
}

export function knifeBox(k) {
  const cy = k.lane === LANE_HIGH ? GROUND_Y - 47 : GROUND_Y - 15;
  return { x: k.x, y: cy - 7, w: 40, h: 14 };
}

/** Starts a lantern search: a warning, then the beam sweeps the screen from behind. */
export function startSearch(f, reason) {
  f.mode = 'search';
  f.search = { t: 0, reason, spotted: false };
  f.searchCooldown = 9;
}

/** The beam's centre in screen x while it sweeps, or null while it is not sweeping. */
export function beamScreenX(f) {
  if (!f.search || f.search.t < SEARCH_WARN) return null;
  const p = (f.search.t - SEARCH_WARN) / SEARCH_SWEEP;
  return -FARMER.beamWidth + p * (VIEW.width + FARMER.beamWidth * 2);
}

export function searchWarning(f) {
  return f.search && f.search.t < SEARCH_WARN ? 1 - f.search.t / SEARCH_WARN : 0;
}

/**
 * One step of the farmer. `ctx` carries the turkey, the stage, the random source and whether a
 * hiding place with a search mark is just ahead. Returns his events for the world to act on.
 */
export function updateFarmer(f, ctx, dt) {
  const { turkey, stage, random } = ctx;
  const events = [];
  f.timer += dt;
  f.searchCooldown = Math.max(0, f.searchCooldown - dt);

  let pace = stage.speed * FARMER.paceFactor;
  if (f.mode === 'chase') {
    f.throwTimer -= dt;
    if (f.gap > FARMER.searchGap && f.searchCooldown <= 0) {
      startSearch(f, 'lost');
      events.push({ type: 'search' });
    } else if (ctx.hideAhead && f.searchCooldown <= 0 && f.gap > 160) {
      startSearch(f, 'lantern');
      events.push({ type: 'search' });
    } else if (f.throwTimer <= 0 && f.gap < FARMER.searchGap) {
      f.mode = 'windup';
      f.timer = 0;
      f.lane = random.chance(stage.knifeHigh) ? LANE_HIGH : LANE_LOW;
      events.push({ type: 'windup', lane: f.lane });
    }
  }
  if (f.mode === 'windup') {
    pace *= 0.8;
    if (f.timer >= FARMER.windUp) {
      f.knives.push({ x: farmerX(f, turkey) + 10, lane: f.lane, speed: stage.speed + FARMER.knifeSpeed, spin: 0, near: false, done: false });
      events.push({ type: 'throw', lane: f.lane });
      f.mode = 'chase';
      f.throwTimer = random.range(stage.throwEvery[0], stage.throwEvery[1]);
    }
  } else if (f.mode === 'search') {
    pace = 0;
    f.search.t += dt;
    const bx = beamScreenX(f);
    if (bx !== null && !f.search.spotted && !turkey.hidden) {
      const tx = TURKEY_SCREEN_X + 23;
      if (Math.abs(bx - tx) < FARMER.beamWidth / 2) {
        f.search.spotted = true;
        events.push({ type: 'spotted' });
        f.mode = 'rush';
        f.timer = 0;
        f.gap = Math.min(f.gap, 520);
        f.throwTimer = 0.4;
      }
    }
    if (f.mode === 'search' && f.search.t >= SEARCH_WARN + SEARCH_SWEEP) {
      events.push({ type: turkey.hidden ? 'lost' : 'missed' });
      f.mode = 'chase';
      f.search = null;
    }
  } else if (f.mode === 'rush') {
    pace = stage.speed * FARMER.rushFactor;
    if (f.timer >= FARMER.rushTime) {
      f.mode = 'chase';
      f.search = null;
    }
  }
  if (f.mode !== 'search' && f.search && !f.search.spotted) f.search = null;

  f.pace = pace;
  f.runPhase += pace * dt * 0.04;
  f.gap += (turkey.speed - pace) * dt;
  f.gap = Math.min(f.gap, FARMER.maxGap);

  for (const k of f.knives) {
    k.x += k.speed * dt;
    k.spin += dt * 18;
    if (k.x > turkey.x + VIEW.width) k.done = true;
  }
  f.knives = f.knives.filter((k) => !k.done);
  return events;
}
