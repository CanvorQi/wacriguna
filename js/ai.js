import * as C from './config.js';
import * as G from './game.js';
import { neighbors } from './map.js';

// Spending actions, tried in this order until the difficulty's action budget is used.
const ORDER = {
  aggressive: ['defend', 'train', 'military', 'expand', 'research', 'economy'],
  builder:    ['defend', 'economy', 'research', 'expand', 'military', 'train'],
  expander:   ['expand', 'defend', 'economy', 'train', 'military', 'research'],
};
// Troop orders cost nothing, so they run every decision outside the budget.
const MOVES = { aggressive: 3, builder: 1, expander: 2 };
const THRESHOLD_SHIFT = { aggressive: -0.1, builder: 0.15, expander: 0 };

export function runAI(state) {
  const diff = C.DIFFICULTY[state.opts.difficulty];
  for (const c of state.countries) {
    if (c.isPlayer || !c.alive || state.over) continue;
    if (--c.aiTimer > 0) continue;
    c.aiTimer = diff.interval;
    think(state, c, diff);
  }
}

function think(state, c, diff) {
  const ctx = analyse(state, c);
  const refresh = () => Object.assign(ctx, analyse(state, c));

  const war = state.day >= diff.grace;
  for (let i = 0; i < MOVES[c.personality]; i++) {
    const attacked = war && ACTIONS.attack(state, c, ctx, diff);
    if (attacked) refresh();
    const staged = war && ACTIONS.stage(state, c, ctx);
    if (staged) refresh();
    const moved = ACTIONS.reinforce(state, c, ctx);
    if (moved) refresh();
    if (!attacked && !staged && !moved) break;
  }

  let done = 0;
  for (const step of ORDER[c.personality]) {
    if (done >= diff.actions) break;
    if (ACTIONS[step](state, c, ctx, diff)) {
      done++;
      refresh();
    }
  }
}

function analyse(state, c) {
  const owned = G.ownedTiles(state, c.id);
  const border = [], frontier = [], interior = [];
  for (const i of owned) {
    const ns = neighbors(state.size, i);
    const hostile = ns.some(n => state.tiles[n].owner >= 0 && state.tiles[n].owner !== c.id);
    const open = ns.some(n => state.tiles[n].owner === -1 && state.tiles[n].type !== 'sea');
    if (hostile) border.push(i);
    else interior.push(i);
    if (open) frontier.push(i);
  }
  return { owned, border, frontier, interior, dist: frontDistance(state, c.id, border) };
}

// BFS distance (through own tiles) from every owned tile to the nearest hostile border.
function frontDistance(state, cid, border) {
  const dist = new Map();
  const q = [...border];
  for (const b of border) dist.set(b, 0);
  for (let k = 0; k < q.length; k++) {
    for (const n of neighbors(state.size, q[k])) {
      if (state.tiles[n].owner === cid && !dist.has(n)) { dist.set(n, dist.get(q[k]) + 1); q.push(n); }
    }
  }
  return dist;
}

function enemyThreat(state, idx, cid) {
  let max = 0;
  for (const n of neighbors(state.size, idx)) {
    const t = state.tiles[n];
    if (t.owner >= 0 && t.owner !== cid) max = Math.max(max, G.attackPower(state, t.owner, t.soldiers));
  }
  return max;
}

function tileValue(t) {
  const y = t.yield;
  return y.wood + y.stone + y.iron * 1.5 + y.food + y.gold + t.basePop * 0.3;
}

function cheapestUpgrade(state, c, tiles, kinds) {
  let best = null, bestCost = Infinity;
  for (const i of tiles) {
    const t = state.tiles[i];
    for (const k of kinds) {
      if (t[k] >= C.MAX_LEVEL) continue;
      const cost = C.buildCost(k, t[k]);
      const total = Object.values(cost).reduce((a, b) => a + b, 0);
      if (total < bestCost && G.canAfford(c, cost)) { bestCost = total; best = [i, k]; }
    }
  }
  return best;
}

// Keep a little stock so the AI doesn't spend itself into starvation.
function hasReserve(c) {
  return c.res.food > 40 && c.res.gold > 15 && c.income.food > 0;
}

