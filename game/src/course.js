// Lays out the whole escape route from a seed: the stages end to end, the hazards in each (closer
// together as a stage goes on), hiding places where the farmer will search, corn trails to follow
// and the doors between the farmyard, the barn, the kitchen and the woods.
import { PX_PER_M, STAGES } from './config.js';
import { HAZARD_TYPES, makeHazard, makePickup } from './hazards.js';

const LOW = new Set(['fence', 'hay', 'bucket', 'crates', 'pitchfork', 'pot', 'rollingpin']);

export function stageBounds() {
  let start = 0;
  return STAGES.map((stage, index) => {
    const from = start;
    start += stage.length * PX_PER_M;
    return { index, stage, from, to: start };
  });
}

export function stageAt(bounds, x) {
  for (const b of bounds) if (x < b.to) return b;
  return bounds[bounds.length - 1];
}

/** A corn arc over a low hazard: the path a clean jump takes. */
function cornArc(pickups, h) {
  const mid = h.x + h.w / 2;
  for (let i = -2; i <= 2; i += 1) {
    pickups.push(makePickup('corn', mid + i * 34 - 11, 452 - h.h - 52 - (2 - Math.abs(i)) * 16));
  }
}

function cornLine(pickups, from, to, y) {
  for (let x = from; x < to; x += 42) pickups.push(makePickup('corn', x, y));
}

export function buildCourse(random) {
  const bounds = stageBounds();
  const hazards = [];
  const pickups = [];
  const doors = [];

  for (const b of bounds) {
    const { stage } = b;
    if (b.index > 0) doors.push({ x: b.from - 40, kind: stage.id });
    let x = b.from + (b.index === 0 ? 900 : 520);
    let sinceHide = 0;
    let last = '';
    while (x < b.to - 600) {
      const progress = (x - b.from) / (b.to - b.from);
      let kind = random.pick(stage.kinds);
      if (kind === last && HAZARD_TYPES[kind].effect === 'hide') kind = stage.kinds[0];
      // The barn and the kitchen always offer a hiding place every few hazards: the farmer searches there.
      if (stage.id !== 'farm' && sinceHide >= 3) kind = stage.id === 'barn' ? 'haypile' : 'table';
      if (stage.id === 'farm' && progress < 0.15 && kind === 'haystack') kind = 'fence';
      const h = makeHazard(kind, x, random.range(0, 4));
      if (kind === 'oven') h.timer = random.range(0, 3.7);
      if (h.effect === 'hide') {
        h.sweep = stage.id !== 'farm' || random.chance(0.4);
        sinceHide = 0;
      } else sinceHide += 1;
      hazards.push(h);
      last = kind;

      // Corn to steer by: over a low hazard, along the floor before a hanging one, a pie up high now and then.
      if (LOW.has(kind) && random.chance(0.65)) cornArc(pickups, h);
      else if (h.effect === 'hit' && HAZARD_TYPES[kind].place === 'hang' && random.chance(0.6)) cornLine(pickups, h.x - 10, h.x + h.w, 414);
      if (kind === 'crates2' || (kind === 'haystack' && random.chance(0.5))) pickups.push(makePickup('pie', h.x + h.w / 2 - 17, 452 - h.h - 70));

      const span = stage.gapMax + (stage.gapMin - stage.gapMax) * progress;
      const extra = kind === 'rollingpin' ? 260 : kind === 'oven' ? 120 : 0;
      x += h.w + extra + random.range(span * 0.8, span * 1.2) * (stage.speed / 300);
      if (random.chance(0.25)) cornLine(pickups, x - 200, x - 80, 414);
    }
    // One spare feather midway through each stage, high enough to ask for a good jump.
    const fx = b.from + (b.to - b.from) * random.range(0.45, 0.6);
    pickups.push(makePickup('feather', fx, 300));
  }
  // Keep pickups clear of hazards they would sit inside.
  const clear = pickups.filter((p) => !hazards.some((h) => h.effect === 'hit' && HAZARD_TYPES[h.kind].place === 'ground' && p.x + p.w > h.x && p.x < h.x + h.w && p.y + p.h > 452 - h.h));
  const end = bounds[bounds.length - 1].to;
  doors.push({ x: end - 40, kind: 'woods' });
  hazards.sort((a, b) => a.x - b.x);
  return { bounds, hazards, pickups: clear, doors, end };
}
