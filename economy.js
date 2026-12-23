import { logPrice, maxProfitableLogPrice, ordinary } from "./market.js";
import { round } from "./wood.js";
import { cost, initializeProgress, shedPrice } from "./progression.js";
import {
  goods,
  balance as B,
  volume,
  saleTotal,
  species,
  estates,
  shedUpgrades,
  market,
  chances,
  discoveryChance,
  radiusFor,
  rollThickness,
  rules,
} from "./balance.js";
import { isASMR } from "./profile.js";
import { asmrConfiguration } from "./asmr-config.js";
export function migrate(records) {
  const placed = records.filter((p) => p.order).length;
  const ids = new Set(records.map((p) => p.archive).filter(Boolean));
  return {
    id: -1,
    rev: 0,
    xp: placed * B.xp[1] + ids.size * B.xp[2],
    earned: 0,
    spent: 0,
    axe: 0,
    wood: 0,
    home: 0,
    axes: [0],
    estates: [0],
    splits: 0,
    pieces: records.length,
    placed,
    walls: ids.size,
    sold: 0,
    volume: records.reduce((a, p) => a + volume(p), 0),
    last: records.at(-1)?.id || 0,
    lastWall: Math.max(0, ...ids),
  };
}
export const coins = (p) =>
  Math.floor(p.earned + 1e-8) - p.spent + (p.axeCredit ?? 0);
export function price(rows, subtotals, fortune = 0) {
  let base = 0;
  for (const row of rows) {
    const gold = B.prices[row.kind ?? 0];
    base += gold;
    subtotals?.push(saleTotal(base, fortune));
  }
  return saleTotal(base, fortune);
}
export function choose(p, type, i) {
  if (type !== "estates" || !Number.isInteger(i) || !estates[i]) return false;
  initializeProgress(p);
  if (!p.estates.includes(i)) {
    const gold = B.estates[i];
    if (coins(p) < gold) return false;
    p.estates.push(i);
    p.spent += gold;
  }
  p.home = i;
  return true;
}
export function upgrade(p, key, rank) {
  if (!["power", "speed"].includes(key) || p.upgrades[key] !== rank)
    return false;
  const price = cost(key, rank);
  if (!Number.isSafeInteger(price) || coins(p) < price) return false;
  p.spent += price;
  p.upgrades[key]++;
  p.craft = Math.max(p.craft, 1 + p.upgrades.power + p.upgrades.speed);
  return true;
}
export function upgradeShed(p, key, rank) {
  if (!Object.hasOwn(shedUpgrades, key) || p.shed[key] !== rank) return false;
  const price = shedPrice(p, key);
  if (!Number.isSafeInteger(price) || coins(p) < price) return false;
  p.spent += price;
  p.shed[key]++;
  return true;
}
export function split(p, rows, reward) {
  p.splits++;
  if (reward) p.xp += B.xp[0];
  for (const row of rows) {
    p.volume += volume(row);
    p.pieces++;
    p.last = row.id;
  }
}
export function stack(p, row, full) {
  p.placed++;
  if (row.credit !== false) p.xp += B.xp[1];
  if (full) {
    p.xp += B.xp[2];
    p.walls++;
  }
}

export function premium(p, i) {
  const item = goods[i];
  if (!item) return false;
  const [, cost, key] = item;
  if (!p.owned.includes(i)) {
    if (p.oak < cost) return false;
    p.oak -= cost;
    p.owned.push(i);
  }
  p.equipped[key] = i;
  return true;
}
export function claim(p, id) {
  const i = p.drops.findIndex((d) => d.id === id);
  if (i < 0) return false;
  const [drop] = p.drops.splice(i, 1);
  p.cabinet[drop.item] = (p.cabinet[drop.item] || 0) + 1;
  return true;
}

export function buyLogs(p, kind, count) {
  if (!ordinary(kind) || !market.purchases.includes(count)) return false;
  const price = logPrice(p, kind);
  if (
    !Number.isSafeInteger(price) ||
    price < 1 ||
    price > maxProfitableLogPrice(kind) ||
    coins(p) < price * count ||
    !Number.isSafeInteger(p.raw[kind] + count)
  )
    return false;
  p.raw[kind] += count;
  p.spent += price * count;
  return true;
}
export function canRecover(p, records) {
  return (
    !p.work &&
    !p.raw.some((n) => n > 0) &&
    coins(p) < Math.min(...species.map((_, kind) => logPrice(p, kind))) &&
    !records.some(({ kind = 0 }) => ordinary(kind))
  );
}
export function recoverLog(p, records) {
  if (!canRecover(p, records)) return false;
  p.raw[0] = 1;
  p.wood = 0;
  return true;
}
export function loadLog(p, luck, random = Math.random) {
  const kind = p.wood;
  if (p.work || (!isASMR && !(p.raw[kind] > 0))) return null;
  const category = rollThickness(random);
  const h = rules.height + random() * rules.variation;
  const shift = random();
  const poly = round(radiusFor(category, random), 56, random, kind);
  if (isASMR) {
    const rare = random() < asmrConfiguration.rareGoldenOakChance;
    const speciesKind = rare ? species.length : kind;
    p.originalLogSerial = (p.originalLogSerial ?? 0) + 1;
    p.work = {
      poly,
      kind: speciesKind,
      h,
      shift,
      category,
      sourceLogId: p.originalLogSerial,
      lootRoll: null,
    };
    return { work: p.work, rare };
  }
  p.raw[kind]--;
  const rare = ordinary(kind) && random() < discoveryChance(chances.rare, luck);
  if (rare) p.raw[species.length]++;
  p.originalLogSerial = (p.originalLogSerial ?? 0) + 1;
  p.work = {
    poly,
    kind,
    h,
    shift,
    category,
    sourceLogId: p.originalLogSerial,
    lootRoll: null,
  };
  return { work: p.work, rare };
}
