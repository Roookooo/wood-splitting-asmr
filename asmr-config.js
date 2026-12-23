export const asmrConfiguration = Object.freeze({
  edition: "asmr",
  saveProfile: "elempi-wood-splitting-asmr-v1",
  tipJarUrl: "https://paypal.me/elempigames",
  selectedSpecies: 0,
  rareGoldenOakChance: 0.001,
  stackingModes: ["manual", "automatic"],
  cosmetics: Object.freeze({
    choppingBlock: Object.freeze([
      {
        id: "seasoned-oak",
        name: "Seasoned Oak · Original",
        shortName: "Seasoned Oak",
        unlockAt: 0,
        swatch: "#8c6239",
        desc: "Classic weathered oak",
      },
      {
        id: "birch-stump",
        name: "Birch Stump · 120 billets",
        shortName: "Birch Stump",
        unlockAt: 120,
        swatch: "#dfd7c8",
        desc: "Pale northern birch",
      },
      {
        id: "iron-banded",
        name: "Iron-Banded Block · 400 billets",
        shortName: "Iron-Banded",
        unlockAt: 400,
        swatch: "#59483b",
        desc: "Forged iron hoops & rivets",
      },
      {
        id: "mossy-ancient",
        name: "Mossy Ancient Stump · 1,000 billets",
        shortName: "Mossy Stump",
        unlockAt: 1000,
        swatch: "#4d6b3c",
        desc: "Velvet woodland moss",
      },
      {
        id: "charred-ember",
        name: "Charred Ember Block · 2,500 billets",
        shortName: "Ember Block",
        unlockAt: 2500,
        swatch: "#c44d1a",
        desc: "Blackened wood & warm embers",
      },
      {
        id: "frostbite-stump",
        name: "Frostbite Stump · 5,000 billets",
        shortName: "Frost Stump",
        unlockAt: 5000,
        swatch: "#7cc8e8",
        desc: "Rime frost & ice crystals",
      },
      {
        id: "runed-granite",
        name: "Runed Granite Block · 10,000 billets",
        shortName: "Runed Granite",
        unlockAt: 10000,
        swatch: "#c9a85c",
        desc: "Carved stone & gold runes",
      },
    ]),
    axe: Object.freeze([
      {
        id: "camp-hatchet",
        name: "Camp Hatchet · Fast & Light (2.15 dmg)",
        shortName: "Hatchet",
        style: 1,
        cost: 80,
        speedScale: 1.5,
        cycle: [0.22, 0.03, 0.16, 0.08, 0.22],
        powerScale: 2.15,
        tone: 1.2,
        biteScale: 0.72,
        critBonus: 0,
      },
      {
        id: "heritage-splitter",
        name: "Heritage Splitter · Balanced (3 dmg)",
        shortName: "Splitter",
        style: 0,
        cost: 0,
        speedScale: 1.0,
        cycle: [0.355, 0.055, 0.245, 0.12, 0.32],
        powerScale: 3,
        tone: 1.0,
        biteScale: 1.0,
        critBonus: 0,
      },
      {
        id: "splitting-maul",
        name: "Heavy Splitting Maul · Slow & Heavy (5.8 dmg)",
        shortName: "Maul",
        style: 3,
        cost: 220,
        speedScale: 0.62,
        cycle: [0.58, 0.12, 0.26, 0.2, 0.6],
        powerScale: 5.8,
        tone: 0.76,
        biteScale: 1.45,
        critBonus: 0,
      },
      {
        id: "felling-axe",
        name: "Felling Axe · Forest Workhorse (3.6 dmg)",
        shortName: "Felling",
        style: 14,
        cost: 500,
        speedScale: 1.18,
        cycle: [0.3, 0.045, 0.2, 0.105, 0.28],
        powerScale: 3.6,
        tone: 1.04,
        biteScale: 1.02,
        critBonus: 0,
      },
      {
        id: "bearded-axe",
        name: "Bearded Axe · Nordic Carpenter (3.5 dmg · +20% crit)",
        shortName: "Bearded",
        style: 15,
        cost: 1100,
        speedScale: 1.26,
        cycle: [0.28, 0.04, 0.18, 0.095, 0.265],
        powerScale: 3.5,
        tone: 1.1,
        biteScale: 0.94,
        critBonus: 0.2,
      },
      {
        id: "double-bit-axe",
        name: "Double-Bit Axe · Twin Edge (3.5 dmg · +25% double)",
        shortName: "Double-Bit",
        style: 16,
        cost: 2200,
        speedScale: 1.2,
        cycle: [0.29, 0.04, 0.19, 0.1, 0.28],
        powerScale: 3.5,
        doubleStrikeBonus: 0.25,
        tone: 1.02,
        biteScale: 0.98,
        critBonus: 0,
      },
      {
        id: "forged-wedge-maul",
        name: "Forged Wedge Maul · Blacksmith Heavy (9.2 dmg)",
        shortName: "Wedge Maul",
        style: 17,
        cost: 4200,
        speedScale: 0.6,
        cycle: [0.59, 0.12, 0.26, 0.21, 0.6],
        powerScale: 9.2,
        tone: 0.72,
        biteScale: 1.55,
        critBonus: 0,
      },
      {
        id: "sylvan-axe",
        name: "Sylvan Amber Axe · Forest Spirit (4.6 dmg)",
        shortName: "Sylvan",
        style: 11,
        element: "sylvan",
        cost: 7500,
        speedScale: 1.28,
        cycle: [0.27, 0.04, 0.18, 0.09, 0.26],
        powerScale: 4.6,
        tone: 1.05,
        biteScale: 0.9,
        critBonus: 0.15,
      },
      {
        id: "inferno-axe",
        name: "Inferno Axe · Ember Forge (6 dmg)",
        shortName: "Inferno",
        style: 5,
        element: "fire",
        cost: 12000,
        speedScale: 1.12,
        cycle: [0.32, 0.05, 0.21, 0.11, 0.28],
        powerScale: 6,
        tone: 0.92,
        biteScale: 1.12,
        critBonus: 0,
      },
      {
        id: "frostbite-axe",
        name: "Frostbite Axe · Glacial Shatter (5.7 dmg)",
        shortName: "Frost",
        style: 8,
        element: "frost",
        cost: 18000,
        speedScale: 1.14,
        cycle: [0.31, 0.04, 0.2, 0.11, 0.27],
        powerScale: 5.7,
        tone: 1.24,
        biteScale: 1.05,
        critBonus: 0.25,
      },
      {
        id: "twinfang-axe",
        name: "Twinfang · Damascus Double-Tap (4.4 dmg · +50% double)",
        shortName: "Twinfang",
        style: 13,
        cost: 26000,
        speedScale: 1.24,
        cycle: [0.27, 0.04, 0.18, 0.09, 0.25],
        powerScale: 4.4,
        doubleStrikeBonus: 0.5,
        tone: 1.06,
        biteScale: 0.92,
        critBonus: 0.1,
      },
      {
        id: "thunder-axe",
        name: "Thunder Axe · Storm Surge (5.3 / 10.6 dmg)",
        shortName: "Thunder",
        style: 6,
        element: "thunder",
        cost: 36000,
        speedScale: 1.24,
        cycle: [0.28, 0.04, 0.19, 0.1, 0.26],
        powerScale: 5.3,
        chargeEvery: 3,
        chargePowerScale: 10.6,
        tone: 1.12,
        biteScale: 0.96,
        critBonus: 0,
      },
      {
        id: "sunforged-axe",
        name: "Sunforged Axe · Royal Gold (8 dmg)",
        shortName: "Sunforged",
        style: 9,
        element: "sun",
        cost: 50000,
        speedScale: 1.14,
        cycle: [0.32, 0.05, 0.21, 0.11, 0.27],
        powerScale: 8,
        tone: 1.08,
        biteScale: 1.05,
        critBonus: 0.1,
      },
      {
        id: "obsidian-axe",
        name: "Obsidian Cleaver · Void Edge (7.6 dmg · +40% crit)",
        shortName: "Obsidian",
        style: 10,
        element: "void",
        cost: 70000,
        speedScale: 1.22,
        cycle: [0.29, 0.04, 0.18, 0.1, 0.27],
        powerScale: 7.6,
        tone: 0.84,
        biteScale: 1.0,
        critBonus: 0.4,
      },
      {
        id: "stormcleaver",
        name: "Stormcleaver · Colossal Thunder (22 dmg)",
        shortName: "Storm",
        style: 7,
        element: "storm",
        cost: 100000,
        speedScale: 0.56,
        cycle: [0.64, 0.15, 0.25, 0.25, 0.66],
        powerScale: 22,
        tone: 0.66,
        biteScale: 1.75,
        critBonus: 0,
      },
      {
        id: "dev-axe",
        name: "Dev Axe · Turbo Split & Fast Stack (99 dmg)",
        shortName: "Dev",
        style: 12,
        element: "dev",
        cost: 200000,
        speedScale: 3.5,
        cycle: [0.09, 0.01, 0.07, 0.04, 0.08],
        powerScale: 99,
        stackDurationScale: 0.22,
        stackBatch: 4,
        tone: 1.35,
        biteScale: 0.55,
        critBonus: 0,
      },
    ]),
    woodshed: Object.freeze([
      { id: "forest-woodshed", name: "Forest woodshed · Original" },
    ]),
    lantern: Object.freeze([{ id: "oil-lantern", name: "Oil lantern · Original" }]),
  }),
});

