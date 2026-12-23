import { goods, rarity, level, woods } from "./balance.js";
import { coins, premium, claim } from "./economy.js";
import {
  discovery,
  epicDiscovery,
  legendaryDiscovery,
  unlock,
  clunk,
} from "./sound.js";
import { effective } from "./progression.js";
import {
  itemRegistry,
  materialById,
  speciesLootTables,
  resolveMaterialLog,
  grantMaterial,
  materialIcon,
  rarities,
  notificationVisibilityMs,
  notificationFadeMs,
} from "./items.js";
const $ = (q) => document.querySelector(q);
const tiers = ["Common", "Uncommon", "Rare", "Epic", "Legendary"];
// Loot uses an independent random stream so discovery rolls cannot perturb
// physical log shape, fracture paths, or particle placement.
function lootRandom() {
  if (globalThis.crypto?.getRandomValues) {
    const value = new Uint32Array(1);
    globalThis.crypto.getRandomValues(value);
    return value[0] / 0x100000000;
  }
  return Math.random();
}
// Six motifs per tier. A species restriction changes the item pool, never the tier roll.
export const relics = [
  ["Mill penny", "A mill wheel survives beneath the verdigris."],
  ["Honey resin", "Summer pollen floats inside this drop."],
  ["Copper loop", "A tiny bell once hung from the wire."],
  ["River shell", "A spiral worn smooth by floodwater."],
  ["Bark tally", "A forester cut this mark at the boundary."],
  ["Pine star", "A carved compass from a resin gatherer.", 1],
  ["Ferry token", "This stamped disk once bought a river crossing."],
  ["Mosquito amber", "A wing casts a shadow deep in the resin.", 0],
  ["Silver clasp", "A lost fastening from a travelling cloak."],
  ["Chalk ammonite", "White ribs trace an ancient sea."],
  ["Winter rune", "A frost mark cut into a pale stone.", 2],
  ["Dusk compass", "Its tip still points to the old pass."],
  ["Abbey ducat", "A worn seal of the hilltop abbey."],
  ["Ember glass", "A red spark held in clear sap."],
  ["Orchard ring", "A garnet set by the village smith.", 3],
  ["Slate nautilus", "A shell pressed into midnight slate."],
  ["Rain tablet", "A river blessing in a forgotten hand."],
  ["Morning star", "A bronze charm from the eastern trail."],
  ["Crown florin", "A crowned tree marks the royal forest.", 4],
  ["Sunstone", "A shard bright as a midsummer afternoon."],
  ["Emerald torc", "Green stones mark the spring equinox."],
  ["Opal spiral", "Minerals filled each chamber with light."],
  ["Watch rune", "A ward from the hollow guardian tree.", 5],
  ["Astral seal", "A tiny chart of the winter heavens."],
  ["First sovereign", "The oldest known coin of the valley."],
  ["Heart of dawn", "A vein of light from the golden grove.", 6],
  ["Moon diadem", "A moonstone circlet made for a forest queen."],
  ["World shell", "Its spiral mirrors the ancient tree rings."],
  ["Elder cipher", "The last surviving sign of the first grove."],
  ["Northlight", "A guiding star said to remember every path."],
];
export function find(kind, random = Math.random) {
  const tier = rarity(random());
  if (tier < 0) return null;
  const pool = relics
    .map((_, i) => i)
    .filter(
      (i) =>
        Math.floor(i / 6) === tier &&
        (relics[i][2] == null || relics[i][2] === kind),
    );
  return pool[Math.floor(random() * pool.length)];
}
function icon(i) {
  const t = Math.floor(i / 6),
    r = i % 6;
  const ink = ["#c38351", "#beccd2", "#e4b943", "#a3e3c3", "#ffda62"][t];
  const gem = ["#a76524", "#ffad2e", "#c13d33", "#1f9369", "#79b3ee"][t];
  const mark = [
    "M13 20H27M20 13V27",
    "M13 17L20 26L27 17",
    "M13 24L20 14L27 24Z",
    "M12 20L20 13L28 20L20 27Z",
    "M12 16Q20 4 28 16L26 23H14Z",
  ][t];
  const body = [
    '<circle cx="20" cy="20" r="16"/><circle cx="20" cy="20" r="13" fill="none" stroke-dasharray="2 2"/>',
    '<path d="M17 3L30 10L35 25L23 36L9 32L5 17Z" fill="' +
      gem +
      '"/><path d="M17 3L12 21L23 36L29 14L5 17" fill="#fff5"/>',
    '<ellipse cx="20" cy="23" rx="13" ry="12" fill="none" stroke-width="5"/><path d="M8 11L16 4H24L32 11L20 20Z" fill="' +
      gem +
      '"/>',
    '<path d="M33 31C4 48 -6 5 20 4C39 3 39 29 22 29C10 29 9 13 21 13Q30 15 22 21L33 31Z"/>',
    '<path d="M7 29L10 8L24 3L34 16L29 34L14 37Z" fill="#575143"/>',
    '<path d="M20 1L25 14L36 6L29 18L39 23L26 25L30 37L20 29L10 37L14 24L1 22L12 17L6 5L16 14Z"/>',
  ][r];
  return (
    '<svg viewBox="0 0 40 40" aria-hidden="true"><g fill="' +
    ink +
    '" stroke="#ffdfa1" stroke-width="1.25">' +
    body +
    '</g><path d="' +
    mark +
    '" transform="rotate(' +
    t * 17 +
    ' 20 20)" fill="none" stroke="' +
    (r === 4 ? ink : "#50290e") +
    '" stroke-width="2"/><circle cx="15" cy="10" r="2" fill="white" opacity=".7"/></svg>'
  );
}
export function extras(yard, camera, pause) {
  const p = yard.player,
    main = $("main");
  const modal = document.createElement("dialog");
  modal.id = "market";
  main.append(modal);
  const inventoryModal = document.createElement("dialog");
  inventoryModal.id = "inventory-modal";
  main.append(inventoryModal);
  let selectedMaterial = itemRegistry[0].id;
  let inventoryRarity = "all",
    inventorySpecies = "all",
    inventorySort = "rarity";
  let shopping = false;
  function hud() {
    $("#gold").textContent = coins(p).toLocaleString("en-US");
    $("#exp").textContent =
      "Lv " + level(p.xp) + " · " + p.xp.toLocaleString("en-US");
    $("#oak").textContent = Math.floor(p.oak).toLocaleString("en-US");
    for (const key of ["view", "trim", "lamp"])
      document.body.dataset[key] = p.equipped[key] ?? "";
    const total = Object.values(p.inventory?.materials ?? {}).reduce(
      (sum, quantity) => sum + quantity,
      0,
    );
    const badge = $("#inventory-count");
    if (badge)
      badge.textContent = total > 99 ? "99+" : total ? String(total) : "";
    if (badge) badge.hidden = total === 0;
    if (inventoryModal.open) renderInventory();
  }
  document.addEventListener("ledger", hud);
  hud();
  function render() {
    const count = Object.keys(p.cabinet).length;
    modal.innerHTML =
      '<header><button id="leave" aria-label="Close">×</button><h2>' +
      (shopping ? "Premium Shop" : "Collection cabinet") +
      "</h2><p>" +
      (shopping
        ? $("#oak").textContent + " Golden Oak · 1 per piece"
        : count + " / 30 discoveries") +
      "</p></header>" +
      (shopping
        ? goods
            .map(([name, cost, key, desc], i) => {
              const own = p.owned.includes(i),
                active = p.equipped[key] === i;
              return (
                "<section><div>" +
                name +
                "<small>" +
                desc +
                '</small></div><button data-buy="' +
                i +
                '" ' +
                (!own && p.oak < cost ? "disabled" : "") +
                ">" +
                (active ? "Remove" : own ? "Equip" : cost + " Oak") +
                "</button></section>"
              );
            })
            .join("")
        : '<p id="detail">Select a treasure to inspect it.</p><div id="shelves">' +
          relics
            .map(
              ([name], i) =>
                '<button data-item="' +
                i +
                '" aria-label="' +
                (p.cabinet[i] ? name : "Undiscovered") +
                '" class="' +
                (p.cabinet[i] ? "" : "unknown") +
                '">' +
                icon(i) +
                (p.cabinet[i] > 1 ? "<b>×" + p.cabinet[i] + "</b>" : "") +
                "</button>",
            )
            .join("") +
          "</div>");
  }
  function open(shop) {
    shopping = shop;
    if (shop) pause(true);
    render();
    modal.showModal();
    modal.scrollTop = 0;
  }
  $("#wallet").onclick = () => open(true);
  $("#cabinet").onclick = () => open(false);
  modal.onclose = () => {
    if (shopping) pause(false);
  };
  modal.onclick = (e) => {
    const b = e.target.closest("button");
    if (!b) return;
    if (b.id === "leave") return modal.close();
    if (b.dataset.buy != null) {
      const i = +b.dataset.buy,
        key = goods[i][2];
      if (p.equipped[key] === i) delete p.equipped[key];
      else if (!premium(p, i)) return;
      yard.batch();
      render();
      clunk(0.4);
    } else if (b.dataset.item != null) {
      const i = +b.dataset.item,
        [name, desc, k] = relics[i];
      $("#detail").textContent =
        tiers[Math.floor(i / 6)] +
        " · " +
        (p.cabinet[i] ? name + " — " + desc : "Undiscovered") +
        (k != null ? " · " + woods[k].name : "");
    }
  };
  function renderInventory() {
    const materials = p.inventory?.materials ?? {};
    const found = p.materialCollection ?? {};
    const discovered = itemRegistry.filter((item) => found[item.id]);
    const visibleItems = itemRegistry
      .filter(
        (item) =>
          (inventoryRarity === "all" || item.rarity === inventoryRarity) &&
          (inventorySpecies === "all" || item.species === +inventorySpecies),
      )
      .sort((a, b) => {
        if (inventorySort === "name") return a.name.localeCompare(b.name);
        if (inventorySort === "quantity")
          return (
            (materials[b.id] ?? 0) - (materials[a.id] ?? 0) ||
            rarities.indexOf(a.rarity) - rarities.indexOf(b.rarity) ||
            a.name.localeCompare(b.name)
          );
        return (
          rarities.indexOf(a.rarity) - rarities.indexOf(b.rarity) ||
          a.species - b.species ||
          a.name.localeCompare(b.name)
        );
      });
    if (!visibleItems.some((item) => item.id === selectedMaterial))
      selectedMaterial = visibleItems[0]?.id ?? itemRegistry[0].id;
    const selected = materialById[selectedMaterial] ?? itemRegistry[0];
    const record = found[selected.id];
    inventoryModal.innerHTML =
      '<header><button id="inventory-close" aria-label="Close">×</button><small>ELEMPI GAMES</small><h2>Forest Inventory</h2><p>' +
      discovered.length +
      " / " +
      itemRegistry.length +
      " materials discovered · " +
      discovered.reduce(
        (sum, item) => sum + found[item.id].lifetimeQuantity,
        0,
      ) +
      " found over time</p></header>" +
      '<div class="material-filters"><label>Rarity<select id="inventory-rarity"><option value="all">All rarities</option>' +
      rarities
        .map((rarity) => '<option value="' + rarity + '">' + rarity + "</option>")
        .join("") +
      '</select></label><label>Wood<select id="inventory-species"><option value="all">All woods</option>' +
      speciesLootTables
        .map(
          (table, kind) =>
            '<option value="' + kind + '">' + table.species + "</option>",
        )
        .join("") +
      '</select></label><label>Sort<select id="inventory-sort"><option value="rarity">Rarity</option><option value="quantity">Quantity</option><option value="name">Name</option></select></label></div>' +
      '<div class="material-grid" aria-label="Material collection">' +
      visibleItems
        .map((item) => {
          const known = !!found[item.id];
          return (
            '<button class="material-card rarity-' +
            item.rarity.toLowerCase() +
            (item.id === selected.id ? " selected" : "") +
            '" data-material="' +
            item.id +
            '" aria-label="' +
            (known ? item.name : "Undiscovered material") +
            '"><span class="material-icon">' +
            materialIcon(item.id, !known) +
            "</span><strong>" +
            (known ? item.name : "Unknown") +
            "</strong><small>" +
            item.rarity +
            "</small><b>×" +
            (materials[item.id] ?? 0) +
            "</b></button>"
          );
        })
        .join("") +
      '</div><section class="material-detail"><span class="material-icon rarity-' +
      selected.rarity.toLowerCase() +
      '">' +
      materialIcon(selected.id, !record) +
      "</span><div><h3>" +
      (record ? selected.name : "Undiscovered material") +
      "</h3><p>" +
      (record
        ? selected.description
        : "Split different woods to discover their materials.") +
      "</p><small>" +
      (record
        ? selected.rarity +
          " · From " +
          speciesLootTables[selected.species].species +
          " · First found " +
          record.firstDate +
          " · " +
          record.lifetimeQuantity +
          " collected lifetime"
        : "Silhouette · Not yet discovered") +
      '</small><p class="material-use">' +
      (record ? selected.futureUse : "Future uses will be recorded here.") +
      "</p></div></section>";
    $("#inventory-rarity").value = inventoryRarity;
    $("#inventory-species").value = inventorySpecies;
    $("#inventory-sort").value = inventorySort;
  }
  function openInventory() {
    selectedMaterial = itemRegistry.some(
      (item) => p.materialCollection?.[item.id],
    )
      ? itemRegistry.find((item) => p.materialCollection?.[item.id]).id
      : itemRegistry[0].id;
    pause(true);
    renderInventory();
    inventoryModal.showModal();
  }
  $("#inventory-button").onclick = openInventory;
  inventoryModal.onclose = () => pause(false);
  inventoryModal.onchange = (event) => {
    if (event.target.id === "inventory-rarity")
      inventoryRarity = event.target.value;
    else if (event.target.id === "inventory-species")
      inventorySpecies = event.target.value;
    else if (event.target.id === "inventory-sort")
      inventorySort = event.target.value;
    renderInventory();
  };
  inventoryModal.onclick = (event) => {
    const button = event.target.closest("button");
    if (!button) return;
    if (button.id === "inventory-close") inventoryModal.close();
    else if (button.dataset.material) {
      selectedMaterial = button.dataset.material;
      renderInventory();
    }
  };
  function showMaterial(itemId, quantity, origin, offsetIndex = 0, batchSize = 1) {
    const item = materialById[itemId];
    if (!item) return;
    const rect = main.getBoundingClientRect();
    let x = rect.width * 0.5,
      y = rect.height * 0.7;
    if (origin?.isVector3) {
      const screen = origin.clone().project(camera);
      x = (1 + screen.x) * rect.width * 0.5;
      y = (1 - screen.y) * rect.height * 0.5;
    }
    x += (offsetIndex - (batchSize - 1) / 2) * 13;
    const icon = document.createElement("span");
    icon.className = "material-flight rarity-" + item.rarity.toLowerCase();
    icon.innerHTML = materialIcon(itemId);
    icon.style.left = x - 19 + "px";
    icon.style.top = y - 19 + "px";
    main.append(icon);
    const target = $("#inventory-button").getBoundingClientRect();
    const endX = target.left + target.width / 2 - rect.left - x;
    const endY = target.top + target.height / 2 - rect.top - y;
    icon.animate(
      [
        { transform: "translateY(10px) scale(.55)", opacity: 0 },
        {
          transform: "translateY(-13px) scale(1.05)",
          opacity: 1,
          offset: 0.22,
        },
        {
          transform: "translate(" + endX + "px," + endY + "px) scale(.22)",
          opacity: 0,
        },
      ],
      { duration: 920, easing: "cubic-bezier(.2,.65,.3,1)" },
    ).onfinish = () => icon.remove();
    const rarityIndex = rarities.indexOf(item.rarity);
    const particleCounts = [4, 5, 7, 9, 12];
    const particleDuration = [420, 470, 540, 620, 760][rarityIndex] ?? 420;
    for (let index = 0; index < particleCounts[rarityIndex]; index++) {
      const particle = document.createElement("i");
      const angle = (index * Math.PI * 2) / particleCounts[rarityIndex];
      const radius = rarityIndex >= 3 ? 17 + (index % 2) * 9 : 13 + (index % 2) * 4;
      particle.className =
        "material-spark rarity-" + item.rarity.toLowerCase();
      particle.style.left = x - 2 + "px";
      particle.style.top = y - 2 + "px";
      particle.style.backgroundColor = item.color;
      main.append(particle);
      particle.animate(
        [
          { transform: "translate(0,0) scale(.5)", opacity: 0.9 },
          {
            transform:
              "translate(" +
              Math.cos(angle) * radius +
              "px," +
              Math.sin(angle) * radius +
              "px) scale(.15)",
            opacity: 0,
          },
        ],
        { duration: particleDuration, easing: "ease-out" },
      ).onfinish = () => particle.remove();
    }
    const toast = document.createElement("div");
    toast.className =
      "material-notification rarity-" + item.rarity.toLowerCase();
    toast.setAttribute("role", "status");
    toast.textContent = "+" + quantity + " " + item.name;
    $("#material-found").append(toast);
    const visibleFor = notificationVisibilityMs[item.rarity] ?? 3000;
    window.setTimeout(() => {
      const fade = toast.animate(
        [
          { opacity: 1, transform: "translateY(0)" },
          { opacity: 0, transform: "translateY(-3px)" },
        ],
        { duration: notificationFadeMs, easing: "ease-out", fill: "forwards" },
      );
      fade.onfinish = () => toast.remove();
    }, visibleFor);
    if (item.rarity === "Legendary") legendaryDiscovery();
    else if (item.rarity === "Epic") epicDiscovery();
    else discovery(rarityIndex);
  }
  function drop(d, fresh) {
    const el = document.createElement("button");
    el.className = "treasure";
    el.innerHTML = icon(d.item);
    el.ariaLabel = "Collect " + relics[d.item][0];
    el.style.left = d.x + "%";
    el.style.top = d.y + "%";
    main.append(el);
    if (fresh)
      el.animate(
        [
          {
            transform:
              "translate(" +
              (50 - d.x) +
              "cqw," +
              (50 - d.y) +
              "dvh) rotate(-150deg)",
          },
          { transform: "translateY(0)", offset: 0.73 },
          { transform: "translateY(-14px)", offset: 0.85 },
          { transform: "translateY(0)" },
        ],
        { duration: 940, easing: "ease-in" },
      );
    el.onclick = () => {
      if (!claim(p, d.id)) return;
      el.remove();
      yard.batch();
      unlock();
      discovery(Math.floor(d.item / 6));
      const t = $("#found");
      t.textContent = tiers[Math.floor(d.item / 6)] + " · " + relics[d.item][0];
      t.animate(
        [{ opacity: 1 }, { opacity: 1, offset: 0.7 }, { opacity: 0 }],
        2400,
      );
    };
  }
  p.drops.forEach((d) => drop(d, false));
  document.addEventListener("oak-credit", (e) => {
    discovery(4);
    const v = e.detail.project(camera),
      rect = main.getBoundingClientRect(),
      wallet = $("#wallet").getBoundingClientRect();
    const credit = document.createElement("span");
    credit.className = "oak-credit";
    credit.textContent = "+1";
    credit.style.left = (rect.width * (1 + v.x)) / 2 + "px";
    credit.style.top = (rect.height * (1 - v.y)) / 2 + "px";
    main.append(credit);
    credit.animate(
      [
        { transform: "translateY(0)", opacity: 1 },
        { transform: "translateY(-28px)", opacity: 0 },
      ],
      850,
    ).onfinish = () => credit.remove();
    for (let i = 0; i < 7; i++) {
      const el = document.createElement("i");
      el.className = "spark";
      main.append(el);
      const x = (rect.width * (1 + v.x)) / 2,
        y = (rect.height * (1 - v.y)) / 2;
      const move = (a, b) => "translate(" + a + "px," + b + "px)";
      el.animate(
        [
          { transform: move(x, y) },
          {
            transform: move(
              x + Math.random() * 84 - 42,
              y - 65 - Math.random() * 48,
            ),
            offset: 0.32,
          },
          {
            transform: move(
              wallet.left - rect.left + wallet.width / 2,
              wallet.top - rect.top + 16,
            ),
            opacity: 0,
          },
        ],
        { duration: 750 + i * 19, easing: "ease-out" },
      ).onfinish = () => el.remove();
    }
  });
  function reveal(kind, origin, sourceLogId) {
    if (kind >= 0 && kind < speciesLootTables.length) {
      const stats = effective(p);
      const globalLuck = p.testLootLuck ?? stats.luck;
      const speciesLuck =
        stats.bonus.speciesLuck[kind] + (p.testSpeciesLuck?.[kind] ?? 0);
      const result = resolveMaterialLog(
        p,
        kind,
        sourceLogId,
        globalLuck,
        speciesLuck,
        lootRandom,
      );
      if (!result?.duplicate) {
        const rewards = result?.rewards ?? [];
        rewards.forEach((reward, index) =>
          showMaterial(reward.itemId, reward.quantity, origin, index, rewards.length),
        );
      }
    }
    const item = find(kind);
    if (item == null) return p.materialRoll;
    const id = ++p.serial,
      d = {
        id,
        item,
        x: id % 2 ? 7 + Math.random() * 14 : 69 + Math.random() * 14,
        y: 75 + Math.random() * 14,
      };
    p.drops.push(d);
    drop(d, true);
    discovery(Math.floor(item / 6));
    return p.materialRoll;
  }
  return {
    reveal,
    forceMaterial(itemId, quantity = 1, offsetIndex = 0, batchSize = 1) {
      p.devLootSerial = (p.devLootSerial ?? 0) + 1;
      const sourceLogId = "developer-" + p.devLootSerial;
      if (!grantMaterial(p, itemId, quantity, sourceLogId)) return false;
      showMaterial(itemId, quantity, undefined, offsetIndex, batchSize);
      return true;
    },
  };
}
