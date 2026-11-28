// All sound is made on the spot with Web Audio, nothing loaded: a gobble, jump and flutter blips,
// thuds, the knife's whoosh, the oven's roar, the alarm when spotted, and a looping fiddle-and-
// banjo style tune in a minor key that speeds up as the chase gets hotter.

const NOTE = (n) => 440 * Math.pow(2, (n - 69) / 12);
// An original melody, a jig in A minor, one note per eighth; 0 is a rest.
const MELODY = [69, 72, 76, 72, 74, 72, 69, 0, 67, 71, 74, 71, 72, 71, 67, 0, 69, 72, 76, 79, 77, 76, 74, 72, 71, 74, 72, 71, 69, 0, 69, 0];
const BASS = [45, 45, 52, 52, 43, 43, 50, 50, 45, 45, 52, 52, 40, 40, 45, 45];

export function createAudio(startMuted) {
  let ctx = null;
  let master = null;
  let musicGain = null;
  let muted = startMuted;
  let musicOn = false;
  let nextNote = 0;
  let step = 0;
  let tempo = 1;
  let noise = null;

  function ensure() {
    if (ctx) return ctx;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = muted ? 0 : 0.55;
    master.connect(ctx.destination);
    musicGain = ctx.createGain();
    musicGain.gain.value = 0.22;
    musicGain.connect(master);
    noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const data = noise.getChannelData(0);
    for (let i = 0; i < data.length; i += 1) data[i] = Math.random() * 2 - 1;
    return ctx;
  }

  function tone(freq, dur, type = 'square', vol = 0.3, slide = 0, when = 0, dest = null) {
    if (!ensure()) return;
    const t0 = ctx.currentTime + when;
    const o = ctx.createOscillator();
    const gn = ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t0);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t0 + dur);
    gn.gain.setValueAtTime(vol, t0);
    gn.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    o.connect(gn).connect(dest ?? master);
    o.start(t0);
    o.stop(t0 + dur + 0.02);
  }

  function hiss(dur, vol, freq, when = 0) {
    if (!ensure()) return;
    const t0 = ctx.currentTime + when;
    const src = ctx.createBufferSource();
    src.buffer = noise;
    const f = ctx.createBiquadFilter();
    f.type = 'bandpass';
    f.frequency.value = freq;
    const gn = ctx.createGain();
    gn.gain.setValueAtTime(vol, t0);
    gn.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    src.connect(f).connect(gn).connect(master);
    src.start(t0);
    src.stop(t0 + dur);
  }

  function gobble(when = 0) {
    // A turkey's gobble: a fast warble of falling pitch.
    for (let i = 0; i < 5; i += 1) tone(620 - i * 50, 0.06, 'sawtooth', 0.12, -120, when + i * 0.055);
  }

  const sfx = {
    jump: () => tone(380, 0.14, 'square', 0.12, 380),
    flutter: () => {
      for (let i = 0; i < 4; i += 1) hiss(0.05, 0.18, 1800, i * 0.07);
    },
    land: () => hiss(0.06, 0.12, 400),
    hit: () => {
      tone(160, 0.25, 'sawtooth', 0.28, -90);
      hiss(0.2, 0.3, 900);
      gobble(0.08);
    },
    pickup: (kind) => {
      if (kind === 'corn') tone(880, 0.08, 'triangle', 0.16, 300);
      else {
        tone(660, 0.1, 'triangle', 0.2);
        tone(990, 0.16, 'triangle', 0.2, 0, 0.09);
      }
    },
    windup: () => tone(220, 0.5, 'triangle', 0.1, 220),
    throw: () => hiss(0.35, 0.3, 2600),
    close: () => tone(1200, 0.08, 'sine', 0.12, -400),
    search: () => {
      tone(330, 0.3, 'triangle', 0.15);
      tone(311, 0.4, 'triangle', 0.15, 0, 0.3);
    },
    spotted: () => {
      for (let i = 0; i < 3; i += 1) tone(880, 0.12, 'square', 0.2, 0, i * 0.15);
    },
    lost: () => {
      tone(523, 0.12, 'triangle', 0.2);
      tone(659, 0.12, 'triangle', 0.2, 0, 0.12);
      tone(784, 0.25, 'triangle', 0.2, 0, 0.24);
    },
    hide: () => hiss(0.25, 0.2, 700),
    unhide: () => hiss(0.15, 0.15, 900),
    oven: () => hiss(0.8, 0.22, 300),
    stage: () => gobble(),
    caught: () => {
      tone(392, 0.3, 'triangle', 0.25);
      tone(330, 0.3, 'triangle', 0.25, 0, 0.3);
      tone(262, 0.7, 'triangle', 0.25, -60, 0.6);
    },
    escaped: () => {
      [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.22, 'square', 0.14, 0, i * 0.13));
      gobble(0.6);
    },
    heartbeat: () => {
      tone(70, 0.12, 'sine', 0.45);
      tone(60, 0.12, 'sine', 0.35, 0, 0.16);
    },
    click: () => tone(660, 0.05, 'square', 0.1),
  };

  return {
    unlock() {
      if (ensure() && ctx.state === 'suspended') ctx.resume();
    },
    play(name, arg) {
      if (muted || !ctx) return;
      sfx[name]?.(arg);
    },
    setMuted(value) {
      muted = value;
      if (master) master.gain.value = muted ? 0 : 0.55;
    },
    isMuted: () => muted,
    music(on) {
      musicOn = on;
      if (on && ctx) nextNote = ctx.currentTime + 0.05;
    },
    setTempo(value) {
      tempo = value;
    },
    /** Schedules the tune a little ahead; called every frame. */
    tick() {
      if (!ctx || !musicOn || muted) return;
      const eighth = 0.16 / tempo;
      while (nextNote < ctx.currentTime + 0.12) {
        const n = MELODY[step % MELODY.length];
        const when = nextNote - ctx.currentTime;
        if (n) tone(NOTE(n), eighth * 0.9, 'triangle', 0.5, 0, when, musicGain);
        if (step % 2 === 0) tone(NOTE(BASS[(step / 2) % BASS.length]), eighth * 1.6, 'square', 0.18, 0, when, musicGain);
        if (step % 4 === 2) hiss(0.04, 0.12, 5000, when);
        nextNote += eighth;
        step += 1;
      }
    },
  };
}
