import * as C from './config.js';
import { generateMap, pickStarts, neighbors } from './map.js';
import { mulberry32, shuffle } from './noise.js';

const listeners = [];
export function onEvent(fn) { listeners.push(fn); }
function emit(ev) { for (const fn of listeners) fn(ev); }

export const PLAYER = 0;

export function newGame(opts) {
  const seed = Math.floor(Math.random() * 2 ** 31);
  const size = C.MAP_SIZES[opts.size];
  const { tiles, rng } = generateMap(seed, size, opts.detail);
  const total = opts.enemies + 1;
  const starts = pickStarts(tiles, size, total, rng);

  const colors = C.COUNTRY_COLORS.filter((_, i) => i !== opts.color);
  const names = shuffle(mulberry32(seed ^ 0x5bd1e995), [...C.AI_NAMES]);
  const countries = [];
  for (let i = 0; i < starts.length; i++) {
    const isPlayer = i === PLAYER;
    countries.push({
      id: i,
      name: isPlayer ? null : names[i - 1],
      color: isPlayer ? C.COUNTRY_COLORS[opts.color] : colors[i - 1],
      isPlayer,
      alive: true,
      res: { ...C.START_RES },
      tech: { axe: 0, pickaxe: 0, hoe: 0, sword: 0, shield: 0 },
      capital: starts[i],
      origCapital: starts[i],
      penalty: 0,
      personality: isPlayer ? null : C.PERSONALITIES[Math.floor(rng() * C.PERSONALITIES.length)],
      aiTimer: Math.floor(rng() * 2),
      income: null,
    });
    const t = tiles[starts[i]];
    t.owner = i;
    t.capital = true;
    t.pop = Math.max(t.pop, C.START_CAPITAL.pop);
    t.basePop = Math.max(t.basePop, C.START_CAPITAL.pop - C.POP_PER_HOME * C.START_CAPITAL.home);
    t.soldiers = C.START_CAPITAL.soldiers;
    t.barracks = C.START_CAPITAL.barracks;
    t.home = C.START_CAPITAL.home;
  }

  const state = {
    v: 1, seed, size, day: 0, dayTimer: 0, speed: 1, opts, tiles, countries,
    stats: { battlesWon: 0, tilesConquered: 0 },
    over: null,
  };
  for (const c of countries) c.income = countryIncome(state, c);
  return state;
}

// ---------- queries ----------

export function ownedTiles(state, cid) {
  const out = [];
  for (let i = 0; i < state.tiles.length; i++) if (state.tiles[i].owner === cid) out.push(i);
  return out;
}

export function landCount(state) {
  return state.tiles.reduce((n, t) => n + (t.type !== 'sea' ? 1 : 0), 0);
}

export function borders(state, idx, cid) {
  return neighbors(state.size, idx).some(n => state.tiles[n].owner === cid);
}

export function popCap(t) {
  return t.basePop + t.home * C.POP_PER_HOME;
}

function prodMult(state, c) {
  let m = c.penalty > 0 ? 1 - C.CAPITAL_PENALTY : 1;
  if (!c.isPlayer) m *= C.DIFFICULTY[state.opts.difficulty].prod;
  return m;
}

export function tileYield(state, t) {
  const c = state.countries[t.owner];
  const tech = c ? c.tech : { axe: 0, pickaxe: 0, hoe: 0 };
  const m = c ? prodMult(state, c) : 1;
  const b = C.TECH_BONUS;
  return {
    wood: (t.yield.wood + t.pop * C.POP_YIELD.wood) * (1 + b * tech.axe) * m,
    stone: (t.yield.stone + t.pop * C.POP_YIELD.stone) * (1 + b * tech.pickaxe) * m,
    iron: (t.yield.iron + t.pop * C.POP_YIELD.iron) * (1 + b * tech.pickaxe) * m,
    food: (t.yield.food + t.pop * C.POP_YIELD.food) * (1 + b * tech.hoe) * m,
    gold: (t.yield.gold + t.pop * C.POP_YIELD.gold) * m,
    research: (t.research * C.RESEARCH_PER_LEVEL + (t.capital ? C.CAPITAL_RESEARCH : 0)) * m,
  };
}

