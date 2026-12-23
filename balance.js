import { area } from "./wood.js";
export const ranks = [
  "Apprentice",
  "Woodcutter",
  "Forest Worker",
  "Skilled Woodcutter",
  "Timber Expert",
  "Forest Veteran",
  "Master Woodcutter",
  "Timber Baron",
  "Forest Guardian",
  "Living Legend",
];
export const axes = [
  "Old Axe",
  "Forest Axe",
  "Heavy Splitter",
  "Iron Maul",
  "Master's Axe",
].map((name, i) => ({
  name,
  level: [1, 2, 4, 6, 9][i],
  power: [1, 1.24, 1.55, 1.92, 2.25][i],
  kg: [1.4, 1.15, 1.85, 2.45, 1.7][i],
  speed: [1, 0.89, 1.04, 1.15, 0.92][i],
  tone: [1, 1.32, 0.81, 0.62, 1.11][i],
}));
export const species = [
  "Spruce",
  "Pine",
  "Birch",
  "Beech",
  "Oak",
  "Knotty Oak",
].map((name, i) => ({
  name,
  level: [1, 2, 3, 4, 6, 8][i],
  tone: [1, 0.86, 1.21, 1.08, 0.72, 0.55][i],
  knots: [1, 2, 1, 1, 2, 5][i],
}));
export const woods = [...species, { name: "Golden Oak", knots: 3, tone: 0.66 }];
// Grain drift, surface irregularity, and the influence of nearby knots.
export const woodFracture = [
  { grain: 0.36, irregularity: 0.3, knots: 0.45 },
  { grain: 0.52, irregularity: 0.43, knots: 0.78 },
  { grain: 0.78, irregularity: 0.82, knots: 0.74 },
  { grain: 1.05, irregularity: 1.1, knots: 0.9 },
  { grain: 1.28, irregularity: 1.22, knots: 1.16 },
  { grain: 1.48, irregularity: 1.45, knots: 1.6 },
  { grain: 0.72, irregularity: 0.65, knots: 0.8 },
];
// Audio decay scales the modal decay rates. Fragment motion scales the existing
// separation impulse and adds a small amount of species-specific damping.
export const woodResponse = [
  {
    // Spruce
    audio: { decay: 1.24, resonance: 0.9, crackle: 1.12, tearing: 0, creak: 0 },
    blade: { depth: 0.247, rebound: 0.018, withdrawal: 2.5 },
    check: {
      count: 2,
      threshold: 0.35,
      origin: 0.46,
      inward: 0.19,
      outward: 0.42,
      width: 0.011,
      waviness: 0.005,
      knotBend: 0.018,
    },
    motion: {
      speed: 1.07,
      spin: 1.04,
      lift: 1,
      damping: 0.045,
      density: 0.88,
      sway: 0.06,
    },
  },
  {
    // Pine
    audio: {
      decay: 1.05,
      resonance: 0.88,
      crackle: 0.88,
      tearing: 0.12,
      creak: 0,
    },
    blade: { depth: 0.228, rebound: 0.024, withdrawal: 2.6 },
    check: {
      count: 2,
      threshold: 0.3,
      origin: 0.47,
      inward: 0.23,
      outward: 0.43,
      width: 0.013,
      waviness: 0.008,
      knotBend: 0.05,
    },
    motion: {
      speed: 0.97,
      spin: 0.94,
      lift: 0.95,
      damping: 0.08,
      density: 0.94,
      sway: 0.07,
    },
  },
  {
    // Birch
    audio: {
      decay: 1.29,
      resonance: 0.89,
      crackle: 1.2,
      tearing: 0.64,
      creak: 0,
    },
    blade: { depth: 0.19, rebound: 0.043, withdrawal: 2.9 },
    check: {
      count: 2,
      threshold: 0.38,
      origin: 0.24,
      inward: 0.16,
      outward: 0.26,
      width: 0.012,
      waviness: 0.013,
      knotBend: 0.043,
    },
    motion: {
      speed: 0.91,
      spin: 0.85,
      lift: 0.89,
      damping: 0.13,
      density: 1.03,
      sway: 0.09,
    },
  },
  {
    // Beech
    audio: {
      decay: 1.18,
      resonance: 1.07,
      crackle: 0.93,
      tearing: 0.11,
      creak: 0,
    },
    blade: { depth: 0.147, rebound: 0.066, withdrawal: 3.2 },
    check: {
      count: 3,
      threshold: 0.23,
      origin: 0.54,
      inward: 0.3,
      outward: 0.56,
      width: 0.017,
      waviness: 0.016,
      knotBend: 0.05,
    },
    motion: {
      speed: 0.95,
      spin: 0.84,
      lift: 0.87,
      damping: 0.16,
      density: 1.12,
      sway: 0.07,
    },
  },
  {
    // Oak
    audio: {
      decay: 0.77,
      resonance: 1.18,
      crackle: 0.88,
      tearing: 0.27,
      creak: 0.15,
    },
    blade: { depth: 0.123, rebound: 0.085, withdrawal: 3.25 },
    check: {
      count: 3,
      threshold: 0.22,
      origin: 0.61,
      inward: 0.35,
      outward: 0.67,
      width: 0.022,
      waviness: 0.02,
      knotBend: 0.076,
      barkDepth: 0.24,
    },
    motion: {
      speed: 1.01,
      spin: 0.92,
      lift: 0.86,
      damping: 0.14,
      density: 1.18,
      sway: 0.09,
    },
  },
  {
    // Knotty Oak
    audio: {
      decay: 0.86,
      resonance: 1.17,
      crackle: 0.69,
      tearing: 0.7,
      creak: 0.63,
    },
    blade: { depth: 0.089, rebound: 0.123, withdrawal: 3.35 },
    check: {
      count: 3,
      threshold: 0.17,
      origin: 0.51,
      inward: 0.29,
      outward: 0.58,
      width: 0.021,
      waviness: 0.029,
      knotBend: 0.16,
      barkDepth: 0.18,
    },
    motion: {
      speed: 0.88,
      spin: 0.91,
      lift: 0.83,
      damping: 0.16,
      density: 1.16,
      sway: 0.19,
    },
  },
  {
    // Golden Oak retains its gold crack layer and base impact character.
    audio: { decay: 1, resonance: 1, crackle: 1, tearing: 0, creak: 0 },
    blade: { depth: 0.18, rebound: 0.034, withdrawal: 3 },
    check: {
      count: 2,
      threshold: 0.28,
      origin: 0.5,
      inward: 0.29,
      outward: 0.39,
      width: 0.014,
      waviness: 0.008,
      knotBend: 0.035,
    },
    motion: {
      speed: 1,
      spin: 1,
      lift: 1,
      damping: 0.05,
      density: 1,
      sway: 0.06,
    },
  },
];
export const bladeImpact = {
  splitDepth: 0.69,
  criticalDepth: 1.48,
  criticalRebound: 0.52,
  knotDepth: 0.042,
  knotRebound: 0.16,
};

