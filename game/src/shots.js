// The screenshot scenes behind ?shot=title|barn|kitchen|end. Each plays a real run forward from a
// fresh, seeded world with the autopilot, stopping at the first frame that shows the moment: the
// lantern sweeping the barn, an oven blast and a flying knife in the kitchen, the farmer's catch.
import { STEP, VIEW } from './config.js';
import { createRandom } from './random.js';
import { createWorld, outroDone, stepWorld } from './world.js';
import { createPilot, pilotControls } from './autopilot.js';
import { burst, createParticles, updateParticles } from './particles.js';
import { ovenPhase } from './hazards.js';
import { beamScreenX } from './farmer.js';

const LIMIT = 60 * 60 * 6;

function onScreen(world, x) {
  const cam = world.turkey.x - 330;
  return x - cam > 0 && x - cam < VIEW.width;
}

const WANTS = {
  barn: (w) => {
    const bx = w.farmer.search ? beamScreenX(w.farmer) : null;
    return w.stageIndex === 1 && bx !== null && bx > 150 && bx < 230 && w.turkey.hidden;
  },
  kitchen: (w) =>
    w.stageIndex === 2 &&
    w.farmer.knives.some((k) => onScreen(w, k.x) && k.x + 40 < w.turkey.x) &&
    w.course.hazards.some((h) => {
      if (h.effect !== 'fire' || !onScreen(w, h.x + h.w)) return false;
      const ph = ovenPhase(h);
      return ph.state === 'blast' && ph.t > 0.25 && ph.t < 0.7;
    }),
  end: (w) => outroDone(w),
};

/**
 * Plays seed `seed` until `want` holds; returns the world, its particles and the time, or null.
 * `skill` above 1 plays more carefully, below 1 makes the slips a hurried player makes.
 */
export function playTo(seed, want, skill = 1) {
  const world = createWorld(createRandom(seed));
  const particles = createParticles(createRandom(seed + 99));
  const pilot = createPilot(skill);
  for (let i = 0; i < LIMIT; i += 1) {
    const before = world.turkey.x;
    stepWorld(world, pilotControls(pilot, world), STEP);
    for (const e of world.events) {
      if (e.type === 'hit') burst(particles, 'feathers', 353, world.turkey.y - 30);
      if (e.type === 'land') burst(particles, 'dust', 353, 452);
    }
    updateParticles(particles, STEP, world.course.bounds[world.stageIndex].stage.id, world.turkey.x - before);
    if (WANTS[want](world)) return { world, particles, time: world.time };
  }
  return null;
}

/** The scene for a shot name, trying seeds from `seed` until one shows it. */
export function stageShot(name, seed) {
  if (name === 'title') return { title: true, time: 2.2 };
  for (let s = seed; s < seed + 40; s += 1) {
    const skill = name === 'end' ? 0.55 : 1;
    const got = playTo(s, name, skill);
    if (got) return { ...got, seed: s };
  }
  return null;
}
