import { achievementSeries, market, rules, sizes, species } from "./balance.js";

import { effectiveFortune } from "./progression.js";

// The existing ledger stores fractions in 1/800-Gold units.
const goldUnits = market.goldUnits;
const merchant = achievementSeries.find((a) => a.id === "merchant");
export const ordinary = (kind) =>
  Number.isInteger(kind) && kind >= 0 && kind < species.length;

const utcDay = (now) => Math.floor(now / market.dayMilliseconds);
const marketNow = (p, now) => now + (p.market.testClockOffset ?? 0);

export function initializeMarket(p, now = Date.now()) {
  if (p.market) {
    // Older saves have a session-based day number with no calendar date.
    // Carry their remaining demand forward until the next UTC midnight.
    if (!Number.isInteger(p.market.utcDay)) {
      p.market.utcDay = utcDay(now);
      delete p.market.day;
      delete p.market.elapsed;
      return true;
    }
    return refreshMarket(p, now);
  }
  p.raw = Array(species.length + 1).fill(0);
  p.raw[0] = market.starterLogs;
  p.market = { utcDay: utcDay(now), sold: species.map(() => 0), remainder: 0 };
  return true;
}

export function refreshMarket(p, now = Date.now()) {
  const day = utcDay(marketNow(p, now));
  if (day <= p.market.utcDay) return false;
  p.market.utcDay = day;
  p.market.sold = species.map(() => 0);
  return true;
}

export function marketTimeRemaining(p, now = Date.now()) {
  const start = p.market.utcDay * market.dayMilliseconds;
  return start + market.dayMilliseconds - Math.max(start, marketNow(p, now));
}

export const logPrice = (p, kind) =>
  p.market.testPrices?.[kind] ?? market.logPrices[kind];
export const dailyDemand = (p, kind) =>
  p.market.testDemand?.[kind] ?? market.dailyDemand[kind];

export function yieldBounds(category) {
  const size = sizes[category];
  // The round uses a 56-vertex polygon with radial variation within ±2%.
  // Each finished piece either meets the area cap or fits in a minWidth
  // strip whose length is at most the original diameter.
  const polygonFactor = 28 * Math.sin(Math.PI / 28);
  const low = polygonFactor * (0.98 * size.min) ** 2;
  const maxBillet = Math.max(rules.maxArea, rules.minWidth * 2.04 * size.min);
  const high = polygonFactor * (1.02 * size.max) ** 2;
  return {
    min: Math.ceil(low / maxBillet),
    max: Math.floor(high / rules.minPiece),
  };
}

export const maxProfitableLogPrice = (kind) =>
  market.saleTiers[kind].at(-1) * market.pricedYield - 1;

function priceUnits(p, kind, sold, rawFortune) {
  const demand = dailyDemand(p, kind);
  const boundary = market.demandLimits.findIndex(
    (limit) => sold < demand * limit,
  );
  const tiers = market.saleTiers[kind];
  const price = boundary < 0 ? tiers.at(-1) : tiers[boundary];
  return Math.round(
    price * (1 + effectiveFortune(rawFortune) / 100) * goldUnits,
  );
}
export function effectivePrice(
  p,
  kind,
  rawFortune = 0,
  sold = p.market.sold[kind],
) {
  return priceUnits(p, kind, sold, rawFortune) / goldUnits;
}
export function demandStatus(p, kind) {
  const demand = dailyDemand(p, kind);
  const sold = p.market.sold[kind];
  return {
    demand,
    sold,
    remaining: Math.max(0, demand - sold),
    saturation: sold / demand,
  };
}

export function quoteSale(p, rows, rawFortune = 0) {
  const sold = [...p.market.sold];
  const known = new Set(p.earnedAchievements ?? []);
  const tiers = (earned) =>
    merchant.targets.filter(
      (target, i) => earned >= target || known.has(merchant.id + ":" + (i + 1)),
    ).length;
  const baseFortune = rawFortune - tiers(p.earned) * merchant.bonus;
  let remainder = p.market.remainder,
    gold = 0;
  for (const { kind = 0 } of rows) {
    if (!ordinary(kind)) continue;
    // A Merchant tier applies at its exact earning boundary, even inside a
    // bulk sale. Chunking the same ordered transaction cannot change revenue.
    const appliedFortune =
      baseFortune + tiers(p.earned + gold) * merchant.bonus;
    remainder += priceUnits(p, kind, sold[kind]++, appliedFortune);
    const whole = Math.floor(remainder / goldUnits);
    gold += whole;
    remainder -= whole * goldUnits;
  }
  return { gold, sold, remainder };
}