export const chances = {
  locked: 0.02,
  rare: 0.001,
  loot: [0.03, 0.015, 0.004, 0.0009, 0.0001],
};
export const goods = [
  ["Sunsteel Axe", 55, "tool", "Sunsteel axe finish"],
  ["Aurora Maul", 245, "tool", "Blue iron axe finish"],
  ["Brass garland", 12, "trim", "Hammered oak leaves under the eaves"],
  ["Firefly lights", 30, "trim", "A strand of warm woodland lights"],
  ["Amber lantern", 25, "lamp", "Honey glass and an amber glow"],
  ["Moon lantern", 65, "lamp", "Pale blue glass and silver metal"],
  ["Autumn refuge", 110, "view", "Warm autumn woods and a timber lodge"],
  ["Silver dusk", 190, "view", "Cool silver woodland retreat"],
];
export const premiumAxes = [
  { power: 1.65, speed: 0.88, tone: 1.24, style: 4 },
  { power: 2.45, speed: 1.09, tone: 0.51, style: 3 },
];

export function rarity(r) {
  for (let i = 0; i < chances.loot.length; i++) {
    r -= chances.loot[i];
    if (r < 0) return i;
  }
  return -1;
}
export function discoveryChance(base, luck) {
  return Math.min(1, Math.max(0, base * (1 + luck / 100)));
}
export function discover(preferred, highest, random = Math.random, luck = 0) {
  const next = Array.isArray(highest)
    ? species.findIndex((_, i) => !highest.includes(i))
    : highest + 1;
  const locked = next >= 0 && next < species.length ? chances.locked : 0;
  // At extreme Luck, the selected share reaches zero before the locked share.
  const rare = Math.min(1 - locked, discoveryChance(chances.rare, luck));
  const roll = random();
  if (roll >= 1 - rare) return species.length;
  if (locked && roll >= 1 - rare - locked) return next;
  return preferred;
}
export const estates = [
  "Old Woodshed",
  "Forest Workshop",
  "Mountain Cabin",
  "Woodland Estate",
].map((name, i) => ({ name, span: [14, 16, 18, 20][i] }));
export const rules = {
  minPiece: 0.36,
  maxArea: 1.39,
  minWidth: 0.7,
  unitMeters: 0.135,
  splitCap: 4,
  pieceCap: 5,
  minRadius: 1.04,
  maxRadius: 1.32,
  height: 2.28,
  variation: 0.31,
  cycle: [0.355, 0.055, 0.245, 0.12, 0.32],
  reset: 0.65,
  placement: 0.23,
  wallHeight: 8.55,
  headroom: 0.62,
  wallGap: 0.017,
  carry: 0.89,
};
export const initial = {
  levels: [0, 100, 300, 750, 1500, 3000, 6000, 12000, 25000, 50000],
  xp: [2, 1, 25],
  axes: [0, 150, 500, 1500, 5000],
  estates: [0, 750, 2500, 10000],
};
export const tuning = {
  firstMinutes: 7.5,
  maxHours: 55,
  levelHours: [0, 0.074, 0.32, 1, 2.7, 6, 12, 22, 36, 55],
  axeHours: [0, 0.125, 1.4, 7, 43],
  homeHours: [0, 2.5, 13, 48],

  profiles: [
    ["Relaxed", 1.25, 1.65, 0.55],
    ["Average", 0.58, 1.04, 0.78],
    ["Fast", 0.16, 0.52, 0.94],
  ],
};
export const market = {
  dayMilliseconds: 86_400_000,
  starterLogs: 10,
  purchases: [1, 10, 100],
  logPrices: [4, 8, 16, 32, 64, 128],
  saleTiers: [
    [9, 7, 5, 3],
    [18, 14, 10, 6],
    [36, 28, 20, 12],
    [64, 50, 36, 22],
    [120, 94, 68, 42],
    [224, 176, 128, 80],
  ],
  dailyDemand: [220, 180, 140, 110, 80, 60],
  demandLimits: [1, 1.5, 2],
  goldUnits: 800,
  pricedYield: 2,
};

