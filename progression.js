import {
  progression as config,
  axes,
  premiumAxes,
  balance,
  level,
  species,
  shedUpgrades,
  achievementSeries,
  oneTimeAchievements,
  retiredAchievements,
  rules,
} from "./balance.js";
export const attributes = ["stamina", "luck", "fortune"];
export const emptySkills = () => ({ stamina: 0, luck: 0, fortune: 0 });
export function initializeProgress(p) {
  p.shed ??= { stack: 0, ground: 0, efficiency: 0 };
  p.shed.speed ??= 0;
  if (p.skills) {
    if ("luck" in p.skills) return;
    p.skills = { ...emptySkills(), stamina: p.skills.stamina };
    // Each legacy speed rank added four percentage points to the swing rate.
    p.legacySpeed =
      p.upgrades.speed * (config.legacySpeedStep - config.legacyAxeStep);
    return;
  }
  p.skills = emptySkills();
  p.upgrades = { power: 0, speed: 0 };
  p.pointAdjustment = 0;
  p.supply = species.flatMap((s, i) =>
    s.level <= level(p.xp) || p.wood === i ? [i] : [],
  );
  const previous = [...new Set(p.axes)]
    .filter((i) => axes[i])
    .sort((a, b) => b - a);
  const tools = [
    ...previous.map((i) => axes[i]),
    ...premiumAxes.filter((_, i) => p.owned?.includes(i)),
  ];
  for (const tool of tools) {
    for (const key of ["power", "speed"]) {
      const value =
        key === "power" ? tool.power : 100 * (1 / tool.speed - 1) + 1;
      const rank = Math.ceil(
        (value - config[key].base) / config.legacyAxeStep - 1e-8,
      );
      p.upgrades[key] = Math.max(p.upgrades[key], rank);
    }
  }
  // The highest regular axe converts directly. Credit other purchases once.
  p.axeCredit = previous.slice(1).reduce((n, i) => n + balance.axes[i], 0);
  p.craft = Math.max(previous.length, 1 + p.upgrades.power + p.upgrades.speed);
}
export function available(p) {
  return (
    (level(p.xp) - 1) * config.points +
    p.pointAdjustment -
    attributes.reduce((n, k) => n + p.skills[k], 0)
  );
}
const romans = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X"];

function achievementCounters(p, overrides) {
  const claimed = Object.entries(p.cabinet ?? {});
  const drops = p.drops ?? [];
  const collection = claimed.length;
  const logs = p.stats?.logs ?? [];
  return {
    ...p,
    collection,
    properties: (p.estates ?? []).length,
    logs: logs.reduce((sum, n) => sum + n, 0),
    ...Object.fromEntries(logs.map((n, k) => ["logs:" + k, n])),
    validStrikes: p.stats?.validStrikes ?? 0,
    criticalHits: p.stats?.criticalHits ?? 0,
    activeHours: (p.stats?.activeSeconds ?? 0) / config.secondsPerHour,
    discoveries: Math.max(
      p.serial ?? 0,
      claimed.reduce((sum, [, n]) => sum + n, 0) + drops.length,
    ),
    unique: new Set([
      ...claimed.map(([id]) => Number(id)),
      ...drops.map((d) => d.item),
    ]).size,
    ...overrides,
  };
}

export function migrateAchievements(p) {
  if (p.legacyAchievementIds) return;
  const counters = achievementCounters(p);
  const known = new Set(p.earnedAchievements ?? []);
  p.legacyAchievementIds = retiredAchievements
    .filter((a) => known.has(a.id) || counters[a.counter] >= a.target)
    .map((a) => a.id);
}

export function achievementGroups(p, overrides) {
  const counters = achievementCounters(p, overrides);
  const known = new Set(p.earnedAchievements ?? []);
  return [
    ...achievementSeries.filter((series) => !series.hidden),
    ...oneTimeAchievements.map((a) => ({
      ...a,
      targets: [a.target],
      oneTime: true,
    })),
  ].map((series) => {
    const count = counters[series.counter] ?? 0;
    const tiers = series.targets.map((target, i) => {
      const id = series.oneTime ? series.id : series.id + ":" + (i + 1);
      const tier = series.oneTime ? "" : romans[i];
      return {
        ...series,
        id,
        name: tier ? series.name + " " + tier : series.name,
        target,
        tier,
        count,
        earned: known.has(id) || count >= target,
      };
    });
    return { ...series, count, tiers };
  });
}
export function achievements(p) {
  return achievementGroups(p).flatMap((series) => series.tiers);
}
export function legacyAchievements(p) {
  return retiredAchievements.filter((a) =>
    p.legacyAchievementIds?.includes(a.id),
  );
}
function visitEarned(p, visit, onlyNew, overrides) {
  const counters = achievementCounters(p, overrides);
  const known = new Set(p.earnedAchievements ?? []);
  for (const series of achievementSeries) {
    if (series.hidden) continue;
    const count = counters[series.counter] ?? 0;
    for (const [i, target] of series.targets.entries()) {
      const id = series.id + ":" + (i + 1);
      if (
        onlyNew
          ? count >= target && !known.has(id)
          : count >= target || known.has(id)
      )
        visit(series, id, romans[i]);
    }
  }
  for (const a of oneTimeAchievements) {
    const attained = counters[a.counter] >= a.target;
    if (onlyNew ? attained && !known.has(a.id) : attained || known.has(a.id))
      visit(a, a.id, "");
  }
}

