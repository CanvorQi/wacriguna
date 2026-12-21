// All balance numbers live here so the game can be tuned in one place.

export const DAY_SECONDS = 5;
export const MAX_LEVEL = 10;

export const MAP_SIZES = [12, 20, 30];
export const DETAIL_SCALES = [9, 6, 3.5];

export const COUNTRY_COLORS = ['#e74c3c', '#3b82f6', '#f1c40f', '#a855f7', '#f97316', '#2dd4bf', '#f472b6'];
export const AI_NAMES = ['Valdren', 'Korsh', 'Elmora', 'Tarvos', 'Brennic', 'Ostia'];

export const RESOURCES = ['wood', 'stone', 'iron', 'food', 'gold', 'research'];

export const TERRAIN = {
  plain:    { wood: [1, 3], stone: [1, 2], iron: [0, 1], food: [3, 5], gold: [1, 2], pop: [8, 14], defense: 0 },
  forest:   { wood: [3, 6], stone: [1, 2], iron: [0, 1], food: [1, 3], gold: [0, 1], pop: [6, 10], defense: 0.10 },
  mountain: { wood: [0, 1], stone: [3, 6], iron: [2, 4], food: [0, 1], gold: [1, 3], pop: [3, 6],  defense: 0.25 },
  sea:      null,
};

// Daily production added per inhabitant, on top of the tile's base yield.
export const POP_YIELD = { wood: 0.25, stone: 0.25, iron: 0.1, food: 0.25, gold: 0.1 };

export const FOOD_PER_POP = 0.15;
export const FOOD_PER_SOLDIER = 0.2;
export const GOLD_PER_SOLDIER = 0.2;
export const RESEARCH_PER_LEVEL = 1.5;
export const CAPITAL_RESEARCH = 1;

export const POP_PER_HOME = 5;
export const POP_GROWTH = 0.08;
export const STARVE_RATE = 0.05;
export const DESERT_RATE = 0.10;
export const MILITIA_RATE = 0.10;

export const START_RES = { wood: 100, stone: 100, iron: 30, food: 100, gold: 30, research: 0 };
export const START_CAPITAL = { pop: 15, soldiers: 5, barracks: 1, home: 1 };

export const CONQUER_COST = { wood: 40, stone: 30, food: 20 };
export const CONQUER_SCALE = 0.08;

export const BUILDINGS = ['home', 'research', 'castle', 'barracks'];
export const BUILD_COST = {
  home:     { wood: 30, stone: 20 },
  research: { wood: 40, stone: 40, iron: 10 },
  castle:   { wood: 20, stone: 60, iron: 30 },
  barracks: { wood: 40, stone: 30, iron: 20 },
};
export const LEVEL_COST_SCALE = 0.5;

export const SOLDIER_COST = { food: 4, iron: 2, gold: 1 };
export const SOLDIERS_PER_BARRACKS = 10;

export const TECHS = ['axe', 'pickaxe', 'hoe', 'sword', 'shield'];
export const TECH_COST = { axe: 20, pickaxe: 20, hoe: 20, sword: 35, shield: 35 };
export const TECH_BONUS = 0.10;
export const CASTLE_BONUS = 0.15;

export const CAPITAL_PENALTY_DAYS = 10;
export const CAPITAL_PENALTY = 0.30;
export const WAR_POP_LOSS = 0.20;

export const CONQUEST_WIN_SHARE = 0.6;

export const DIFFICULTY = [
  { prod: 0.80, interval: 3, actions: 2, threshold: 1.5,  grace: 30 },
  { prod: 1.00, interval: 2, actions: 3, threshold: 1.25, grace: 18 },
  { prod: 1.25, interval: 1, actions: 4, threshold: 1.1,  grace: 12 },
];

export const PERSONALITIES = ['aggressive', 'builder', 'expander'];

export const SPEEDS = [0, 1, 2, 4];

export function costOf(base, mult = 1) {
  const out = {};
  for (const k in base) out[k] = Math.ceil(base[k] * mult);
  return out;
}

export function buildCost(kind, level) {
  return costOf(BUILD_COST[kind], 1 + LEVEL_COST_SCALE * level);
}

export function techCost(kind, level) {
  return { research: Math.ceil(TECH_COST[kind] * (1 + LEVEL_COST_SCALE * level)) };
}

export function conquerCost(ownedCount) {
  return costOf(CONQUER_COST, 1 + CONQUER_SCALE * Math.max(0, ownedCount - 1));
}