export const defaultHotbar = Object.freeze([
  "heritage-splitter",
  "camp-hatchet",
  "splitting-maul",
]);

export function asmrAxeProfile(id) {
  return (
    asmrConfiguration.cosmetics.axe.find((item) => item.id === id) ??
    asmrConfiguration.cosmetics.axe.find((item) => item.id === "heritage-splitter") ??
    asmrConfiguration.cosmetics.axe[0]
  );
}

export function readHotbar(storage, prefix = "asmr:") {
  const valid = new Set(asmrConfiguration.cosmetics.axe.map((a) => a.id));
  try {
    const raw = storage?.getItem(prefix + "hotbar");
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length === 3) {
        return parsed.map((id, i) => (valid.has(id) ? id : defaultHotbar[i]));
      }
    }
  } catch {}
  return [...defaultHotbar];
}

export function saveHotbar(storage, slots, prefix = "asmr:") {
  const valid = new Set(asmrConfiguration.cosmetics.axe.map((a) => a.id));
  if (!Array.isArray(slots) || slots.length !== 3) return false;
  const clean = slots.map((id, i) => (valid.has(id) ? id : defaultHotbar[i]));
  try {
    storage?.setItem(prefix + "hotbar", JSON.stringify(clean));
  } catch {}
  return true;
}

