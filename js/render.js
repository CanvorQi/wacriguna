import { TILE_W, TILE_H, tileToWorld, worldToTile } from './map.js';

const SPR = {
  plain: [0, 0, 64, 32], forest: [64, 0, 64, 32], sea: [0, 32, 64, 32], mountain: [64, 32, 64, 32],
  fill: [0, 64, 64, 32], outline: [64, 64, 64, 32],
  trees1: [128, 0, 64, 32], trees2: [192, 0, 64, 32], grove: [256, 0, 64, 32],
  village1: [128, 32, 64, 32], village2: [192, 32, 64, 32], rocks: [256, 32, 64, 32],
  shieldOutline: [160, 80, 16, 16], shieldFill: [176, 80, 16, 16],
};
const ICON = { castle: [0, 80, 16, 16], barracks: [64, 80, 16, 16] };

export const MIN_ZOOM = 0.5;
export const MAX_ZOOM = 5;

function loadImage(src) {
  return new Promise((res, rej) => {
    const img = new Image();
    img.onload = () => res(img);
    img.onerror = rej;
    img.src = src;
  });
}

export async function createRenderer(canvas) {
  const [tiles, icons] = await Promise.all([loadImage('assets/img/tiles.png'), loadImage('assets/img/icons.png')]);
  const ctx = canvas.getContext('2d');
  const tintCache = new Map();
  const cam = { x: 0, y: 0, zoom: 2 };
  let w = 0, h = 0, dpr = 1;
  const fx = { arrows: [], flashes: [] };

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    w = canvas.clientWidth; h = canvas.clientHeight;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
  }
  resize();

  function tinted(key, color) {
    const id = key + color;
    let c = tintCache.get(id);
    if (c) return c;
    const [sx, sy, sw, sh] = SPR[key];
    c = document.createElement('canvas');
    c.width = sw; c.height = sh;
    const g = c.getContext('2d');
    g.drawImage(tiles, sx, sy, sw, sh, 0, 0, sw, sh);
    g.globalCompositeOperation = 'source-in';
    g.fillStyle = color;
    g.fillRect(0, 0, sw, sh);
    tintCache.set(id, c);
    return c;
  }

  function spr(key, x, y) {
    const [sx, sy, sw, sh] = SPR[key];
    ctx.drawImage(tiles, sx, sy, sw, sh, x, y, sw, sh);
  }

  function worldToScreen(wx, wy) {
    return { x: (wx - cam.x) * cam.zoom + w / 2, y: (wy - cam.y) * cam.zoom + h / 2 };
  }

  function screenToWorld(sx, sy) {
    return { x: (sx - w / 2) / cam.zoom + cam.x, y: (sy - h / 2) / cam.zoom + cam.y };
  }

  function pickTile(state, sx, sy) {
    const wp = screenToWorld(sx, sy);
    const { x, y } = worldToTile(wp.x, wp.y);
    if (x < 0 || y < 0 || x >= state.size || y >= state.size) return -1;
    return y * state.size + x;
  }

  function clampCamera(state) {
    const s = state.size;
    const maxX = s * TILE_W / 2, maxY = s * TILE_H;
    cam.x = Math.max(-maxX, Math.min(maxX, cam.x));
    cam.y = Math.max(0, Math.min(maxY, cam.y));
    cam.zoom = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, cam.zoom));
  }

  function centerOn(state, idx) {
    const p = tileToWorld(idx % state.size, Math.floor(idx / state.size));
    cam.x = p.x; cam.y = p.y;
    clampCamera(state);
  }

  function zoomAt(state, factor, sx, sy) {
    const before = screenToWorld(sx, sy);
    cam.zoom = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, cam.zoom * factor));
    const after = screenToWorld(sx, sy);
    cam.x += before.x - after.x;
    cam.y += before.y - after.y;
    clampCamera(state);
  }

  function addArrow(state, from, to, color) {
    fx.arrows.push({ from, to, color, start: performance.now() });
  }

  function addFlash(idx, color) {
    fx.flashes.push({ idx, color, start: performance.now() });
  }

  function edge(owner, state, x, y, dx, dy) {
    const nx = x + dx, ny = y + dy;
    if (nx < 0 || ny < 0 || nx >= state.size || ny >= state.size) return true;
    return state.tiles[ny * state.size + nx].owner !== owner;
  }

  function draw(state, view) {
    const now = performance.now();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = '#1b1a26';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    if (!state) return;

    const z = cam.zoom * dpr;
    ctx.setTransform(z, 0, 0, z, Math.round((w / 2 - cam.x * cam.zoom) * dpr), Math.round((h / 2 - cam.y * cam.zoom) * dpr));
    ctx.imageSmoothingEnabled = false;

    const tl = screenToWorld(-TILE_W * cam.zoom, -TILE_H * 2 * cam.zoom);
    const br = screenToWorld(w + TILE_W * cam.zoom, h + TILE_H * 2 * cam.zoom);
    const visible = [];
    for (let i = 0; i < state.tiles.length; i++) {
      const t = state.tiles[i];
      const p = tileToWorld(t.x, t.y);
      if (p.x < tl.x || p.x > br.x || p.y < tl.y || p.y > br.y) continue;
      visible.push([i, t, p.x - TILE_W / 2, p.y - TILE_H / 2]);
    }

    for (const [, t, x, y] of visible) spr(t.type, x, y);

    ctx.globalAlpha = 0.38;
    for (const [, t, x, y] of visible) {
      if (t.owner >= 0) ctx.drawImage(tinted('fill', state.countries[t.owner].color), x, y);
    }
    ctx.globalAlpha = 1;

    ctx.lineWidth = 1.5;
    ctx.lineCap = 'round';
    for (const [, t, x, y] of visible) {
      if (t.owner < 0) continue;
      const cx = x + TILE_W / 2, cy = y + TILE_H / 2;
      ctx.strokeStyle = state.countries[t.owner].color;
      ctx.beginPath();
      if (edge(t.owner, state, t.x, t.y, 1, 0)) { ctx.moveTo(cx + 31, cy); ctx.lineTo(cx, cy + 15.5); }
      if (edge(t.owner, state, t.x, t.y, -1, 0)) { ctx.moveTo(cx, cy - 15.5); ctx.lineTo(cx - 31, cy); }
      if (edge(t.owner, state, t.x, t.y, 0, 1)) { ctx.moveTo(cx - 31, cy); ctx.lineTo(cx, cy + 15.5); }
      if (edge(t.owner, state, t.x, t.y, 0, -1)) { ctx.moveTo(cx, cy - 15.5); ctx.lineTo(cx + 31, cy); }
      ctx.stroke();
    }

    for (const [, t, x, y] of visible) {
      let decor = t.decor;
      if (t.owner >= 0 && t.type === 'plain') {
        if (t.home >= 6) decor = 'village2';
        else if (t.home >= 3) decor = 'village1';
      }
      if (decor) spr(decor, x, y - 4);
    }

    for (const [, t, x, y] of visible) {
      if (t.capital && t.owner >= 0) {
        spr('shieldOutline', x + 24, y + 2);
        ctx.drawImage(tinted('shieldFill', state.countries[t.owner].color), x + 24, y + 2);
      }
      if (t.castle > 0) {
        const [sx, sy, sw, sh] = ICON.castle;
        ctx.drawImage(icons, sx, sy, sw, sh, x + 40, y + 4, 12, 12);
      }
    }

    for (const f of fx.flashes) {
      const k = (now - f.start) / 700;
      if (k >= 1) continue;
      const t = state.tiles[f.idx];
      const p = tileToWorld(t.x, t.y);
      ctx.globalAlpha = 0.6 * (1 - k);
      ctx.drawImage(tinted('fill', f.color), p.x - TILE_W / 2, p.y - TILE_H / 2);
    }
    ctx.globalAlpha = 1;
    fx.flashes = fx.flashes.filter(f => now - f.start < 700);

    const outline = (idx, color, alpha = 1) => {
      const t = state.tiles[idx];
      const p = tileToWorld(t.x, t.y);
      ctx.globalAlpha = alpha;
      ctx.drawImage(tinted('outline', color), p.x - TILE_W / 2, p.y - TILE_H / 2);
      ctx.globalAlpha = 1;
    };
    if (view.hover >= 0 && view.hover !== view.selected) outline(view.hover, '#ffffff', 0.45);
    const pulse = 0.55 + 0.45 * Math.sin(now / 180);
    for (const i of view.targets) outline(i, state.tiles[i].owner === 0 ? '#7dffb2' : '#ff5a4f', pulse);
    if (view.selected >= 0) outline(view.selected, '#ffe066');

    for (const a of fx.arrows) {
      const k = Math.min(1, (now - a.start) / 450);
      const fade = 1 - Math.max(0, (now - a.start - 450) / 450);
      const A = state.tiles[a.from], B = state.tiles[a.to];
      const p = tileToWorld(A.x, A.y), q = tileToWorld(B.x, B.y);
      const ex = p.x + (q.x - p.x) * k, ey = p.y + (q.y - p.y) * k;
      ctx.globalAlpha = fade;
      ctx.strokeStyle = a.color;
      ctx.fillStyle = a.color;
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(ex, ey); ctx.stroke();
      const ang = Math.atan2(ey - p.y, ex - p.x);
      ctx.beginPath();
      ctx.moveTo(ex + Math.cos(ang) * 5, ey + Math.sin(ang) * 5);
      ctx.lineTo(ex + Math.cos(ang + 2.4) * 7, ey + Math.sin(ang + 2.4) * 7);
      ctx.lineTo(ex + Math.cos(ang - 2.4) * 7, ey + Math.sin(ang - 2.4) * 7);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    fx.arrows = fx.arrows.filter(a => now - a.start < 900);

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const fs = Math.round(Math.max(11, Math.min(18, 8 * cam.zoom)));
    ctx.font = `${fs}px pixelify, monospace`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (const [, t] of visible) {
      if (t.soldiers <= 0 || t.owner < 0) continue;
      const p = tileToWorld(t.x, t.y);
      const s = worldToScreen(p.x, p.y + 6);
      const label = String(t.soldiers);
      const bw = ctx.measureText(label).width + fs * 0.8, bh = fs * 1.15;
      ctx.fillStyle = 'rgba(20,18,30,0.85)';
      ctx.fillRect(Math.round(s.x - bw / 2), Math.round(s.y - bh / 2), Math.round(bw), Math.round(bh));
      ctx.fillStyle = state.countries[t.owner].color;
      ctx.fillRect(Math.round(s.x - bw / 2), Math.round(s.y + bh / 2 - 2), Math.round(bw), 2);
      ctx.fillStyle = '#fff';
      ctx.fillText(label, s.x, s.y);
    }
  }

  return { cam, resize, draw, pickTile, centerOn, zoomAt, clampCamera, addArrow, addFlash, screenToWorld };
}
