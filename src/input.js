// Keyboard, mouse and touch, reduced to a handful of named actions.
const KEYS = {
  KeyW: 'forward', ArrowUp: 'forward', KeyS: 'back', ArrowDown: 'back',
  KeyA: 'left', ArrowLeft: 'left', KeyD: 'right', ArrowRight: 'right',
  ShiftLeft: 'run', ShiftRight: 'run', Space: 'jump',
  KeyF: 'cheer', KeyE: 'interact', KeyC: 'call', KeyR: 'reset',
};

export function createInput(canvas) {
  const held = new Set(), pressed = new Set();
  const look = { x: 0, y: 0, zoom: 0 };
  const stick = { x: 0, y: 0 };

  const press = (action) => { if (!held.has(action)) pressed.add(action); held.add(action); };
  addEventListener('keydown', (e) => {
    const action = KEYS[e.code];
    if (!action || e.ctrlKey || e.metaKey || e.altKey) return;
    e.preventDefault();
    press(action);
  });
  addEventListener('keyup', (e) => held.delete(KEYS[e.code]));
  addEventListener('blur', () => { held.clear(); stick.x = stick.y = 0; });

  // Drag to look; two fingers pinch to zoom.
  const pointers = new Map();
  canvas.addEventListener('pointerdown', (e) => {
    canvas.setPointerCapture(e.pointerId);
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  });
  canvas.addEventListener('pointermove', (e) => {
    const last = pointers.get(e.pointerId);
    if (!last) return;
    const spread = () => { const [a, b] = [...pointers.values()]; return Math.hypot(a.x - b.x, a.y - b.y); };
    const before = pointers.size === 2 ? spread() : 0;
    const dx = e.clientX - last.x, dy = e.clientY - last.y;
    last.x = e.clientX;
    last.y = e.clientY;
    if (pointers.size === 2) look.zoom += (before - spread()) * 4;
    else { look.x += dx; look.y += dy; }
  });
  const release = (e) => pointers.delete(e.pointerId);
  canvas.addEventListener('pointerup', release);
  canvas.addEventListener('pointercancel', release);
  canvas.addEventListener('wheel', (e) => { e.preventDefault(); look.zoom += e.deltaY; }, { passive: false });

  // On-screen stick and buttons (style.css shows them on touch devices).
  const pad = document.getElementById('stick'), knob = pad.firstElementChild;
  const setStick = (x, y) => {
    const length = Math.max(1, Math.hypot(x, y));
    stick.x = x / length;
    stick.y = y / length;
    knob.style.transform = `translate(${stick.x * 36}px, ${-stick.y * 36}px)`;
  };
  const dragStick = (e) => {
    const r = pad.getBoundingClientRect();
    setStick((e.clientX - r.left - r.width / 2) / 48, -(e.clientY - r.top - r.height / 2) / 48);
  };
  pad.addEventListener('pointerdown', (e) => { pad.setPointerCapture(e.pointerId); dragStick(e); });
  pad.addEventListener('pointermove', (e) => { if (pad.hasPointerCapture(e.pointerId)) dragStick(e); });
  for (const end of ['pointerup', 'pointercancel']) pad.addEventListener(end, () => setStick(0, 0));
  for (const button of document.querySelectorAll('#buttons [data-action]')) {
    const { action } = button.dataset;
    button.addEventListener('pointerdown', (e) => { e.preventDefault(); press(action); });
    for (const end of ['pointerup', 'pointercancel', 'pointerleave']) button.addEventListener(end, () => held.delete(action));
  }

  const axis = (plus, minus) => (held.has(plus) ? 1 : 0) - (held.has(minus) ? 1 : 0);
  return {
    look,
    held: (action) => held.has(action),
    pressed: (action) => pressed.has(action),                  // true only on the frame it went down
    move: () => ({ x: axis('right', 'left') + stick.x, y: axis('forward', 'back') + stick.y }),
    // On touch, push the stick all the way to run.
    running: (amount) => held.has('run') || (Math.hypot(stick.x, stick.y) > 0.9 && amount > 0.9),
    endFrame() { pressed.clear(); look.x = look.y = look.zoom = 0; },
  };
}