export const balance = {
  levels: [0, 200, 900, 2595, 6440, 13810, 26715, 48010, 78690, 120985],
  xp: [2, 1, 25],
  wood: [0, 50, 250, 1200, 6000, 30000],
  prices: [...market.saleTiers.map(([normal]) => normal), 0],
  axes: [0, 63, 3610, 3815, 13295],
  estates: [0, 6610, 76245, 530695],
};
export function xpThreshold(playerLevel) {
  const { scale, exponent } = progression.xp;
  return Math.round(scale * (playerLevel - 1) ** exponent);
}
export function level(xp, historicalBalance) {
  if (historicalBalance)
    return historicalBalance.levels.filter((x) => x <= xp).length;
  const { scale, exponent } = progression.xp;
  const experience = Math.max(0, Math.floor(xp));
  let n = 1 + Math.floor(((experience + 0.5) / scale) ** (1 / exponent));
  // Check rounding boundaries against the same cumulative threshold as the UI.
  if (xpThreshold(n) > experience) n--;
  if (xpThreshold(n + 1) <= experience) n++;
  return n;
}
export function volume(p) {
  return area(p.poly) * p.h;
}
// Round once per sale, after Fortune.
export function saleTotal(base, fortune = 0) {
  return Math.round(base * (1 + fortune / 100));
}
export const strikes = {
  alignmentDegrees: 35,
  edgeHalfLength: 0.26,
  edgeHalfWidth: 0.012,
  knotRadius: 0.114,
  knotAspect: 0.74,
  multiplier: { normal: 1, critical: 2, knot: 0.5 },
};
export function strikeMultiplier(outcome, criticalBonus = 0) {
  return (
    strikes.multiplier[outcome] *
    (outcome === "critical" ? 1 + criticalBonus / 100 : 1)
  );
}
export function strikeDamage(power, outcome, _hp, criticalBonus = 0) {
  return power * strikeMultiplier(outcome, criticalBonus);
}
export function swingDuration(base, speed) {
  return base / (1 + speed / 100);
}

