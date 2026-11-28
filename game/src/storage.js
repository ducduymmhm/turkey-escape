// The few things kept between visits, the best score and the sound setting, in localStorage when
// it is there; a private window that refuses storage just forgets them.
import { BEST_KEY, MUTE_KEY } from './config.js';

function read(key) {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function write(key, value) {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    // Storage is off: keep it for this visit only.
  }
}

export const loadBest = () => Number.parseInt(read(BEST_KEY) ?? '0', 10) || 0;
export const saveBest = (value) => write(BEST_KEY, String(value));
export const loadMuted = () => read(MUTE_KEY) === '1';
export const saveMuted = (muted) => write(MUTE_KEY, muted ? '1' : '0');
