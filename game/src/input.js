// Keyboard and mouse, read as actions. Held actions (jump, duck, sprint, brake) are sampled each
// step; presses (jump, hide, confirm, pause, mute) are queued so a tap between two frames counts.

export const KEYMAP = {
  jump: ['Space', 'KeyW', 'ArrowUp'],
  duck: ['KeyS', 'ArrowDown'],
  sprint: ['KeyD', 'ArrowRight', 'ShiftLeft', 'ShiftRight'],
  brake: ['KeyA', 'ArrowLeft'],
  hide: ['KeyE', 'KeyH'],
  confirm: ['Enter', 'Space'],
  pause: ['KeyP', 'Escape'],
  mute: ['KeyM'],
};

export function createInput(canvas, toCanvas) {
  const held = new Set();
  const pressed = new Set();
  const mouse = { x: 0, y: 0, left: false, right: false, clicked: null };

  const actionsFor = (code) => Object.keys(KEYMAP).filter((a) => KEYMAP[a].includes(code));

  window.addEventListener('keydown', (e) => {
    const acts = actionsFor(e.code);
    if (acts.length === 0) return;
    e.preventDefault();
    if (e.repeat) return;
    held.add(e.code);
    for (const a of acts) pressed.add(a);
  });
  window.addEventListener('keyup', (e) => held.delete(e.code));
  window.addEventListener('blur', () => {
    held.clear();
    mouse.left = mouse.right = false;
  });

  canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  canvas.addEventListener('pointermove', (e) => {
    const p = toCanvas(e.clientX, e.clientY);
    mouse.x = p.x;
    mouse.y = p.y;
  });
  canvas.addEventListener('pointerdown', (e) => {
    const p = toCanvas(e.clientX, e.clientY);
    mouse.x = p.x;
    mouse.y = p.y;
    if (e.button === 2) {
      mouse.right = true;
      pressed.add('hide');
    } else {
      mouse.left = true;
      mouse.clicked = { x: p.x, y: p.y };
      pressed.add('jump');
    }
  });
  window.addEventListener('pointerup', (e) => {
    if (e.button === 2) mouse.right = false;
    else mouse.left = false;
  });

  const isHeld = (action) => KEYMAP[action].some((code) => held.has(code));

  return {
    mouse,
    /** The controls the turkey reads this step. */
    sample() {
      return {
        jumpHeld: isHeld('jump') || mouse.left,
        duck: isHeld('duck'),
        sprint: isHeld('sprint'),
        brake: isHeld('brake'),
        jumpPressed: pressed.has('jump'),
        hidePressed: pressed.has('hide'),
      };
    },
    take(action) {
      const had = pressed.has(action);
      pressed.delete(action);
      return had;
    },
    takeClick() {
      const c = mouse.clicked;
      mouse.clicked = null;
      return c;
    },
    /** Drops the presses one step consumed. */
    endStep() {
      pressed.delete('jump');
      pressed.delete('hide');
    },
    clear() {
      pressed.clear();
      mouse.clicked = null;
    },
  };
}