export function readCosmetics(storage, prefix = "asmr:") {
  const saved = {};
  for (const key of ["choppingBlock", "axe", "woodshed", "lantern"]) {
    const items = asmrConfiguration.cosmetics[key];
    const id = storage?.getItem(prefix + "cosmetic:" + key);
    const fallback = key === "axe" ? "heritage-splitter" : items[0].id;
    saved[key] = items.some((item) => item.id === id) ? id : fallback;
  }
  return saved;
}

export function saveCosmetic(storage, key, id, prefix = "asmr:") {
  const items = asmrConfiguration.cosmetics[key];
  if (!items?.some((item) => item.id === id)) return false;
  storage?.setItem(prefix + "cosmetic:" + key, id);
  return true;
}

export const asmrSpecies = Object.freeze([
  { id: 0, name: "Spruce", hp: 14, timber: 1, unlockCost: 0 },
  { id: 1, name: "Pine", hp: 24, timber: 2, unlockCost: 120 },
  { id: 2, name: "Birch", hp: 42, timber: 4, unlockCost: 450 },
  { id: 3, name: "Beech", hp: 72, timber: 8, unlockCost: 1400 },
  { id: 4, name: "Oak", hp: 125, timber: 16, unlockCost: 4200 },
  { id: 5, name: "Knotty Oak", hp: 210, timber: 32, unlockCost: 12000 },
  { id: 6, name: "Golden Oak", hp: 90, timber: 55, unlockCost: 0 },
]);

export function asmrSpeciesSpec(kind) {
  return asmrSpecies[kind] ?? asmrSpecies[0];
}

export function isSpeciesUnlocked(mastery, id) {
  if (id === 0 || id === 6) return true;
  return Boolean(mastery?.unlockedSpecies?.includes(id));
}

export const asmrMasteryMax = 20;

export function masteryMax(key) {
  return key === "stackBatch" ? 5 : asmrMasteryMax;
}

export function masteryCost(key, level) {
  if (level >= masteryMax(key)) return Infinity;
  const spec = {
    power: [35, 1.48],
    rhythm: [45, 1.5],
    stacking: [30, 1.46],
    stackBatch: [250, 2.8],
    doubleStrike: [40, 1.48],
    critChance: [40, 1.48],
    critDamage: [45, 1.49],
  }[key];
  if (!spec) return Infinity;
  return Math.round(spec[0] * spec[1] ** level);
}

