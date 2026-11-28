// Boot and the loop. Input is read every frame, the run advances in fixed 1/60 s steps, and each
// step's events become sounds and particles. Screens: title, play, paused and end.
//
// ?seed=N fixes the course. ?shot=title|barn|kitchen|end stages that scene for a screenshot
// (see shots.js) and sets window.__shotReady once it is painted.
import { STEP, TURKEY_SCREEN_X, VIEW } from './config.js';
import { createRandom } from './random.js';
import { createInput } from './input.js';
import { createAudio } from './audio.js';
import { createWorld, outroDone, stepWorld, CAUGHT } from './world.js';
import { burst, createParticles, updateParticles } from './particles.js';
import { drawPlay } from './render.js';
import { buttonAt, drawEnd, drawPause, drawTitle, endButtons, titleButtons } from './screens.js';
import { loadBest, loadMuted, saveBest, saveMuted } from './storage.js';
import { stageShot } from './shots.js';

const MAX_FRAME = 0.25;
const canvas = document.getElementById('game');
const status = document.getElementById('status');
const g = canvas.getContext('2d');
canvas.width = VIEW.width;
canvas.height = VIEW.height;

const params = new URLSearchParams(window.location.search);
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const fixedSeed = Number.isInteger(seedParam) ? seedParam : null;

/** Fits the 960×540 canvas in the window, letterboxed, and maps pointer positions back to it. */
function fit() {
  const scale = Math.min(window.innerWidth / VIEW.width, window.innerHeight / VIEW.height);
  canvas.style.width = `${VIEW.width * scale}px`;
  canvas.style.height = `${VIEW.height * scale}px`;
}
function toCanvas(cx, cy) {
  const r = canvas.getBoundingClientRect();
  return { x: ((cx - r.left) / r.width) * VIEW.width, y: ((cy - r.top) / r.height) * VIEW.height };
}
window.addEventListener('resize', fit);
fit();

const input = createInput(canvas, toCanvas);
const audio = createAudio(loadMuted());
let best = loadBest();
let screen = 'title';
let world = null;
let particles = null;
let newBest = false;
let clock = 0;
let heartbeat = 0;
let buttons = titleButtons(audio.isMuted());

function say(text) {
  status.textContent = text;
}

function startRun() {
  const seed = fixedSeed ?? Math.floor(Math.random() * 4294967296);
  world = createWorld(createRandom(seed));
  particles = createParticles(createRandom(seed ^ 0x5eed));
  screen = 'play';
  newBest = false;
  input.clear();
  audio.unlock();
  audio.music(true);
  audio.play('stage');
  say('Run! The farmer is right behind you.');
}

function toggleMute() {
  const muted = !audio.isMuted();
  audio.setMuted(muted);
  saveMuted(muted);
  if (!muted) audio.music(screen === 'play');
  buttons = screen === 'title' ? titleButtons(muted) : buttons;
}

function finishRun() {
  screen = 'end';
  audio.music(false);
  if (world.score > best) {
    best = world.score;
    newBest = true;
    saveBest(best);
  }
  buttons = endButtons();
  say(world.phase === CAUGHT ? `Caught! Score ${world.score}.` : `Escaped! Score ${world.score}.`);
}

const SOUND_OF = { jump: 'jump', flutter: 'flutter', land: 'land', windup: 'windup', throw: 'throw', close: 'close', search: 'search', spotted: 'spotted', lost: 'lost', hide: 'hide', unhide: 'unhide', oven: 'oven', stage: 'stage', caught: 'caught', escaped: 'escaped' };

function react(dt) {
  const tx = TURKEY_SCREEN_X + 23;
  for (const e of world.events) {
    if (SOUND_OF[e.type]) audio.play(SOUND_OF[e.type]);
    if (e.type === 'hit') {
      audio.play('hit');
      burst(particles, 'feathers', tx, world.turkey.y - 30);
      say(`Hit by a ${e.what}! ${world.turkey.feathers} feathers left.`);
    } else if (e.type === 'land') burst(particles, 'dust', tx, 452);
    else if (e.type === 'pickup') {
      audio.play('pickup', e.kind);
      burst(particles, 'sparkle', e.x - (world.turkey.x - TURKEY_SCREEN_X) + 11, e.y + 14);
    } else if (e.type === 'hide' || e.type === 'unhide') burst(particles, 'dust', tx, 440);
    else if (e.type === 'spotted') say('Spotted! The farmer is charging.');
    else if (e.type === 'lost') say('You lost him!');
    else if (e.type === 'stage') say(`Stage ${e.index + 1}.`);
  }
  heartbeat -= dt;
  if (world.events.some((e) => e.type === 'close-farmer') && heartbeat <= 0) {
    audio.play('heartbeat');
    heartbeat = 0.55;
  }
  audio.setTempo(1 + world.stageIndex * 0.12 + (world.farmer.mode === 'rush' ? 0.15 : 0));
}

function update(dt) {
  clock += dt;
  if (input.take('mute')) toggleMute();
  if (screen === 'title') {
    const click = input.takeClick();
    const b = buttonAt(buttons, click);
    if (b?.id === 'sound') {
      audio.unlock();
      toggleMute();
      audio.play('click');
    } else if (b?.id === 'start' || input.take('confirm')) startRun();
    input.clear();
    return;
  }
  if (screen === 'end') {
    const click = input.takeClick();
    const b = buttonAt(buttons, click);
    if (b?.id === 'again' || input.take('confirm')) startRun();
    else if (b?.id === 'title') {
      screen = 'title';
      buttons = titleButtons(audio.isMuted());
    }
    input.clear();
    return;
  }
  if (input.take('pause')) {
    screen = screen === 'paused' ? 'play' : 'paused';
    audio.music(screen === 'play');
  }
  if (screen === 'paused') {
    input.clear();
    return;
  }
  input.takeClick();
  const before = world.turkey.x;
  stepWorld(world, input.sample(), dt);
  input.endStep();
  react(dt);
  updateParticles(particles, dt, world.course.bounds[world.stageIndex].stage.id, world.turkey.x - before);
  if (outroDone(world)) finishRun();
}

function paint() {
  if (screen === 'title') drawTitle(g, clock, best, buttons, input.mouse);
  else if (screen === 'end') drawEnd(g, world, best, newBest, buttons, input.mouse, clock);
  else {
    drawPlay(g, world, particles, best, world.time);
    if (screen === 'paused') drawPause(g);
  }
}

let last = null;
let acc = 0;
function frame(now) {
  const elapsed = last === null ? 0 : Math.min(MAX_FRAME, (now - last) / 1000);
  last = now;
  acc += elapsed;
  while (acc >= STEP) {
    update(STEP);
    acc -= STEP;
  }
  audio.tick();
  paint();
  requestAnimationFrame(frame);
}

const shot = params.get('shot');
if (shot) {
  const scene = stageShot(shot, fixedSeed ?? 1);
  if (scene?.title) drawTitle(g, scene.time, 0, titleButtons(false), { x: -1, y: -1 });
  else if (scene && shot === 'end') {
    world = scene.world;
    drawEnd(g, world, world.score, true, endButtons(), { x: -1, y: -1 }, 1.3);
  } else if (scene) drawPlay(g, scene.world, scene.particles, 0, scene.world.time);
  window.__shotSeed = scene?.seed;
  window.__shotReady = true;
} else {
  say('Not On The Menu! Press Enter or click Run For It to start.');
  requestAnimationFrame(frame);
}
