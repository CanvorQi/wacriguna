import { TERRAIN, DETAIL_SCALES } from './config.js';
import { mulberry32, createPerlin, randInt, pick } from './noise.js';

export const TILE_W = 64;
export const TILE_H = 32;

const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]];

export function neighbors(size, idx) {
  const x = idx % size, y = Math.floor(idx / size);
  const out = [];
  for (const [dx, dy] of DIRS) {
    const nx = x + dx, ny = y + dy;
    if (nx >= 0 && ny >= 0 && nx < size && ny < size) out.push(ny * size + nx);
  }
  return out;
}

export function tileToWorld(x, y) {
  return { x: (x - y) * TILE_W / 2, y: (x + y) * TILE_H / 2 };
}

export function worldToTile(wx, wy) {
  const a = wx / (TILE_W / 2), b = wy / (TILE_H / 2);
  return { x: Math.round((a + b) / 2), y: Math.round((b - a) / 2) };
}

function quantile(values, q) {
  const s = [...values].sort((a, b) => a - b);
  return s[Math.min(s.length - 1, Math.floor(q * s.length))];
}

function components(tiles, size) {
  const comp = new Int32Array(tiles.length).fill(-1);
  const list = [];
  for (let i = 0; i < tiles.length; i++) {
    if (tiles[i].type === 'sea' || comp[i] !== -1) continue;
    const id = list.length, members = [i];
    comp[i] = id;
    for (let k = 0; k < members.length; k++) {
      for (const n of neighbors(size, members[k])) {
        if (tiles[n].type !== 'sea' && comp[n] === -1) { comp[n] = id; members.push(n); }
      }
    }
    list.push(members);
  }
  return list;
}

function connectIslands(tiles, size) {
  let comps = components(tiles, size);
  if (comps.length <= 1) return;
  comps.sort((a, b) => b.length - a.length);
  const main = new Set(comps[0]);

  for (const comp of comps.slice(1)) {
    if (comp.length < 3) {
      for (const i of comp) tiles[i].type = 'sea';
      continue;
    }
    let best = null, bestD = Infinity;
    for (const a of comp) {
      const ax = a % size, ay = Math.floor(a / size);
      for (const b of main) {
        const d = Math.abs(ax - b % size) + Math.abs(ay - Math.floor(b / size));
        if (d < bestD) { bestD = d; best = [a, b]; }
      }
    }
    let x = best[0] % size, y = Math.floor(best[0] / size);
    const tx = best[1] % size, ty = Math.floor(best[1] / size);
    while (x !== tx || y !== ty) {
      if (x !== tx) x += Math.sign(tx - x); else y += Math.sign(ty - y);
      const t = tiles[y * size + x];
      if (t.type === 'sea') t.type = 'plain';
    }
    for (const i of comp) main.add(i);
  }
}

function pickDecor(rng, type) {
  if (type === 'forest') return rng() < 0.5 ? 'trees1' : 'trees2';
  if (type === 'mountain') return rng() < 0.6 ? 'rocks' : null;
  if (type === 'plain') {
    const r = rng();
    if (r < 0.10) return 'grove';
    if (r < 0.18) return 'trees1';
  }
  return null;
}

export function generateMap(seed, size, detail) {
  const rng = mulberry32(seed);
  const elev = createPerlin(rng);
  const moist = createPerlin(rng);
  const scale = DETAIL_SCALES[detail];
  const half = (size - 1) / 2;

  const e = [], m = [];
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const dx = (x - half) / half, dy = (y - half) / half;
      const edge = Math.pow(Math.max(Math.abs(dx), Math.abs(dy)), 3) * 0.35;
      e.push(elev(x / scale, y / scale) - edge);
      m.push(moist(x / scale + 100, y / scale + 100));
    }
  }

  const seaLevel = quantile(e, 0.22);
  const peakLevel = quantile(e, 0.88);
  const land = m.filter((_, i) => e[i] >= seaLevel && e[i] < peakLevel);
  const forestLevel = quantile(land, 0.62);

  const tiles = [];
  for (let i = 0; i < size * size; i++) {
    let type = 'plain';
    if (e[i] < seaLevel) type = 'sea';
    else if (e[i] >= peakLevel) type = 'mountain';
    else if (m[i] >= forestLevel) type = 'forest';
    tiles.push({ x: i % size, y: Math.floor(i / size), type });
  }

  connectIslands(tiles, size);

  for (const t of tiles) {
    const def = TERRAIN[t.type];
    t.owner = -1;
    t.home = 0; t.research = 0; t.castle = 0; t.barracks = 0;
    t.soldiers = 0;
    t.capital = false;
    t.yield = { wood: 0, stone: 0, iron: 0, food: 0, gold: 0 };
    t.basePop = 0;
    t.pop = 0;
    t.decor = null;
    if (!def) continue;
    for (const r in t.yield) t.yield[r] = randInt(rng, def[r][0], def[r][1]);
    t.basePop = randInt(rng, def.pop[0], def.pop[1]);
    t.pop = t.basePop;
    t.decor = pickDecor(rng, t.type);
  }

  return { tiles, rng };
}

// Farthest-point sampling so capitals are spread out across the map.
export function pickStarts(tiles, size, count, rng) {
  const margin = size >= 20 ? 2 : 1;
  const inner = t => t.x >= margin && t.y >= margin && t.x < size - margin && t.y < size - margin;
  let cands = tiles.filter(t => (t.type === 'plain' || t.type === 'forest') && inner(t));
  if (cands.length < count * 3) cands = tiles.filter(t => t.type === 'plain' || t.type === 'forest');
  cands = cands.map(t => t.y * size + t.x);
  const starts = [pick(rng, cands)];
  while (starts.length < count && starts.length < cands.length) {
    let best = -1, bestScore = -1;
    for (const c of cands) {
      if (starts.includes(c)) continue;
      const cx = c % size, cy = Math.floor(c / size);
      let minD = Infinity;
      for (const s of starts) {
        const d = Math.hypot(cx - s % size, cy - Math.floor(s / size));
        if (d < minD) minD = d;
      }
      const score = minD + rng() * 1.5;
      if (score > bestScore) { bestScore = score; best = c; }
    }
    starts.push(best);
  }
  return starts;
}