export function masteryEffects(m) {
  const p = Math.max(0, Math.min(asmrMasteryMax, m?.power ?? 0));
  const r = Math.max(0, Math.min(asmrMasteryMax, m?.rhythm ?? 0));
  const s = Math.max(0, Math.min(asmrMasteryMax, m?.stacking ?? 0));
  const sb = Math.max(0, Math.min(masteryMax("stackBatch"), m?.stackBatch ?? 0));
  const d = Math.max(0, Math.min(asmrMasteryMax, m?.doubleStrike ?? 0));
  const cc = Math.max(0, Math.min(asmrMasteryMax, m?.critChance ?? 0));
  const cd = Math.max(0, Math.min(asmrMasteryMax, m?.critDamage ?? 0));
  return {
    powerMult: 1 + p * 0.22 + Math.floor(p / 5) * 0.35,
    rhythmMult: 1 + r * 0.032,
    stackBatch: 1 + sb,
    stackDurationScale: 1 / (1 + s * 0.13),
    doubleStrikeChance: Math.min(0.1, d * 0.005),
    critChance: Math.min(0.95, 0.05 + cc * 0.015),
    critDamage: 1.5 + cd * 0.1,
  };
}

export function choppingBlockProfile(id) {
  return (
    asmrConfiguration.cosmetics.choppingBlock.find((b) => b.id === id) ??
    asmrConfiguration.cosmetics.choppingBlock[0]
  );
}

export function isBlockUnlocked(totalBillets, id) {
  const block = choppingBlockProfile(id);
  return (totalBillets ?? 0) >= (block.unlockAt ?? 0);
}

export function unlockedBlockCount(totalBillets) {
  const n = totalBillets ?? 0;
  return asmrConfiguration.cosmetics.choppingBlock.filter(
    (b) => n >= (b.unlockAt ?? 0),
  ).length;
}

export function blockTimberMultiplier(totalBillets) {
  const extra = Math.max(0, unlockedBlockCount(totalBillets) - 1);
  return 1 + extra * 0.05;
}

export function isAxeUnlocked(mastery, id) {
  if (id === "heritage-splitter") return true;
  if (
    id === "dev-axe" &&
    mastery &&
    mastery.power >= asmrMasteryMax &&
    mastery.rhythm >= asmrMasteryMax &&
    mastery.stacking >= asmrMasteryMax &&
    mastery.stackBatch >= masteryMax("stackBatch") &&
    mastery.doubleStrike >= asmrMasteryMax &&
    mastery.critChance >= asmrMasteryMax &&
    mastery.critDamage >= asmrMasteryMax
  )
    return true;
  return Boolean(mastery?.unlockedAxes?.includes(id));
}

export function readMastery(storage, prefix = "asmr:") {
  const validAxes = new Set(asmrConfiguration.cosmetics.axe.map((a) => a.id));
  const fallback = {
    timber: 0,
    timberFrac: 0,
    power: 0,
    rhythm: 0,
    stacking: 0,
    stackBatch: 0,
    doubleStrike: 0,
    critChance: 0,
    critDamage: 0,
    unlockedAxes: ["heritage-splitter"],
    unlockedSpecies: [0],
  };
  try {
    const raw = storage?.getItem(prefix + "mastery");
    if (raw) {
      const parsed = JSON.parse(raw);
      const unlocked = Array.isArray(parsed.unlockedAxes)
        ? parsed.unlockedAxes.filter((id) => validAxes.has(id))
        : [];
      if (!unlocked.includes("heritage-splitter"))
        unlocked.unshift("heritage-splitter");
      const unlockedSp = Array.isArray(parsed.unlockedSpecies)
        ? parsed.unlockedSpecies.filter(
            (id) => Number.isInteger(id) && id >= 0 && id < 6,
          )
        : [];
      if (!unlockedSp.includes(0)) unlockedSp.unshift(0);
      return {
        timber: Math.max(0, Math.floor(Number(parsed.timber) || 0)),
        timberFrac: Math.max(0, Math.min(0.9999, Number(parsed.timberFrac) || 0)),
        power: Math.max(0, Math.min(asmrMasteryMax, Math.floor(Number(parsed.power) || 0))),
        rhythm: Math.max(0, Math.min(asmrMasteryMax, Math.floor(Number(parsed.rhythm) || 0))),
        stacking: Math.max(0, Math.min(asmrMasteryMax, Math.floor(Number(parsed.stacking) || 0))),
        stackBatch: Math.max(0, Math.min(masteryMax("stackBatch"), Math.floor(Number(parsed.stackBatch) || 0))),
        doubleStrike: Math.max(0, Math.min(asmrMasteryMax, Math.floor(Number(parsed.doubleStrike) || 0))),
        critChance: Math.max(0, Math.min(asmrMasteryMax, Math.floor(Number(parsed.critChance) || 0))),
        critDamage: Math.max(0, Math.min(asmrMasteryMax, Math.floor(Number(parsed.critDamage) || 0))),
        unlockedAxes: unlocked,
        unlockedSpecies: unlockedSp,
      };
    }
  } catch {}
  return fallback;
}