export function countryIncome(state, c) {
  const inc = { wood: 0, stone: 0, iron: 0, food: 0, gold: 0, research: 0 };
  for (const t of state.tiles) {
    if (t.owner !== c.id) continue;
    const y = tileYield(state, t);
    for (const r in inc) inc[r] += y[r];
    inc.food -= t.pop * C.FOOD_PER_POP + t.soldiers * C.FOOD_PER_SOLDIER;
    inc.gold -= t.soldiers * C.GOLD_PER_SOLDIER;
  }
  return inc;
}

export function countryTotals(state, cid) {
  let pop = 0, soldiers = 0, land = 0;
  for (const t of state.tiles) {
    if (t.owner !== cid) continue;
    pop += t.pop; soldiers += t.soldiers; land++;
  }
  return { pop: Math.floor(pop), soldiers, land };
}

export function canAfford(c, cost) {
  for (const k in cost) if ((c.res[k] || 0) < cost[k]) return false;
  return true;
}

function pay(c, cost) {
  for (const k in cost) c.res[k] -= cost[k];
}

export function defenseMult(state, t) {
  const owner = state.countries[t.owner];
  const shield = owner ? owner.tech.shield : 0;
  return 1 + C.CASTLE_BONUS * t.castle + C.TECH_BONUS * shield + C.TERRAIN[t.type].defense;
}

export function defensePower(state, t) {
  const militia = t.owner >= 0 ? t.pop * C.MILITIA_RATE : 0;
  return (t.soldiers + militia) * defenseMult(state, t);
}

export function attackPower(state, cid, n) {
  return n * (1 + C.TECH_BONUS * state.countries[cid].tech.sword);
}

export function conquerCostFor(state, cid) {
  return C.conquerCost(ownedTiles(state, cid).length);
}

export function canConquer(state, cid, idx) {
  const t = state.tiles[idx];
  return t.type !== 'sea' && t.owner === -1 && borders(state, idx, cid);
}

export function moveTargets(state, idx) {
  const t = state.tiles[idx];
  if (t.owner < 0 || t.soldiers <= 0) return [];
  return neighbors(state.size, idx).filter(n => {
    const o = state.tiles[n];
    return o.type !== 'sea' && o.owner >= 0;
  });
}

export function maxTrain(state, cid, idx) {
  const t = state.tiles[idx], c = state.countries[cid];
  if (t.owner !== cid || t.barracks <= 0) return 0;
  let n = Math.min(t.barracks * C.SOLDIERS_PER_BARRACKS, Math.floor(t.pop) - 1);
  for (const k in C.SOLDIER_COST) n = Math.min(n, Math.floor(c.res[k] / C.SOLDIER_COST[k]));
  return Math.max(0, n);
}

// ---------- actions (return true on success) ----------

export function conquer(state, cid, idx) {
  const c = state.countries[cid];
  if (!canConquer(state, cid, idx)) return false;
  const cost = conquerCostFor(state, cid);
  if (!canAfford(c, cost)) return false;
  pay(c, cost);
  state.tiles[idx].owner = cid;
  if (c.isPlayer) state.stats.tilesConquered++;
  refreshIncome(state, c);
  return true;
}

export function upgrade(state, cid, idx, kind) {
  const t = state.tiles[idx], c = state.countries[cid];
  if (t.owner !== cid || t[kind] >= C.MAX_LEVEL) return false;
  const cost = C.buildCost(kind, t[kind]);
  if (!canAfford(c, cost)) return false;
  pay(c, cost);
  t[kind]++;
  refreshIncome(state, c);
  return true;
}

export function train(state, cid, idx, n) {
  const t = state.tiles[idx], c = state.countries[cid];
  n = Math.floor(n);
  if (n <= 0 || n > maxTrain(state, cid, idx)) return false;
  pay(c, C.costOf(C.SOLDIER_COST, n));
  t.pop -= n;
  t.soldiers += n;
  refreshIncome(state, c);
  return true;
}

export function disband(state, cid, idx, n) {
  const t = state.tiles[idx];
  n = Math.floor(n);
  if (t.owner !== cid || n <= 0 || n > t.soldiers) return false;
  t.soldiers -= n;
  t.pop += n;
  refreshIncome(state, state.countries[cid]);
  return true;
}

export function research(state, cid, tech) {
  const c = state.countries[cid];
  if (c.tech[tech] >= C.MAX_LEVEL) return false;
  const cost = C.techCost(tech, c.tech[tech]);
  if (!canAfford(c, cost)) return false;
  pay(c, cost);
  c.tech[tech]++;
  refreshIncome(state, c);
  return true;
}

