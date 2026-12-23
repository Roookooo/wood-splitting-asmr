import { species } from "./balance.js";

export const rarities = Object.freeze([
  "Common",
  "Uncommon",
  "Rare",
  "Epic",
  "Legendary",
]);
export const rarityColors = Object.freeze({
  Common: "#9399a1",
  Uncommon: "#4f9563",
  Rare: "#4e81c3",
  Epic: "#9160bc",
  Legendary: "#d2a439",
});
export const notificationVisibilityMs = Object.freeze({
  Common: 3000,
  Uncommon: 3000,
  Rare: 4000,
  Epic: 5000,
  Legendary: 7000,
});
export const notificationFadeMs = 500;

// Item IDs are save data. Keep the six Phase 1 IDs and names intact while
// extending each species into a complete, exclusive five-rarity collection.
const speciesItems = [
  [
    [
      "material.kindling",
      "Kindling",
      "Dry spruce splinters, gathered for starting a hearth fire.",
      "A future fire-starting and traditional crafting material.",
      "kindling",
    ],
    [
      "material.spruce-resin",
      "Spruce Resin",
      "A fragrant bead of resin hardened along a spruce trunk.",
      "A future sealant and alchemy ingredient.",
      "spruce-resin",
    ],
    [
      "material.amber",
      "Amber",
      "A warm fossil resin bead holding a fleck of ancient forest.",
      "A future jewelry and alchemy component.",
      "amber",
    ],
    [
      "material.forest-crystal",
      "Forest Crystal",
      "A green crystal grown slowly beneath old spruce roots.",
      "A future enchantment and equipment component.",
      "forest-crystal",
    ],
    [
      "material.heart-of-the-forest",
      "Heart of the Forest",
      "A luminous seed said to remember every tree in the wood.",
      "A future legendary crafting and quest relic.",
      "forest-heart",
    ],
  ],
  [
    [
      "material.pine-resin",
      "Pine Resin",
      "A fragrant amber bead of hardened pine resin.",
      "A future ingredient for traditional crafts and alchemy.",
      "resin",
    ],
    [
      "material.pine-cone",
      "Pine Cone",
      "A compact cone with close-set scales and a trace of sap.",
      "A future seed, fire-starting and crafting material.",
      "pine-cone",
    ],
    [
      "material.golden-amber",
      "Golden Amber",
      "Clear golden resin with a tiny leaf sealed inside.",
      "A future jewelry and high-grade alchemy component.",
      "golden-amber",
    ],
    [
      "material.sun-crystal",
      "Sun Crystal",
      "A bright crystal that catches even the last light of day.",
      "A future radiant equipment and enchantment component.",
      "sun-crystal",
    ],
    [
      "material.eternal-ember",
      "Eternal Ember",
      "A coal-red stone that stays faintly warm in the hand.",
      "A future legendary forge and alchemy ingredient.",
      "eternal-ember",
    ],
  ],
  [
    [
      "material.birch-bark",
      "Birch Bark",
      "A pale, papery curl of birch bark.",
      "A future wrapping and crafting material.",
      "bark",
    ],
    [
      "material.birch-sap",
      "Birch Sap",
      "A clear drop of spring sap gathered beneath pale bark.",
      "A future restorative and alchemy ingredient.",
      "birch-sap",
    ],
    [
      "material.chaga-mushroom",
      "Chaga Mushroom",
      "A dark, knobbly growth harvested from an old birch.",
      "A future herbal remedy and alchemy ingredient.",
      "chaga",
    ],
    [
      "material.silver-crystal",
      "Silver Crystal",
      "A cool, pale crystal with a faint blue inner gleam.",
      "A future precision equipment and enchantment component.",
      "silver-crystal",
    ],
    [
      "material.moonstone",
      "Moonstone",
      "A milky stone that holds a soft crescent of light.",
      "A future legendary charm and quest relic.",
      "moonstone",
    ],
  ],
  [
    [
      "material.wood-chips",
      "Wood Chips",
      "Fine beech shavings left by the axe and grain.",
      "A future material for kindling and traditional crafts.",
      "chips",
    ],
    [
      "material.beech-nuts",
      "Beech Nuts",
      "Two small triangular nuts nestled in their dry husk.",
      "A future cooking and trading ingredient.",
      "beech-nuts",
    ],
    [
      "material.iron-ore",
      "Iron Ore",
      "A dense rust-red stone with bright flecks of iron.",
      "A future smithing and equipment ingredient.",
      "iron-ore",
    ],
    [
      "material.ancient-fossil",
      "Ancient Fossil",
      "A curled imprint preserved in a piece of old stone.",
      "A future collection, crafting and village quest relic.",
      "fossil",
    ],
    [
      "material.titan-shard",
      "Titan Shard",
      "A heavy blue shard marked with a pattern like a giant's palm.",
      "A future legendary equipment and enchantment component.",
      "titan-shard",
    ],
  ],
  [
    [
      "material.oak-bark",
      "Oak Bark",
      "A ridged strip of sturdy oak bark.",
      "A future tanning and traditional crafting material.",
      "oak-bark",
    ],
    [
      "material.acorn",
      "Acorn",
      "A sound oak acorn beneath its rough little cup.",
      "A future planting, cooking and trading item.",
      "acorn",
    ],
    [
      "material.oak-gall",
      "Oak Gall",
      "A round gall nut gathered from a weathered oak branch.",
      "A future dye, ink and alchemy ingredient.",
      "oak-gall",
    ],
    [
      "material.ancient-rune",
      "Ancient Rune",
      "A carved stone sliver bearing a mark no forester recognizes.",
      "A future quest and enchantment relic.",
      "rune",
    ],
    [
      "material.druids-heart",
      "Druid's Heart",
      "A green heart-shaped stone threaded with tiny roots.",
      "A future legendary quest and crafting relic.",
      "druids-heart",
    ],
  ],
  [
    [
      "material.hardwood-knots",
      "Hardwood Knots",
      "Dense knotwood from a particularly gnarled oak.",
      "A future rare component for sturdy equipment.",
      "knots",
    ],
    [
      "material.burl-wood",
      "Burl Wood",
      "A polished curl of figured wood from a knotty trunk.",
      "A future carving and equipment-making material.",
      "burl",
    ],
    [
      "material.petrified-wood",
      "Petrified Wood",
      "Ancient wood slowly replaced by dark, weighty stone.",
      "A future relic and high-grade crafting component.",
      "petrified",
    ],
    [
      "material.obsidian",
      "Obsidian",
      "A glass-dark shard with a sharp, silvered edge.",
      "A future blade, tool and enchantment component.",
      "obsidian",
    ],
    [
      "material.ancient-axe-fragment",
      "Ancient Axe Fragment",
      "A remnant of a forged axe head from a forgotten woodcutter.",
      "A future legendary equipment and collection relic.",
      "axe-fragment",
    ],
  ],
];