export function saveMastery(storage, mastery, prefix = "asmr:") {
  try {
    storage?.setItem(prefix + "mastery", JSON.stringify(mastery));
  } catch {}
}

export function createAsmrQuest(mastery, completed = 0, lastType = null) {
  const unlocked = mastery?.unlockedSpecies?.length ? mastery.unlockedSpecies : [0];
  const maxTimber = Math.max(
    1,
    ...unlocked.map((id) => asmrSpeciesSpec(id).timber),
  );
  const maxHP = Math.max(14, ...unlocked.map((id) => asmrSpeciesSpec(id).hp));
  const fx = masteryEffects(mastery);
  const ownedAxes = asmrConfiguration.cosmetics.axe.filter((a) =>
    isAxeUnlocked(mastery, a.id),
  );
  const nonDevAxes = ownedAxes.filter((a) => a.id !== "dev-axe");
  const refAxes = nonDevAxes.length ? nonDevAxes : ownedAxes;
  const maxNormalHit = Math.max(
    1,
    ...refAxes.map((a) => {
      const p = a.chargePowerScale ?? a.powerScale;
      return p * (a.id === "dev-axe" ? 1 : fx.powerMult);
    }),
  );
  const maxCritHit = maxNormalHit * fx.critDamage;
  const minCycleSec = Math.min(
    ...refAxes.map(
      (a) =>
        a.cycle.reduce((s, x) => s + x, 0) /
        (a.id === "dev-axe" ? 1 : fx.rhythmMult),
    ),
  );
  const tier = Math.min(8, Math.floor(completed / 4));
  const hasDouble =
    (mastery?.doubleStrike ?? 0) >= 1 ||
    isAxeUnlocked(mastery, "double-bit-axe") ||
    isAxeUnlocked(mastery, "twinfang-axe");

  const pool = ["stack", "splits", "crits", "damage", "bigHit", "rapid"];
  if (maxNormalHit >= 7 || maxCritHit >= 7) pool.push("oneshot");
  if (hasDouble) pool.push("double");
  if (completed >= 3 && completed % 4 === 3) pool.push("pile");
  const choices = pool.filter((t) => t !== lastType);
  const type = choices[Math.floor(Math.random() * choices.length)] ?? "stack";

  let target = 12;
  let title = "";
  let mult = 1;
  let minDmg = 0;
  if (type === "stack") {
    target = Math.round((12 + tier * 5) / 2) * 2;
    title = `Stack ${target} billets`;
    mult = target * 0.55;
  } else if (type === "splits") {
    target = 8 + tier * 3;
    title = `Split ${target} logs`;
    mult = target * 0.95;
  } else if (type === "crits") {
    target = 4 + tier * 2;
    title = `Land ${target} crits`;
    mult = target * 2.1;
  } else if (type === "damage") {
    const logsWorth = 4 + tier * 2;
    target = Math.max(60, Math.round((logsWorth * maxHP * 1.8) / 10) * 10);
    title = `Deal ${target.toLocaleString("en-US")} dmg`;
    mult = logsWorth * 2.6;
  } else if (type === "bigHit") {
    minDmg = Math.max(2, Math.floor(maxNormalHit * 0.85));
    target = 4 + Math.min(8, tier);
    title = `Hit ${minDmg.toLocaleString("en-US")}+ dmg (${target}×)`;
    mult = target * 1.8;
  } else if (type === "oneshot") {
    target = 3 + Math.min(7, tier);
    title = `Split ${target} pieces in 1 hit`;
    mult = target * 2.5;
  } else if (type === "rapid") {
    const doable = Math.floor((10 / Math.max(0.25, minCycleSec)) * 0.72 * 0.85);
    target = Math.max(5, Math.min(18, doable));
    title = `Land ${target} hits in 10s`;
    mult = target * 1.45;
  } else if (type === "double") {
    target = Math.min(8, 2 + Math.floor(tier / 2));
    title = `Trigger ${target} double strikes`;
    mult = target * 3.8;
  } else {
    target = 1;
    title = "Finish 1 woodpile";
    mult = 26;
  }
  const rawReward = Math.max(25, Math.round((mult * maxTimber) / 5) * 5);
  return {
    type,
    title,
    target,
    minDmg,
    progress: 0,
    reward: rawReward,
    completed,
    notified: false,
  };
}

