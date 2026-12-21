const TAP_SLOP = 8;

export function createInput(canvas, renderer, { getState, onTap, onHover, onKey }) {
  const pointers = new Map();
  const keys = new Set();
  let dragged = false;
  let pinchDist = 0;
  let last = null;

  const pos = e => {
    const r = canvas.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  };

  canvas.addEventListener('pointerdown', e => {
    try { canvas.setPointerCapture(e.pointerId); } catch { /* synthetic or already released pointer */ }
    pointers.set(e.pointerId, pos(e));
    if (pointers.size === 1) { dragged = false; last = pos(e); }
    if (pointers.size === 2) {
      const [a, b] = [...pointers.values()];
      pinchDist = Math.hypot(a.x - b.x, a.y - b.y);
      dragged = true;
    }
  });

  canvas.addEventListener('pointermove', e => {
    const state = getState();
    const p = pos(e);
    if (!pointers.has(e.pointerId)) {
      if (e.pointerType === 'mouse' && state) onHover(renderer.pickTile(state, p.x, p.y));
      return;
    }
    const prev = pointers.get(e.pointerId);
    pointers.set(e.pointerId, p);
    if (!state) return;
    const cam = renderer.cam;

    if (pointers.size === 1) {
      if (!dragged && Math.hypot(p.x - last.x, p.y - last.y) > TAP_SLOP) dragged = true;
      if (dragged) {
        cam.x -= (p.x - prev.x) / cam.zoom;
        cam.y -= (p.y - prev.y) / cam.zoom;
        renderer.clampCamera(state);
      }
    } else if (pointers.size === 2) {
      const [a, b] = [...pointers.values()];
      const d = Math.hypot(a.x - b.x, a.y - b.y);
      const mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
      if (pinchDist > 0) renderer.zoomAt(state, d / pinchDist, mid.x, mid.y);
      cam.x -= (p.x - prev.x) / 2 / cam.zoom;
      cam.y -= (p.y - prev.y) / 2 / cam.zoom;
      renderer.clampCamera(state);
      pinchDist = d;
    }
  });

  const end = e => {
    if (!pointers.has(e.pointerId)) return;
    const p = pos(e);
    pointers.delete(e.pointerId);
    if (pointers.size === 0 && !dragged && e.type === 'pointerup') {
      const state = getState();
      if (state) onTap(renderer.pickTile(state, p.x, p.y));
    }
    if (pointers.size < 2) pinchDist = 0;
  };
  canvas.addEventListener('pointerup', end);
  canvas.addEventListener('pointercancel', end);
  canvas.addEventListener('pointerleave', () => onHover(-1));

  canvas.addEventListener('wheel', e => {
    e.preventDefault();
    const state = getState();
    if (!state) return;
    const p = pos(e);
    renderer.zoomAt(state, e.deltaY < 0 ? 1.15 : 1 / 1.15, p.x, p.y);
  }, { passive: false });

  window.addEventListener('keydown', e => {
    if (e.target.closest && e.target.closest('input, textarea, select')) return;
    keys.add(e.code);
    onKey(e);
  });
  window.addEventListener('keyup', e => keys.delete(e.code));
  window.addEventListener('blur', () => keys.clear());

  function update(dt) {
    const state = getState();
    if (!state) return;
    const cam = renderer.cam;
    const speed = 500 * dt / cam.zoom;
    if (keys.has('KeyW') || keys.has('ArrowUp')) cam.y -= speed;
    if (keys.has('KeyS') || keys.has('ArrowDown')) cam.y += speed;
    if (keys.has('KeyA') || keys.has('ArrowLeft')) cam.x -= speed;
    if (keys.has('KeyD') || keys.has('ArrowRight')) cam.x += speed;
    if (keys.has('Equal') || keys.has('NumpadAdd')) renderer.zoomAt(state, 1 + dt * 2, canvas.clientWidth / 2, canvas.clientHeight / 2);
    if (keys.has('Minus') || keys.has('NumpadSubtract')) renderer.zoomAt(state, 1 - dt * 2, canvas.clientWidth / 2, canvas.clientHeight / 2);
    renderer.clampCamera(state);
  }

  return { update };
}