export const itemRegistry = Object.freeze(
  speciesItems.flatMap((rows, kind) =>
    rows.map(([id, name, description, futureUse, shape], tier) => ({
      id,
      name,
      description,
      futureUse,
      shape,
      species: kind,
      rarity: rarities[tier],
      color: rarityColors[rarities[tier]],
      family: "material",
    })),
  ),
);
export const materialById = Object.freeze(
  Object.fromEntries(itemRegistry.map((item) => [item.id, item])),
);
export const speciesLootTables = Object.freeze(
  species.map((wood, kind) => {
    const items = Object.freeze(itemRegistry.filter((item) => item.species === kind));
    return Object.freeze({
      species: wood.name,
      items,
      common: items[0],
      byRarity: Object.freeze(Object.fromEntries(items.map((item) => [item.rarity, item]))),
    });
  }),
);
export const materialBySpecies = Object.freeze(
  Object.fromEntries(speciesLootTables.map((table, kind) => [kind, table.common.id])),
);

export const lootBase = Object.freeze({
  common: 0.4,
  additional: Object.freeze({
    Uncommon: 0.08,
    Rare: 0.01,
    Epic: 0.001,
    Legendary: 0.0001,
  }),
});

export function lootMultiplier(globalLuck = 0, speciesLuck = 0) {
  return Math.max(0, 1 + (globalLuck + speciesLuck) / 100);
}
export function lootProbability(baseChance, globalLuck = 0, speciesLuck = 0) {
  return Math.min(1, Math.max(0, baseChance * lootMultiplier(globalLuck, speciesLuck)));
}
export function additionalLootProbabilities(globalLuck = 0, speciesLuck = 0) {
  const multiplier = lootMultiplier(globalLuck, speciesLuck);
  const scaled = rarities.slice(1).map((rarity) => lootBase.additional[rarity] * multiplier);
  const total = scaled.reduce((sum, probability) => sum + probability, 0);
  const normalize = total > 1 ? 1 / total : 1;
  return Object.freeze(Object.fromEntries(
    rarities.slice(1).map((rarity, index) => [rarity, scaled[index] * normalize]),
  ));
}