export const sizes = [
  { name: "Thin Log", chance: 30, min: 0.76, max: 0.84 },
  { name: "Medium Log", chance: 45, min: 1.04, max: 1.18 },
  { name: "Thick Log", chance: 24, min: 1.27, max: 1.38 },
  { name: "Extra Fat Log", chance: 1, min: 1.54, max: 1.66 },
];
export function rollThickness(random = Math.random) {
  let r = random() * 100;
  for (const [i, s] of sizes.entries()) if ((r -= s.chance) < 0) return i;
  return sizes.length - 1;
}
export function radiusFor(category, random = Math.random) {
  const { min, max } = sizes[category];
  return min + random() * (max - min);
}
export const thinHP = [2, 4, 9, 20, 44, 96, 2];
export const sizeHPMultipliers = [1, 1.5, 2, 3];
export const woodHP = thinHP.map((hp) =>
  sizeHPMultipliers.map((size) => hp * size),
);
// All fragments retain the source end-grain UV coordinates.
export function logCategory(poly) {
  const radius = Math.sqrt(
    area(poly) / area(poly.map(({ u, v }) => ({ x: u, z: v }))),
  );
  return sizes.findIndex(
    (s, i) => i === sizes.length - 1 || radius < (s.max + sizes[i + 1].min) / 2,
  );
}
export function fragmentFraction(poly) {
  return (
    area(poly.map(({ u, v }) => ({ x: u, z: v }))) /
    (28 * Math.sin(Math.PI / 28))
  );
}
export function pieceHP(kind, category, fraction = 1) {
  return Math.max(1, Math.ceil(woodHP[kind][category] * fraction));
}

export const progression = {
  points: 3,
  xp: { scale: 120, exponent: 2.05 },
  axeCost: { pivot: 15, slope: 0.38, growth: 1.14, lateExponent: 2.55 },
  shedCost: { base: 320, exponent: 2.25 },
  resetReduction: 0.3,
  legacyAxeStep: 0.5,
  legacySpeedStep: 4,
  achievementNoticeMs: 4000,
  secondsPerHour: 3600,
  rotationActivityWindow: 0.35,
  power: { base: 1, scale: 0.55, exponent: 0.75, cost: 80, lateCost: 3829.2 },
  speed: { base: 1, step: 4.5, cost: 95, lateCost: 4547.2, cap: 110 },
  stamina: { base: 50, point: 1 },
  luck: { base: 0, point: 1 },
  fortune: { base: 0, point: 1, cap: 50, half: 80 },
};