export function readQuest(storage, mastery, prefix = "asmr:") {
  try {
    const raw = storage?.getItem(prefix + "quest");
    if (raw) {
      const q = JSON.parse(raw);
      if (
        q &&
        typeof q.type === "string" &&
        q.type !== "clean" &&
        q.target > 0 &&
        q.reward > 0
      ) {
        return {
          type: q.type,
          title: String(q.title || ""),
          target: Math.max(1, Math.floor(q.target)),
          minDmg: Math.max(0, Math.floor(q.minDmg || 0)),
          progress: Math.max(0, Math.min(q.target, Math.floor(q.progress || 0))),
          reward: Math.max(1, Math.floor(q.reward)),
          completed: Math.max(0, Math.floor(q.completed || 0)),
          notified: Boolean(q.notified),
        };
      }
    }
  } catch {}
  return createAsmrQuest(mastery, 0, null);
}

export function saveQuest(storage, quest, prefix = "asmr:") {
  try {
    storage?.setItem(prefix + "quest", JSON.stringify(quest));
  } catch {}
}

export const asmrAchievementDefs = Object.freeze([
  {
    id: "billets",
    name: "Firewood Hoarder",
    desc: "Total billets stacked in the woodshed.",
    targets: [50, 150, 400, 1000, 2500, 5000, 10000, 20000, 40000, 75000],
    rewards: [40, 90, 200, 450, 1000, 2200, 4800, 10000, 20000, 40000],
  },
  {
    id: "crits",
    name: "Heavy Critter",
    desc: "Critical strikes landed on logs.",
    targets: [15, 50, 120, 300, 700, 1500, 3000, 6000, 12000, 25000],
    rewards: [35, 80, 180, 420, 950, 2100, 4500, 9500, 19000, 38000],
  },
  {
    id: "strikes",
    name: "Steady Rhythm",
    desc: "Clean axe strikes landed on logs.",
    targets: [100, 350, 900, 2200, 5000, 11000, 22000, 45000, 90000, 180000],
    rewards: [30, 75, 170, 400, 900, 2000, 4200, 9000, 18000, 35000],
  },
  {
    id: "piles",
    name: "Master Stacker",
    desc: "Complete full woodpiles in the shed.",
    targets: [1, 3, 6, 12, 22, 40, 70, 120, 200, 350],
    rewards: [50, 120, 260, 600, 1300, 2800, 6000, 12500, 25000, 50000],
  },
  {
    id: "orders",
    name: "Trusted Woodsman",
    desc: "Complete Woodshed Orders.",
    targets: [1, 3, 6, 12, 20, 35, 55, 85, 130, 200],
    rewards: [40, 100, 220, 500, 1100, 2400, 5000, 11000, 22000, 45000],
  },
  {
    id: "doubles",
    name: "Twin Echo",
    desc: "Trigger Double Strike follow-up swings.",
    targets: [5, 15, 40, 100, 250, 550, 1200, 2500, 5000, 10000],
    rewards: [45, 110, 250, 550, 1200, 2600, 5500, 11500, 23000, 45000],
  },
  {
    id: "mastery",
    name: "Craft Mastery",
    desc: "Total mastery levels upgraded.",
    targets: [4, 12, 24, 38, 54, 70, 86, 102, 114, 125],
    rewards: [60, 150, 350, 800, 1800, 4000, 8500, 17000, 32000, 60000],
  },
]);

export function readAchievements(storage, prefix = "asmr:") {
  const claimed = {};
  for (const def of asmrAchievementDefs) claimed[def.id] = 0;
  let doubles = 0;
  try {
    const raw = storage?.getItem(prefix + "achievements");
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed?.claimed && typeof parsed.claimed === "object") {
        for (const def of asmrAchievementDefs) {
          const v = Math.floor(Number(parsed.claimed[def.id]) || 0);
          claimed[def.id] = Math.max(0, Math.min(def.targets.length, v));
        }
      }
      doubles = Math.max(0, Math.floor(Number(parsed?.doubles) || 0));
    }
  } catch {}
  return { claimed, doubles };
}

export function saveAchievements(storage, state, prefix = "asmr:") {
  try {
    storage?.setItem(prefix + "achievements", JSON.stringify(state));
  } catch {}
}