function amount(random, count) {
  return 1 + Math.min(count - 1, Math.floor(random() * count));
}
export function rollCommonMaterial(kind, globalLuck = 0, speciesLuck = 0, random = Math.random) {
  const table = speciesLootTables[kind];
  if (!table) return null;
  const chance = lootProbability(lootBase.common, globalLuck, speciesLuck);
  if (random() >= chance) return null;
  return { itemId: table.common.id, rarity: "Common", quantity: amount(random, 3), chance };
}
export function rollAdditionalMaterial(kind, globalLuck = 0, speciesLuck = 0, random = Math.random) {
  const table = speciesLootTables[kind];
  if (!table) return null;
  const probabilities = additionalLootProbabilities(globalLuck, speciesLuck);
  const draw = random();
  let threshold = 0;
  for (const rarity of rarities.slice(1)) {
    threshold += probabilities[rarity];
    if (draw < threshold) {
      const quantity = rarity === "Uncommon" ? amount(random, 2) : 1;
      return { itemId: table.byRarity[rarity].id, rarity, quantity, chance: probabilities[rarity] };
    }
  }
  return null;
}
export function rollLogLoot(kind, globalLuck = 0, speciesLuck = 0, random = Math.random) {
  const common = rollCommonMaterial(kind, globalLuck, speciesLuck, random);
  const additional = rollAdditionalMaterial(kind, globalLuck, speciesLuck, random);
  return { common, additional, rewards: [common, additional].filter(Boolean) };
}

function credit(player, itemId, quantity, date) {
  if (!materialById[itemId] || !Number.isSafeInteger(quantity) || quantity < 1)
    return false;
  player.inventory ??= { materials: {} };
  player.inventory.materials ??= {};
  player.materialCollection ??= {};
  const item = (player.materialCollection[itemId] ??= {
    firstDate: date.toISOString().slice(0, 10),
    lifetimeQuantity: 0,
  });
  player.inventory.materials[itemId] = (player.inventory.materials[itemId] ?? 0) + quantity;
  item.lifetimeQuantity += quantity;
  return true;
}

// Developer grants are idempotent by event ID. Log awards use the sequence
// cursor below so a retry of any older original log cannot grant twice.
export function grantMaterial(player, itemId, quantity, sourceLogId, date = new Date()) {
  if (!materialById[itemId] || !Number.isSafeInteger(quantity) || quantity < 1)
    return false;
  if (
    sourceLogId != null &&
    (player.materialRoll?.sourceLogId === sourceLogId ||
      (typeof sourceLogId === "number" && sourceLogId <= (player.materialRollThrough ?? 0)))
  )
    return false;
  if (!credit(player, itemId, quantity, date)) return false;
  player.materialRoll = sourceLogId == null
    ? { itemId, quantity }
    : { sourceLogId, itemId, quantity };
  if (typeof sourceLogId === "number")
    player.materialRollThrough = Math.max(player.materialRollThrough ?? 0, sourceLogId);
  return true;
}