export function effective(p, overrides) {
  const bonus = {
    power: 0,
    powerPercent: 0,
    speed: 0,
    criticalDamage: 0,
    stackingSpeed: 0,
    mastery: species.map(() => 0),
    speciesLuck: species.map(() => 0),
    ...emptySkills(),
  };
  const grant = (a) => {
    if (!a.attr) return;
    if (a.attr === "mastery") {
      bonus.mastery[a.kind] += a.bonus;
      bonus.speciesLuck[a.kind] += 5;
    } else bonus[a.attr] += a.bonus;
  };
  visitEarned(p, grant, false, overrides);
  legacyAchievements(p).forEach(grant);
  const axe = {
    power: axeValue("power", p.upgrades.power),
    speed: axeValue("speed", p.upgrades.speed) + (p.legacySpeed ?? 0),
  };
  const raw = { speed: axe.speed + bonus.speed };
  for (const key of attributes) {
    raw[key] =
      config[key].base + p.skills[key] * config[key].point + bonus[key];
  }
  return {
    bonus,
    axe,
    raw,
    power: axe.power + bonus.power + (axe.power * bonus.powerPercent) / 100,
    speed: softCap(raw.speed, config.speed),
    stamina: raw.stamina,
    luck: raw.luck,
    fortune: effectiveFortune(raw.fortune),
  };
}

function softCap(raw, { cap, half = cap }) {
  return (cap * raw) / (raw + half);
}
export function effectiveFortune(raw) {
  return softCap(raw, config.fortune);
}
export function axeValue(key, rank) {
  return key === "power"
    ? config.power.base + config.power.scale * rank ** config.power.exponent
    : config.speed.base + config.speed.step * rank;
}
export function cost(key, rank) {
  const { pivot, slope, growth, lateExponent } = config.axeCost;
  const { cost: early, lateCost } = config[key];
  return Math.round(
    rank <= pivot
      ? early * (1 + slope * rank) * growth ** rank
      : lateCost * (rank / pivot) ** lateExponent,
  );
}
export function logResetDuration(effectiveSpeed) {
  return (
    rules.reset *
    (1 - config.resetReduction * Math.min(1, effectiveSpeed / config.speed.cap))
  );
}
export function allocate(p, key) {
  if (!attributes.includes(key) || available(p) < 1) return false;
  p.skills[key]++;
  return true;
}

export function recordAchievements(p, overrides) {
  const known = new Set(p.earnedAchievements ?? []);
  const newlyEarned = [];
  visitEarned(
    p,
    (series, id, tier) =>
      newlyEarned.push({
        ...series,
        id,
        name: tier ? series.name + " " + tier : series.name,
      }),
    true,
    overrides,
  );
  p.earnedAchievements = [...known, ...newlyEarned.map((a) => a.id)];
  return newlyEarned;
}
export function shedValue(p, key, rank = p.shed?.[key] ?? 0) {
  const item = shedUpgrades[key];
  return Math.min(item.max ?? Infinity, item.base + rank * item.step);
}
export function shedPrice(p, key) {
  const item = shedUpgrades[key];
  const rank = p.shed?.[key] ?? 0;
  if (item.prices) return item.prices[rank] ?? Infinity;
  return Math.round(
    config.shedCost.base * (1 + rank) ** config.shedCost.exponent,
  );
}

export function rawStackingSpeed(p, stats = effective(p)) {
  return shedValue(p, "speed") + stats.bonus.stackingSpeed;
}
export function stackingSpeed(p, stats = effective(p)) {
  return softCap(rawStackingSpeed(p, stats), shedUpgrades.speed);
}
export function stackingDuration(p, speed = stackingSpeed(p)) {
  return rules.carry / (1 + speed / 100);
}
export function speciesPower(stats, kind) {
  return (stats.axe.power * (stats.bonus.mastery[kind] ?? 0)) / 100;
}