const ACTIONS = {
  attack(state, c, ctx, diff) {
    const threshold = diff.threshold + THRESHOLD_SHIFT[c.personality];
    let best = null;
    for (const i of ctx.border) {
      const t = state.tiles[i];
      if (t.soldiers < 3) continue;
      for (const n of neighbors(state.size, i)) {
        const e = state.tiles[n];
        if (e.owner < 0 || e.owner === c.id) continue;
        const ratio = G.attackPower(state, c.id, t.soldiers) / Math.max(0.1, G.defensePower(state, e));
        const score = ratio + (e.capital ? 0.3 : 0);
        if (ratio >= threshold && (!best || score > best.score)) best = { from: i, to: n, score };
      }
    }
    if (!best) return false;
    return G.send(state, c.id, best.from, best.to, state.tiles[best.from].soldiers);
  },

  // Gather troops next to the weakest hostile tile so an attack becomes possible.
  stage(state, c, ctx) {
    let best = null;
    for (const i of ctx.border) {
      for (const n of neighbors(state.size, i)) {
        const e = state.tiles[n];
        if (e.owner < 0 || e.owner === c.id) continue;
        const d = G.defensePower(state, e);
        if (!best || d < best.d) best = { stage: i, d };
      }
    }
    if (!best) return false;
    for (const m of neighbors(state.size, best.stage)) {
      const t = state.tiles[m];
      if (t.owner !== c.id || t.soldiers < 2) continue;
      const keep = ctx.border.includes(m) ? Math.ceil(enemyThreat(state, m, c.id) / G.defenseMult(state, t)) : 0;
      const n = t.soldiers - keep;
      if (n >= 2) return G.send(state, c.id, m, best.stage, n);
    }
    return false;
  },

  defend(state, c, ctx) {
    for (const i of ctx.border) {
      const t = state.tiles[i];
      const threat = enemyThreat(state, i, c.id);
      if (threat <= G.defensePower(state, t)) continue;
      if (t.barracks > 0) {
        const n = G.maxTrain(state, c.id, i);
        if (n > 0 && G.train(state, c.id, i, n)) return true;
      }
      if (t.castle < 3 && G.upgrade(state, c.id, i, 'castle')) return true;
      if (t.barracks === 0 && G.upgrade(state, c.id, i, 'barracks')) return true;
    }
    return false;
  },

  train(state, c, ctx) {
    if (!hasReserve(c)) return false;
    const spots = ctx.border.length ? ctx.border : ctx.owned;
    for (const i of spots) {
      const t = state.tiles[i];
      if (t.barracks <= 0) continue;
      const n = Math.floor(G.maxTrain(state, c.id, i) * 0.6);
      if (n >= 2 && G.train(state, c.id, i, n)) return true;
    }
    return false;
  },

  reinforce(state, c, ctx) {
    for (const i of ctx.interior) {
      const t = state.tiles[i];
      if (t.soldiers < 2 || !ctx.dist.has(i)) continue;
      const d = ctx.dist.get(i);
      const step = neighbors(state.size, i).find(n => state.tiles[n].owner === c.id && ctx.dist.get(n) < d);
      if (step !== undefined) return G.send(state, c.id, i, step, t.soldiers);
    }
    return false;
  },

  military(state, c, ctx) {
    const spots = ctx.border.length ? ctx.border : ctx.frontier;
    const choice = cheapestUpgrade(state, c, spots, ['barracks', 'castle']);
    return choice ? G.upgrade(state, c.id, choice[0], choice[1]) : false;
  },

  expand(state, c) {
    const cost = G.conquerCostFor(state, c.id);
    if (!G.canAfford(c, cost)) return false;
    let best = -1, bestV = -1;
    for (let i = 0; i < state.tiles.length; i++) {
      if (!G.canConquer(state, c.id, i)) continue;
      const v = tileValue(state.tiles[i]);
      if (v > bestV) { bestV = v; best = i; }
    }
    return best >= 0 && G.conquer(state, c.id, best);
  },

  economy(state, c, ctx) {
    const kinds = c.income.food < 3 ? ['home'] : ['home', 'research'];
    const choice = cheapestUpgrade(state, c, ctx.owned, kinds);
    return choice ? G.upgrade(state, c.id, choice[0], choice[1]) : false;
  },

  research(state, c) {
    const prefs = c.personality === 'aggressive'
      ? ['sword', 'shield', 'hoe', 'pickaxe', 'axe']
      : ['hoe', 'axe', 'pickaxe', 'shield', 'sword'];
    let best = null;
    for (const k of prefs) if (!best || c.tech[k] < c.tech[best]) best = k;
    return G.research(state, c.id, best);
  },
};
