// Every tuning number of the escape in one place: the screen, the turkey's body and moves, the
// farmer's chase, the hazards' timing and the three stages from the farmyard to the kitchen.

export const VIEW = { width: 960, height: 540 };
/** The ground line, in screen pixels from the top. */
export const GROUND_Y = 452;
/** Where the turkey sits on screen; the camera keeps it there. */
export const TURKEY_SCREEN_X = 330;
/** Fixed simulation step, seconds. */
export const STEP = 1 / 60;
/** World pixels per displayed metre. */
export const PX_PER_M = 40;

export const TURKEY = {
  width: 46,
  height: 58,
  duckHeight: 32,
  jumpSpeed: 640,
  /** Gravity while rising with jump held, falling, and fluttering. */
  gravityHold: 1500,
  gravity: 2500,
  flutterFall: 150,
  flutterTime: 0.9,
  /** Coyote time and jump buffer, seconds: a press a hair early or late still counts. */
  coyote: 0.09,
  buffer: 0.12,
  sprintBoost: 1.38,
  brakeFactor: 0.58,
  staminaMax: 2.4,
  staminaRegen: 0.55,
  stumbleTime: 0.55,
  stumbleFactor: 0.3,
  invulnTime: 1.4,
  feathers: 3,
  maxFeathers: 4,
};

export const FARMER = {
  /** Starting distance behind the turkey, world px. */
  startGap: 300,
  /** The farmer runs this share of the stage speed: a clean run slowly pulls away. */
  paceFactor: 0.955,
  /** Spotted during a search: he storms in at this share for a while. */
  rushFactor: 1.32,
  rushTime: 2.6,
  /** Further than this he loses sight of the turkey and starts to search. */
  searchGap: 640,
  searchTime: 4.2,
  beamWidth: 150,
  /** Close enough to lunge; reaching zero is caught. */
  lungeGap: 120,
  windUp: 0.7,
  knifeSpeed: 430,
  maxGap: 760,
};

export const OVEN = { closed: 1.8, glow: 0.8, blast: 1.15 };
/** Score for each feat: corn is a trail to follow, not the point; outwitting the farmer is. */
export const SPOT = { lostBonus: 150, closeCall: 25, corn: 5, pie: 75 };

/**
 * The run, start to finish: each stage's length in metres, its speed, its hazard mix and how
 * often the farmer throws. Density rises inside each stage and from one stage to the next.
 */
export const STAGES = [
  {
    id: 'farm',
    name: 'The Farmyard',
    tagline: 'Out of the pen, past the fences!',
    length: 420,
    speed: 300,
    gapMin: 330,
    gapMax: 520,
    kinds: ['fence', 'fence', 'hay', 'puddle', 'bucket', 'haystack', 'fence'],
    throwEvery: [7.5, 10],
    knifeHigh: 0.35,
  },
  {
    id: 'barn',
    name: 'The Barn',
    tagline: 'Hide in the hay when the lantern sweeps!',
    length: 460,
    speed: 335,
    gapMin: 300,
    gapMax: 470,
    kinds: ['crates', 'beam', 'hay', 'haypile', 'pitchfork', 'crates2', 'beam', 'haypile'],
    throwEvery: [5.5, 8],
    knifeHigh: 0.5,
  },
  {
    id: 'kitchen',
    name: 'The Kitchen',
    tagline: 'Mind the ovens. Mind the knives.',
    length: 520,
    speed: 370,
    gapMin: 280,
    gapMax: 440,
    kinds: ['oven', 'pot', 'pans', 'oven', 'rollingpin', 'table', 'pot', 'pans', 'oven'],
    throwEvery: [3.8, 6],
    knifeHigh: 0.55,
  },
];

export const TOTAL_METRES = STAGES.reduce((sum, s) => sum + s.length, 0);
export const BEST_KEY = 'not-on-the-menu.best';
export const MUTE_KEY = 'not-on-the-menu.muted';

/** The autumn palette every drawing reads from. */
export const PALETTE = {
  ink: '#2b1a12',
  cream: '#fff3dc',
  pumpkin: '#e8772e',
  rust: '#b8441f',
  cranberry: '#9e1f32',
  gold: '#f2b33d',
  mustard: '#d9a21b',
  bark: '#6b4226',
  wood: '#a0683a',
  woodDark: '#764621',
  leaf: '#c95a1c',
  sage: '#7d8c4a',
  plum: '#4a2a3a',
  sky: '#f7c88a',
  dusk: '#e58f5b',
  steel: '#c9d1d6',
  fire: '#ffb02e',
};
