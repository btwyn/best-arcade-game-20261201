// Keyboard + mouse input. WASD/arrows move, mouse aims, click/Space fires, Shift dashes.
export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;

export function createInput(canvas) {
  const keys = new Set();
  let actions = 0;
  let mouseX = 640; let mouseY = 400; let mouseDown = false;
  let dashQueued = false;

  function key(e) { return e.key.length === 1 ? e.key.toLowerCase() : e.key; }
  window.addEventListener('keydown', (e) => {
    const k = key(e);
    if ([' ', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) e.preventDefault();
    if (!e.repeat) {
      if (k === ' ' || k === 'enter') actions |= ACTION_CONFIRM;
      if (k === 'p' || k === 'escape') actions |= ACTION_PAUSE;
      if (k === 'shift') dashQueued = true;
    }
    keys.add(k);
  });
  window.addEventListener('keyup', (e) => keys.delete(key(e)));
  canvas.addEventListener('mousemove', (e) => {
    const r = canvas.getBoundingClientRect();
    mouseX = (e.clientX - r.left) * (canvas.width / r.width);
    mouseY = (e.clientY - r.top) * (canvas.height / r.height);
  });
  canvas.addEventListener('mousedown', (e) => {
    if (e.button === 0) { mouseDown = true; actions |= ACTION_CONFIRM; }
  });
  window.addEventListener('mouseup', () => { mouseDown = false; });
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());

  function move() {
    let x = 0; let y = 0;
    if (keys.has('a') || keys.has('arrowleft')) x -= 1;
    if (keys.has('d') || keys.has('arrowright')) x += 1;
    if (keys.has('w') || keys.has('arrowup')) y -= 1;
    if (keys.has('s') || keys.has('arrowdown')) y += 1;
    if (x !== 0 && y !== 0) { x *= 0.7071; y *= 0.7071; }
    return { x, y };
  }

  return {
    move,
    aim() { return { x: mouseX, y: mouseY }; },
    firing() { return mouseDown || keys.has(' '); },
    takeDash() { const d = dashQueued; dashQueued = false; return d; },
    takeActions() { const a = actions; actions = 0; return a; },
  };
}