export function send(state, cid, from, to, n) {
  const a = state.tiles[from], b = state.tiles[to];
  n = Math.floor(n);
  if (a.owner !== cid || n <= 0 || n > a.soldiers) return false;
  if (!moveTargets(state, from).includes(to)) return false;

  if (b.owner === cid) {
    a.soldiers -= n;
    b.soldiers += n;
    emit({ type: 'move', cid, from, to });
    refreshIncome(state, state.countries[cid]);
    return true;
  }
  return attack(state, cid, from, to, n);
}

function attack(state, cid, from, to, n) {
  const a = state.tiles[from], b = state.tiles[to];
  const defender = b.owner;
  const A = attackPower(state, cid, n);
  const D = defensePower(state, b);
  a.soldiers -= n;

  let won = false;
  if (A > D) {
    won = true;
    const survivors = Math.max(1, Math.round(n * (1 - D / A)));
    const wasCapital = b.capital;
    b.capital = false;
    b.owner = cid;
    b.soldiers = survivors;
    b.pop = Math.max(1, b.pop * (1 - C.WAR_POP_LOSS));
    if (cid === PLAYER) { state.stats.battlesWon++; state.stats.tilesConquered++; }
    if (wasCapital) loseCapital(state, defender);
    checkEliminated(state, defender);
  } else {
    const r = D > 0 ? A / D : 1;
    b.soldiers = Math.max(0, b.soldiers - Math.round(b.soldiers * r));
    b.pop = Math.max(1, b.pop - b.pop * C.MILITIA_RATE * r);
    if (defender === PLAYER) state.stats.battlesWon++;
  }

  emit({ type: 'battle', attacker: cid, defender, from, to, won });
  refreshIncome(state, state.countries[cid]);
  if (state.countries[defender].alive) refreshIncome(state, state.countries[defender]);
  return true;
}

function loseCapital(state, cid) {
  const c = state.countries[cid];
  const owned = ownedTiles(state, cid);
  if (!owned.length) return;
  let best = owned[0];
  for (const i of owned) if (state.tiles[i].pop > state.tiles[best].pop) best = i;
  state.tiles[best].capital = true;
  c.capital = best;
  c.penalty = C.CAPITAL_PENALTY_DAYS;
  emit({ type: 'capitalLost', cid });
}

function checkEliminated(state, cid) {
  const c = state.countries[cid];
  if (!c.alive || ownedTiles(state, cid).length) return;
  c.alive = false;
  emit({ type: 'eliminated', cid });
}

function refreshIncome(state, c) {
  c.income = countryIncome(state, c);
}

// ---------- daily simulation ----------

export function tickDay(state) {
  state.day++;
  for (const c of state.countries) {
    if (!c.alive) continue;
    const inc = countryIncome(state, c);
    for (const r in inc) c.res[r] += inc[r];

    const owned = ownedTiles(state, c.id).map(i => state.tiles[i]);

    if (c.res.food < 0) {
      c.res.food = 0;
      for (const t of owned) t.pop = Math.max(1, t.pop * (1 - C.STARVE_RATE));
      emit({ type: 'starving', cid: c.id });
    } else {
      for (const t of owned) {
        const cap = popCap(t);
        if (t.pop < cap) t.pop = Math.min(cap, t.pop + (cap - t.pop) * C.POP_GROWTH + 0.2);
      }
    }

    if (c.res.gold < 0) {
      c.res.gold = 0;
      for (const t of owned) t.soldiers -= Math.ceil(t.soldiers * C.DESERT_RATE);
      emit({ type: 'desert', cid: c.id });
    }

    if (c.penalty > 0) c.penalty--;
    c.income = countryIncome(state, c);
  }
  checkEnd(state);
}

export function checkEnd(state) {
  if (state.over) return state.over;
  const me = state.countries[PLAYER];
  if (!me.alive) return (state.over = 'defeat');

  const rivals = state.countries.filter(c => !c.isPlayer);
  if (rivals.every(c => !c.alive)) return (state.over = 'victory');
  if (rivals.every(c => !c.alive || state.tiles[c.origCapital].owner === PLAYER)) return (state.over = 'victory');
  if (state.opts.conquest && ownedTiles(state, PLAYER).length >= landCount(state) * C.CONQUEST_WIN_SHARE) {
    return (state.over = 'victory');
  }
  return null;
}

export function countryName(c, t) {
  return c.isPlayer ? t('you') : c.name;
}
