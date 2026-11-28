// Barnaby the turkey: running, jumping (higher while held, with coyote time and a buffered
// press), a wing flutter that slows a fall, ducking, sprinting on stamina, braking, stumbling
// when hit, and hiding in hay or under a table.
import { GROUND_Y, TURKEY } from './config.js';

export function createTurkey(x) {
  return {
    x,
    y: GROUND_Y,
    vy: 0,
    grounded: true,
    ducking: false,
    hidden: false,
    hideSpot: null,
    hideTimer: 0,
    flutter: TURKEY.flutterTime,
    fluttering: false,
    coyote: 0,
    buffer: 0,
    stamina: TURKEY.staminaMax,
    sprinting: false,
    braking: false,
    stumble: 0,
    invuln: 0,
    feathers: TURKEY.feathers,
    speed: 0,
    mud: false,
    runPhase: 0,
    landed: 0,
  };
}

export function turkeyBox(t) {
  const h = t.ducking && t.grounded ? TURKEY.duckHeight : TURKEY.height;
  return { x: t.x + 4, y: t.y - h, w: TURKEY.width - 8, h };
}

/** The speed the turkey wants this step, from the stage's pace and what it is doing. */
export function turkeyPace(t, controls, stageSpeed, dt) {
  let factor = 1;
  t.sprinting = false;
  t.braking = false;
  if (controls.sprint && t.stamina > 0.05 && t.stumble <= 0) {
    factor = TURKEY.sprintBoost;
    t.sprinting = true;
    t.stamina = Math.max(0, t.stamina - dt);
  } else {
    if (controls.brake) {
      factor = TURKEY.brakeFactor;
      t.braking = true;
    }
    t.stamina = Math.min(TURKEY.staminaMax, t.stamina + dt * TURKEY.staminaRegen * (t.braking ? 1.6 : 1));
  }
  if (t.mud && t.grounded) factor *= 0.62;
  if (t.stumble > 0) factor = TURKEY.stumbleFactor;
  if (t.hidden) factor = 0;
  return stageSpeed * factor;
}

/** Moves the turkey one step; returns the sounds it made ('jump', 'flutter', 'land'). */
export function updateTurkey(t, controls, speed, dt) {
  const events = [];
  t.stumble = Math.max(0, t.stumble - dt);
  t.invuln = Math.max(0, t.invuln - dt);
  t.landed = Math.max(0, t.landed - dt);

  if (t.hidden) {
    t.hideTimer += dt;
    t.speed = 0;
    return events;
  }

  // The speed eases toward its target so a sprint or a brake reads as weight, not a jolt.
  t.speed += (speed - t.speed) * Math.min(1, dt * 9);
  t.x += t.speed * dt;
  t.runPhase += t.speed * dt * 0.045;

  if (controls.jumpPressed) t.buffer = TURKEY.buffer;
  else t.buffer = Math.max(0, t.buffer - dt);
  t.coyote = t.grounded ? TURKEY.coyote : Math.max(0, t.coyote - dt);

  if (t.buffer > 0 && t.coyote > 0 && t.stumble <= 0) {
    t.vy = -TURKEY.jumpSpeed;
    t.grounded = false;
    t.coyote = 0;
    t.buffer = 0;
    events.push('jump');
  }

  t.ducking = controls.duck && t.grounded;
  if (!t.grounded) {
    const rising = t.vy < 0;
    t.fluttering = false;
    if (rising) t.vy += (controls.jumpHeld ? TURKEY.gravityHold : TURKEY.gravity) * dt;
    else if (controls.jumpHeld && t.flutter > 0) {
      // A flutter: Barnaby beats his wings and sinks slowly while it lasts.
      if (t.flutter === TURKEY.flutterTime) events.push('flutter');
      t.flutter = Math.max(0, t.flutter - dt);
      t.vy = Math.min(t.vy + TURKEY.gravity * dt, TURKEY.flutterFall);
      t.fluttering = true;
    } else t.vy += TURKEY.gravity * dt;
    if (controls.duck) t.vy += TURKEY.gravity * dt; // a dive: duck in the air to drop fast
    t.y += t.vy * dt;
    if (t.y >= GROUND_Y) {
      t.y = GROUND_Y;
      t.vy = 0;
      t.grounded = true;
      t.fluttering = false;
      t.flutter = TURKEY.flutterTime;
      t.landed = 0.12;
      events.push('land');
    }
  }
  return events;
}

export function hurtTurkey(t) {
  t.feathers -= 1;
  t.stumble = TURKEY.stumbleTime;
  t.invuln = TURKEY.invulnTime;
}

export function hideTurkey(t, spot) {
  t.hidden = true;
  t.hideSpot = spot;
  t.hideTimer = 0;
  t.x = spot.x + spot.w / 2 - TURKEY.width / 2;
  t.y = 452;
  t.vy = 0;
  t.grounded = true;
  t.speed = 0;
}

export function unhideTurkey(t) {
  t.hidden = false;
  t.hideSpot = null;
}
