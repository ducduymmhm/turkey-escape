// The things on the course: what each kind of hazard, hiding place and pickup is, its size,
// how it moves or cycles, and how its box meets the turkey's.
import { GROUND_Y, OVEN } from './config.js';

/**
 * effect: hit (costs a feather), mud (slows), fire (an oven's blast, hits while lit),
 * hide (a place to hide in). place: ground (stands on the floor), hang (hangs from above,
 * its bottom `clear` px over the floor: duck under it).
 */
export const HAZARD_TYPES = {
  fence: { w: 58, h: 46, place: 'ground', effect: 'hit', label: 'fence' },
  hay: { w: 74, h: 48, place: 'ground', effect: 'hit', label: 'hay bale' },
  bucket: { w: 36, h: 36, place: 'ground', effect: 'hit', label: 'feed bucket' },
  puddle: { w: 130, h: 10, place: 'ground', effect: 'mud', label: 'mud' },
  haystack: { w: 120, h: 112, place: 'ground', effect: 'hide', label: 'haystack' },
  crates: { w: 62, h: 58, place: 'ground', effect: 'hit', label: 'crate' },
  crates2: { w: 62, h: 92, place: 'ground', effect: 'hit', label: 'crate stack' },
  beam: { w: 96, h: 150, place: 'hang', clear: 40, effect: 'hit', label: 'low beam' },
  pitchfork: { w: 76, h: 22, place: 'ground', effect: 'hit', label: 'pitchfork' },
  haypile: { w: 130, h: 84, place: 'ground', effect: 'hide', label: 'hay pile' },
  oven: { w: 118, h: 190, place: 'ground', effect: 'fire', label: 'oven' },
  pot: { w: 58, h: 52, place: 'ground', effect: 'hit', label: 'stock pot' },
  pans: { w: 104, h: 150, place: 'hang', clear: 40, effect: 'hit', label: 'pan rack' },
  rollingpin: { w: 72, h: 26, place: 'ground', effect: 'hit', label: 'rolling pin', speed: -150 },
  table: { w: 160, h: 74, place: 'ground', effect: 'hide', label: 'table' },
};

export const PICKUP_TYPES = {
  corn: { w: 22, h: 30 },
  pie: { w: 34, h: 26 },
  feather: { w: 26, h: 34 },
};

export function makeHazard(kind, x, phase = 0) {
  const t = HAZARD_TYPES[kind];
  return { kind, x, w: t.w, h: t.h, effect: t.effect, phase, timer: phase, passed: false, used: false };
}

export function makePickup(kind, x, y) {
  const t = PICKUP_TYPES[kind];
  return { kind, x, y, w: t.w, h: t.h, taken: false, bob: (x * 0.013) % 6.28 };
}

/** The hazard's box this instant, in world px: { x, y (top), w, h }. */
export function hazardBox(h) {
  const t = HAZARD_TYPES[h.kind];
  if (t.place === 'hang') return { x: h.x, y: GROUND_Y - t.clear - h.h, w: h.w, h: h.h };
  if (h.effect === 'fire') return { x: h.x - 6, y: GROUND_Y - 210, w: h.w + 12, h: 210 };
  return { x: h.x, y: GROUND_Y - h.h, w: h.w, h: h.h };
}

/** An oven's cycle: closed, glowing (a warning), then the blast. */
export function ovenPhase(h) {
  const cycle = OVEN.closed + OVEN.glow + OVEN.blast;
  const t = ((h.timer % cycle) + cycle) % cycle;
  if (t < OVEN.closed) return { state: 'closed', t: t / OVEN.closed };
  if (t < OVEN.closed + OVEN.glow) return { state: 'glow', t: (t - OVEN.closed) / OVEN.glow };
  return { state: 'blast', t: (t - OVEN.closed - OVEN.glow) / OVEN.blast };
}

export function updateHazard(h, dt) {
  h.timer += dt;
  const t = HAZARD_TYPES[h.kind];
  if (t.speed) h.x += t.speed * dt;
}

/** Whether the hazard can hurt right now (an oven only while it blasts). */
export function isDangerous(h) {
  if (h.effect === 'hit') return true;
  if (h.effect === 'fire') return ovenPhase(h).state === 'blast';
  return false;
}

export function overlaps(a, b, shrink = 0) {
  return a.x + shrink < b.x + b.w && a.x + a.w - shrink > b.x && a.y + shrink < b.y + b.h && a.y + a.h - shrink > b.y;
}