export function resolveMaterialLog(
  player,
  kind,
  sourceLogId,
  globalLuck = 0,
  speciesLuck = 0,
  random = Math.random,
  date = new Date(),
) {
  if (
    sourceLogId != null &&
    (player.materialRoll?.sourceLogId === sourceLogId ||
      (typeof sourceLogId === "number" && sourceLogId <= (player.materialRollThrough ?? 0)))
  )
    return { ...player.materialRoll, duplicate: true };

  const result = rollLogLoot(kind, globalLuck, speciesLuck, random);
  for (const reward of result.rewards) credit(player, reward.itemId, reward.quantity, date);
  const resolved = {
    sourceLogId,
    common: result.common,
    additional: result.additional,
    rewards: result.rewards,
  };
  player.materialRoll = resolved;
  if (typeof sourceLogId === "number")
    player.materialRollThrough = Math.max(player.materialRollThrough ?? 0, sourceLogId);
  return resolved;
}

// Each material has a hand-authored silhouette, not a generic rarity token.
const art = {
  kindling: '<path d="M8 32 27 8M13 34 31 16M5 25 19 6"/><path d="m22 14 5 4m-12 4 5 4m-10-9 5 3"/>',
  "spruce-resin": '<path d="M20 5c-3 5-9 11-9 18a9 9 0 0 0 18 0c0-7-6-13-9-18Z"/><path d="m10 11 4 2-2 5m18-6-4 3 2 4"/>',
  amber: '<path d="m12 6 16 2 6 12-8 14-17-7-3-13Z"/><path d="m9 14 17-5m-11 20 9-17m-3 6 8 4"/>',
  "forest-crystal": '<path d="m20 3 11 11-4 20H13L9 14Z"/><path d="m20 3 1 31M9 14l12 8 10-8m-18 12 7-4"/>',
  "forest-heart": '<path d="M20 34S5 25 5 15C5 7 15 5 20 13 25 5 35 7 35 15c0 10-15 19-15 19Z"/><path d="M20 28V18m0 5-7-5m7 3 7-6"/>',
  resin: '<path d="M20 4C16 11 9 17 10 24a10 10 0 0 0 20 0c1-7-6-13-10-20Z"/><path d="M16 25c1 3 3 4 6 4"/>',
  "pine-cone": '<path d="M20 4c-9 4-12 12-10 23l10 9 10-9C32 16 29 8 20 4Z"/><path d="m13 13 14 3m-17 3 20 3m-18 5 16 2m-8-25v5"/>',
  "golden-amber": '<path d="m11 5 17 3 6 13-9 13-18-6-3-14Z"/><path d="m9 12 17 14m-12-17 9 18m-1-18 8 6"/>',
  "sun-crystal": '<path d="M20 3v7m0 20v7m17-17h-7M10 20H3m29-12-5 5M13 27l-5 5m24 0-5-5m-14-14-5-5"/><path d="m20 10 9 10-9 10-9-10Z"/>',
  "eternal-ember": '<path d="M22 4c2 8-7 9-3 16 1-4 5-5 6-10 7 7 10 13 6 19-5 8-22 8-27-1C0 20 13 16 22 4Z"/><path d="M19 23c-5 5-4 10 1 12 5-2 6-7 1-11"/>',
  bark: '<path d="M8 7q8-3 15 1t9 1l-2 23q-9-3-15-1t-8-1Z"/><path d="M13 10l-2 17m8-17-1 16m8-14-2 14"/>',
  "birch-sap": '<path d="M20 5c-4 6-9 12-9 19a9 9 0 0 0 18 0c0-7-5-13-9-19Z"/><path d="M12 17q8-7 16 0M16 25c2 2 5 2 8 0"/>',
  chaga: '<path d="M7 16q2-9 11-8 7-8 14 1l-3 7-8 2-8-2Z"/><path d="M11 19q2 8 7 8v7m-6-10 6 3 7-3m-10-7 3 4 4-5"/>',
  "silver-crystal": '<path d="m20 3 4 9 10 2-7 7 2 11-9-5-9 5 2-11-7-7 10-2Z"/><path d="m20 3 0 24m-10-13 10 7 14-7"/>',
  moonstone: '<path d="M29 5A16 16 0 1 0 35 28 13 13 0 0 1 29 5Z"/><path d="m12 21 7-6 7 6-7 7Z"/>',
  chips: '<path d="m7 29 8-15 3 10 8-17 1 19-9 5-9 1Z"/><path d="m10 29 7-3m5-7 4 1"/>',
  "beech-nuts": '<path d="M6 17q6-10 14-3 8-7 14 3l-3 12q-10 6-22 0Z"/><path d="m10 17 4-6m6 4 2-7m4 10 4-6m-20 14q10-6 20 0"/>',
  "iron-ore": '<path d="m6 13 9-9 13 3 7 12-8 16-17-3-5-10Z"/><path d="m15 4 3 13 10-10m-10 10-8 15m8-15 9 13"/>',
  fossil: '<path d="M32 20c0 9-7 14-15 12C8 30 7 21 12 16c5-6 14-1 10 5-3 4-8 1-6-2 1-2 4-1 3 1"/><path d="m10 11 2-4m6-2 1 4m8 1 4-2"/>',
  "titan-shard": '<path d="m20 2 6 9 8 3-4 8 1 12-11-5-11 5 1-12-4-8 8-3Z"/><path d="m20 2 0 27m-8-18 8 10 14-7"/>',
  "oak-bark": '<path d="m8 9 7-4 4 4 7-3 7 6-3 7 2 7-7 7-7-3-7 2-4-7 3-7Z"/><path d="m14 9-2 17m9-14-2 18m8-17-2 12"/>',
  acorn: '<path d="M11 18q-3 3-1 9l8 9h5l8-9q2-6-1-9Z"/><path d="M9 18q2-9 11-7 9-2 11 7Zm11-7V6m0 5 6-4"/>',
  "oak-gall": '<path d="M20 4 24 9l7-1 1 7 5 5-5 5 1 7-7-1-6 5-5-5-7 1 1-7-5-5 5-5-1-7 7 1Z"/><circle cx="20" cy="20" r="6"/>',
  rune: '<path d="M8 5h24v30H8Z"/><path d="m16 28 8-16m-8 0h8m-8 8h8m-8 8h8"/>',
  "druids-heart": '<path d="M20 34S5 25 5 15C5 7 15 5 20 13 25 5 35 7 35 15c0 10-15 19-15 19Z"/><path d="M20 28V15m0 9-7-5m7 2 7-6"/>',
  knots: '<path d="M6 22q4-11 13-7 8-7 14 2l-5 13q-9-4-15 2Z"/><ellipse cx="20" cy="22" rx="5" ry="7"/><ellipse cx="20" cy="22" rx="2" ry="3"/>',
  burl: '<path d="M5 21q4-14 15-12 11-2 15 12-4 14-15 12Q9 35 5 21Z"/><path d="M11 21q2-7 9-6 7 1 7 6-1 7-8 6-6-1-5-6 1-4 5-3 3 1 2 3"/>',
  petrified: '<ellipse cx="20" cy="20" rx="15" ry="17"/><ellipse cx="20" cy="20" rx="10" ry="12"/><ellipse cx="20" cy="20" rx="5" ry="7"/><path d="m20 3 5 5m10 9-5 3m-8 17-4-5M5 18l6 2"/>',
  obsidian: '<path d="m8 5 15-2 12 12-8 22-18-7-5-13Z"/><path d="m8 5 9 12 18-2M17 17l-8 13m8-13 10 20m-10-20 6-14"/>',
  "axe-fragment": '<path d="M7 7q12-5 22 2l7 8-7 8-12-2-4 9-5-2 3-11Z"/><path d="M12 20q10 3 19-3M20 11l-2 9"/>',
};

export function materialIcon(itemId, silhouette = false) {
  const item = materialById[itemId];
  if (!item) return "";
  const fill = silhouette ? "#645644" : item.color;
  const stroke = silhouette ? "#857761" : "#f4e3c3";
  const detail = silhouette ? "#81725f" : "#332015";
  return `<svg viewBox="0 0 40 40" aria-hidden="true"><g fill="${fill}" stroke="${stroke}" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${art[item.shape]}</g><g fill="none" stroke="${detail}" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round">${art[item.shape]}</g></svg>`;
}