const hundred = [
  100, 500, 1000, 2500, 5000, 10000, 25000, 50000, 100000, 250000,
];
const ten = [10, 50, 100, 250, 500, 1000, 2500, 5000, 10000, 25000];
const loot = [1, 5, 10, 25, 50, 100, 250, 500, 1000, 2500];
export const achievementSeries = [
  {
    id: "woodcutter",
    name: "Woodcutter",
    counter: "logs",
    requirement: "Original logs completed",
    targets: ten,
    attr: "powerPercent",
    bonus: 1,
  },
  {
    id: "swift",
    name: "Swift Strikes",
    counter: "validStrikes",
    requirement: "Valid axe strikes",
    targets: hundred,
    attr: "speed",
    bonus: 1,
  },
  {
    id: "steady",
    name: "Steady Hands",
    counter: "placed",
    requirement: "Pieces stacked",
    targets: hundred,
    attr: "stackingSpeed",
    bonus: 1,
  },
  {
    id: "merchant",
    name: "Merchant",
    counter: "earned",
    requirement: "Gold earned from firewood",
    targets: [
      100, 500, 2500, 10000, 25000, 100000, 250000, 1000000, 5000000, 25000000,
    ],
    attr: "fortune",
    bonus: 1,
  },
  {
    id: "endurance",
    name: "Endurance",
    counter: "activeHours",
    requirement: "Active gameplay hours",
    targets: [1, 2, 5, 10, 25, 50, 100, 150, 200, 300],
    attr: "stamina",
    bonus: 5,
  },
  {
    id: "precision",
    name: "Precision",
    counter: "criticalHits",
    requirement: "Critical hits",
    targets: ten,
    attr: "criticalDamage",
    bonus: 1,
  },
  {
    id: "treasure",
    name: "Treasure Hunter",
    counter: "discoveries",
    requirement: "Treasures discovered",
    targets: loot,
    attr: "luck",
    bonus: 2,
  },
  {
    id: "collector",
    name: "Collector",
    counter: "unique",
    requirement: "Unique treasures discovered",
    targets: [1, 5, 10, 20, 30, 50, 75, 100, 150, 200],
    attr: "luck",
    bonus: 2,
  },
  {
    id: "craftsman",
    name: "Craftsman",
    counter: "crafted",
    requirement: "Items crafted",
    targets: loot,
    attr: "fortune",
    bonus: 1,
    hidden: true,
  },
  ...species.map((wood, kind) => ({
    id: "mastery-" + kind,
    name: wood.name + " Master",
    counter: "logs:" + kind,
    requirement: wood.name + " logs completed",
    targets: ten,
    attr: "mastery",
    bonus: 2,
    kind,
  })),
];
// Existing flat bonuses keep their original units.
export const oneTimeAchievements = [
  {
    id: "splits:1",
    name: "First Cut",
    counter: "splits",
    target: 1,
    requirement: "Successful splits",
  },
  {
    id: "sold:1",
    name: "First Trade",
    counter: "sold",
    target: 1,
    requirement: "Firewood sales",
    attr: "power",
    bonus: 0.025,
  },
  {
    id: "properties:4",
    name: "Lord of the Woods",
    counter: "properties",
    target: 4,
    requirement: "Properties owned",
    attr: "power",
    bonus: 0.05,
  },
];
export const retiredAchievements = [
  {
    id: "walls:1",
    name: "A Full Wall",
    counter: "walls",
    target: 1,
    attr: "speed",
    bonus: 1.2,
  },
  {
    id: "placed:500",
    name: "Steady Hands",
    counter: "placed",
    target: 500,
    attr: "speed",
    bonus: 2.4,
  },
  {
    id: "collection:1",
    name: "Curiosity",
    counter: "collection",
    target: 1,
    attr: "stamina",
    bonus: 1,
  },
  {
    id: "collection:10",
    name: "Antiquarian",
    counter: "collection",
    target: 10,
    attr: "power",
    bonus: 0.05,
  },
  {
    id: "collection:30",
    name: "Keepers of the Grove",
    counter: "collection",
    target: 30,
    attr: "stamina",
    bonus: 3,
  },
  {
    id: "craft:5",
    name: "The Collector",
    counter: "craft",
    target: 5,
    attr: "speed",
    bonus: 1.2,
  },
];

export const shedUpgrades = {
  speed: {
    name: "Stacking Speed",
    base: 1,
    step: 9,
    cap: 180,
    unit: "%",
  },
  stack: {
    name: "Stack Capacity",
    base: 50,
    step: 10,
    unit: "pieces",
  },
  ground: {
    name: "Ground Capacity",
    base: 20,
    step: 5,
    unit: "pieces",
  },
  efficiency: {
    name: "Stacking Efficiency",
    base: 1,
    step: 1,
    max: 5,
    prices: [2500, 10000, 40000, 150000],
    unit: "per tap",
  },
};
