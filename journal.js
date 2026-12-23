import { merchantInterface } from "./merchant.js";
import {
  achievementGroups,
  legacyAchievements,
  allocate,
  attributes,
  available,
  cost,
  effective,
  shedValue,
  shedPrice,
  stackingSpeed,
  rawStackingSpeed,
  axeValue,
} from "./progression.js";
const label = (k) => k[0].toUpperCase() + k.slice(1);
const value = (key, n) =>
  Number(n.toFixed(2)) +
  (["speed", "luck", "fortune"].includes(key) ? "%" : "");
const attributeEffect = {
  stamina: "Future challenge swings",
  luck: "Relative discovery chance",
  fortune: "Regular firewood sale value",
};
import {
  progression as config,
  estates,
  species,
  level,
  xpThreshold,
  ranks,
  balance as B,
  woods,
  rules,
  shedUpgrades,
  strikeMultiplier,
} from "./balance.js";
import { coins, choose, upgrade, upgradeShed } from "./economy.js";
const icon =
  '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4"><path d="M7 3h10v9l-5 4-5-4zM9 15l-2 6 5-2 5 2-2-6"/><path d="M12 6v6m-3-3h6"/></svg>';
const reward = (a, amount = a.bonus) => {
  if (a.attr === "mastery") {
    const name = species[a.kind]?.name ?? "wood";
    const tiers = a.bonus ? amount / a.bonus : 0;
    return (
      "+" +
      Number(amount.toFixed(2)) +
      "% damage against " +
      name +
      " · +" +
      Number((tiers * 5).toFixed(2)) +
      " Species Luck"
    );
  }
  const title = {
    power: "Power",
    powerPercent: "% Power",
    speed: "% Axe Speed",
    stackingSpeed: "% Stacking Speed",
    criticalDamage: "% Critical Damage",
    mastery: "% damage against " + (species[a.kind]?.name ?? ""),
    stamina: "Stamina",
    fortune: "Fortune",
    luck: "Luck",
  }[a.attr];
  return title
    ? "+" +
        Number(amount.toFixed(2)) +
        (title.startsWith("%") ? "" : " ") +
        title
    : "Journal milestone";
};
const countFormat = new Intl.NumberFormat("en-US", {
  maximumFractionDigits: 3,
});
const countText = (n) => countFormat.format(n);
function achievementCard(group) {
  const { name, tiers, count, requirement, oneTime } = group;
  const completed = tiers.filter((t) => t.earned);
  const next = tiers.find((t) => !t.earned);
  const target = next?.target ?? tiers.at(-1).target;
  const currentTier = completed.at(-1)?.tier;
  const status = oneTime
    ? next
      ? "Locked"
      : "Earned"
    : currentTier
      ? "Tier " + currentTier
      : "No tier earned";
  return `<details class="achievement-card" data-achievement="${group.id}">
    <summary>
      ${icon}
      <strong>${name}</strong><small>${status}</small>
      <span class="achievement-progress">${requirement} · ${countText(group.counter === "activeHours" ? Math.floor(count * 1000) / 1000 : count)} / ${countText(target)}</span>
      <progress aria-label="${name} progress" value="${Math.min(count, target)}" max="${target}"></progress>
      <span>${next ? "Next reward · " + reward(next) : "Complete"}</span>
      <span>Earned · ${completed.length ? reward(completed[0], completed.length * completed[0].bonus) : "—"}</span>
    </summary>
    <ol>${tiers.map((t) => `<li class="${t.earned ? "earned" : ""}"><b>${t.tier || "Milestone"}</b> <span>${countText(t.target)} · ${reward(t)}</span><small>${t.earned ? "Earned" : "Upcoming"}</small></li>`).join("")}</ol>
  </details>`;
}
const $ = (s) => document.querySelector(s);
export function journal(yard, pause, openStorage, visitSales) {
  const p = yard.player,
    book = $("#book"),
    content = $("#entries");
  let page = 0,
    viewingStorage = false;
  const merchant = merchantInterface(yard);
  const notice = $("#achievement-notice"),
    queue = [];
  function showNext() {
    if (document.querySelector("dialog[open]")) {
      notice.hidden = true;
      return;
    }
    const next = queue.shift();
    notice.hidden = !next;
    if (!next) return;
    notice.textContent = next.name + " · " + reward(next);
    setTimeout(showNext, config.achievementNoticeMs);
  }
  document.addEventListener("achievements-earned", (e) => {
    queue.push(...e.detail);
    if (notice.hidden) showNext();
  });
  document.addEventListener(
    "close",
    () => {
      if (notice.hidden && queue.length) showNext();
    },
    true,
  );
  function property() {
    document.body.dataset.home = p.home;
    document.body.style.setProperty("--panel", [0, 0, 50, 100][p.home] + "%");
  }
  property();
  function render() {
    const l = level(p.xp);
    $("#rank").textContent =
      "Level " + l + " · " + ranks[Math.min(l - 1, ranks.length - 1)];
    $("#wealth").textContent =
      p.xp.toLocaleString("en-US") +
      " EXP   /   " +
      coins(p).toLocaleString("en-US") +
      " Gold";
    $("#folio").innerHTML = [
      "Record",
      "Axe",
      "Merchant",
      "Homes",
      "Shed Upgrades",
      "Achievements",
    ]
      .map(
        (name, i) =>
          `<button data-page="${i}" aria-pressed="${page === i}">${name}</button>`,
      )
      .join("");
    const line = (n, v) =>
      `<div class="entry"><span>${n}</span><b>${v}</b></div>`;
    if (!page) {
      const stats = p.stats,
        sum = (xs) => xs.reduce((a, b) => a + b, 0),
        t = Math.floor(stats.activeSeconds ?? 0);
      const current = effective(p);
      const effectiveRows = [
        ["Axe Power", value("power", current.power)],
        ["Axe Speed", value("speed", current.speed)],
        [
          "Critical Damage",
          value(
            "speed",
            strikeMultiplier("critical", current.bonus.criticalDamage) * 100,
          ),
        ],
        ["Stacking Speed", value("speed", stackingSpeed(p, current))],
        ["Stamina", value("stamina", current.stamina)],
        ["Luck", value("luck", current.luck)],
        ["Fortune", value("fortune", current.fortune)],
      ];
      const shedRows = [
        ["Stack Capacity", shedValue(p, "stack") + " pieces"],
        ["Ground Capacity", shedValue(p, "ground") + " pieces"],
        ["Stacking Efficiency", shedValue(p, "efficiency") + " per tap"],
      ];
      content.innerHTML =
        "<h3>Current Attributes</h3>" +
        effectiveRows.map((r) => line(...r)).join("") +
        "<h3>Shed Attributes</h3>" +
        shedRows.map((r) => line(...r)).join("") +
        "<h3>Lifetime Statistics</h3><h3>" +
        (xpThreshold(l + 1) - p.xp).toLocaleString("en-US") +
        " EXP to level " +
        (l + 1) +
        "</h3>" +
        [
          ["Successful splits", p.splits],
          ["Finished pieces", p.pieces],
          ["Logs processed", sum(stats.logs)],
          ["Pieces collected", stats.prior + sum(stats.collected)],
          ["Axe strikes", stats.strikes],
          ["Valid strikes tracked", stats.validStrikes ?? 0],
          ["Critical hits tracked", stats.criticalHits ?? 0],
          ["Golden Oak discoveries", stats.golden],
          ["Extra Fat discoveries", stats.extraFat],
          [
            "Active time",
            Math.floor(t / 3600) +
              "h " +
              (Math.floor(t / 60) % 60) +
              "m " +
              (t % 60) +
              "s",
          ],
          ["Pieces stacked", p.placed],
          ["Walls completed", p.walls],
          ["Sales", p.sold],
          ["Gold earned", Math.floor(p.earned + 1e-8)],
          ["Gold spent", p.spent],
        ]
          .map((r) => line(...r))
          .join("") +
        "<h3>Logs processed · Pieces collected</h3>" +
        woods
          .map((w, i) =>
            line(w.name, stats.logs[i] + " · " + stats.collected[i]),
          )
          .join("") +
        "<p>Earn " +
        B.xp[0] +
        " EXP per split, " +
        B.xp[1] +
        " per placement and " +
        B.xp[2] +
        " per full stack. The first " +
        rules.splitCap +
        " splits and " +
        rules.pieceCap +
        " pieces per round qualify. Sell stored wood for Gold.</p>";
      return;
    }
    if (page === 5) {
      const groups = achievementGroups(p);
      const tiers = groups.flatMap((g) => g.tiers);
      const legacy = legacyAchievements(p);
      const totals = new Map();
      for (const a of legacy)
        totals.set(a.attr, (totals.get(a.attr) ?? 0) + a.bonus);
      content.innerHTML = `<h3 id="achievement-total">${tiers.filter((t) => t.earned).length} / ${tiers.length} tiers completed</h3>
        ${groups
          .filter((g) => !g.oneTime && g.kind == null)
          .map(achievementCard)
          .join("")}
        <h3>Species Mastery</h3><p class="mastery-luck-note">Every earned mastery tier also adds +5 Species Luck for that wood. It increases material discovery chance without changing mastery damage.</p>${groups
          .filter((g) => g.kind != null)
          .map(achievementCard)
          .join("")}
        <h3>One-time achievements</h3>${groups
          .filter((g) => g.oneTime)
          .map(achievementCard)
          .join("")}
        ${totals.size ? `<p>Retained legacy rewards · ${[...totals].map(([attr, n]) => reward({ attr }, n)).join(" · ")}</p>` : ""}`;
      return;
    }
    if (page === 4) {
      const stats = effective(p);
      content.innerHTML = Object.entries(shedUpgrades)
        .map(([key, item]) => {
          const rank = p.shed[key],
            current = shedValue(p, key),
            price = shedPrice(p, key);
          return `<section class="entry item">
          <span><strong>${item.name} · Lv. ${rank + 1}</strong>
          <em>${key === "speed" ? current + "%" : current + " " + item.unit}${Number.isFinite(price) ? " → " + shedValue(p, key, rank + 1) + (key === "speed" ? "%" : " " + item.unit) : " · Maximum"}</em>
          ${key === "speed" ? `<em>+${stats.bonus.stackingSpeed} raw from achievements · ${rawStackingSpeed(p, stats)} raw · ${value("speed", stackingSpeed(p, stats))} effective</em>` : ""}</span>
          ${Number.isFinite(price) ? `<button data-shed="${key}" data-rank="${rank}" ${coins(p) < price ? "disabled" : ""}>${price.toLocaleString("en-US")} Gold</button>` : ""}
        </section>`;
        })
        .join("");
      return;
    }
    if (page === 1) {
      const stats = effective(p);
      const points = available(p);
      const gold = coins(p);
      const allocateButton = (key) =>
        `<button data-skill="${key}" aria-label="Assign one point to ${label(key)}" ${points < 1 ? "disabled" : ""}>+1 point</button>`;
      const axeAttributes = ["power", "speed"]
        .map((key) => {
          const current = stats.axe[key];
          const rank = p.upgrades[key];
          const step = axeValue(key, rank + 1) - axeValue(key, rank);
          const price = cost(key, rank);
          const hasUpgrade = Number.isFinite(price);
          return `<section class="axe-stat" data-axe-stat="${key}">
          <h4>Axe ${label(key)} · Lv. ${rank + 1}</h4>
          <div class="axe-upgrade">
            <dl>
              <dt>Current axe</dt><dd data-current>${value(key, current)}</dd>
              ${
                hasUpgrade
                  ? `<dt>Next axe</dt><dd data-next>${value(key, current + step)}</dd>
              <dt>Improvement</dt><dd data-improvement>+${value(key, step)}</dd>`
                  : ""
              }
            </dl>
            ${hasUpgrade ? `<button data-upgrade="${key}" data-rank="${rank}" aria-label="Upgrade axe ${label(key)} for ${price} Gold" ${gold < price ? "disabled" : ""}>${price.toLocaleString("en-US")} Gold</button>` : "<small>Price exceeds Gold range</small>"}
          </div>
          <dl class="axe-breakdown">
            <dt>Achievement bonus</dt><dd data-achievement-bonus>+${value(key, key === "speed" ? stats.bonus.speed : stats.power - current)}${key === "power" && stats.bonus.powerPercent ? " (" + countText(stats.bonus.powerPercent) + "% of axe plus flat rewards)" : ""}</dd>
            ${key === "speed" ? `<dt>Raw Speed</dt><dd data-raw>${value(key, stats.raw.speed)}</dd>` : ""}
            <dt>Total effective ${label(key)}</dt><dd data-effective>${value(key, stats[key])}</dd>
          </dl>

        </section>`;
        })
        .join("");
      const playerAttributes = attributes
        .map((key) => {
          const { base, point } = config[key];
          return `<section class="axe-stat" data-axe-stat="${key}">
          <h4>Player ${label(key)}</h4>
          <dl class="axe-breakdown">
            <dt>Base</dt><dd>${value(key, base)}</dd>
            <dt>Player bonus</dt><dd data-player-bonus>+${value(key, p.skills[key] * point)}</dd>
            <dt>Achievement bonus</dt><dd data-achievement-bonus>+${value(key, stats.bonus[key])}</dd>
            ${key === "fortune" ? `<dt>Raw Fortune</dt><dd data-raw>${value(key, stats.raw.fortune)}</dd>` : ""}
            <dt>${key === "fortune" ? "Effective" : "Total"} ${label(key)}</dt><dd data-effective>${value(key, stats[key])}</dd>
          </dl>
          <div class="axe-allocation"><span>${attributeEffect[key]} · +${value(key, point)} ${key === "fortune" ? "raw " : ""}per point</span>${allocateButton(key)}</div>
        </section>`;
        })
        .join("");
      content.innerHTML = `<p class="axe-points"><strong>${points} player attribute ${points === 1 ? "point" : "points"} available</strong></p>
        ${axeAttributes}${playerAttributes}`;
      return;
    }
    if (page === 2) {
      if (merchant.tab === "sell") visitSales();
      content.innerHTML = merchant.render();
      return;
    }
    content.innerHTML =
      "<p>Larger walls hold more wood. Capacity changes when the next wall starts.</p>" +
      estates
        .map((item, i) => {
          const owned = p.estates.includes(i),
            cost = B.estates[i];
          const desc =
            Math.round(100 * (item.span / estates[0].span) ** 2) +
            "% wall area";
          const text =
            p.home === i
              ? "Selected"
              : owned
                ? "Select"
                : cost.toLocaleString("en-US") + " Gold";
          const img = `<i style="background-image:url(${i ? "properties" : "shed"}.png);background-size:${i ? 300 : 100}% auto;background-position:${i ? (i - 1) * 50 : 0}% 14%"></i>`;
          return `<div class="entry item">${img}<span><strong>${item.name}</strong><em>${desc}</em></span><button data-type="estates" data-index="${i}" ${p.home === i || (!owned && cost > coins(p)) ? "disabled" : ""}>${text}</button></div>`;
        })
        .join("");
  }
  function open() {
    pause(true);
    syncMarket();
    render();
    content.scrollTop = 0;
    book.showModal();
  }
  $("#journal").onclick = open;
  function openMerchant(tab) {
    merchant.openTab(tab);
    page = 2;
    open();
  }
  $("#empty-logs").onclick = () => openMerchant("buy");
  function syncMarket() {
    const changed = yard.refreshDemand();
    if (!book.open || page !== 2) return;
    if (changed) {
      merchant.marketChanged();
      render();
    } else {
      const countdown = content.querySelector("[data-market-countdown]");
      if (countdown) {
        const text = merchant.countdown();
        if (countdown.textContent !== text) countdown.textContent = text;
      }
    }
  }
  setInterval(syncMarket, 1000);
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) syncMarket();
  });
  book.onclose = () => {
    merchant.leave();
    if (viewingStorage) {
      viewingStorage = false;
      openStorage();
    } else pause(false);
  };
  function merchantInput(event) {
    if (page === 2) merchant.input(event, content, render);
  }
  content.addEventListener("input", merchantInput);
  content.addEventListener("change", merchantInput);
  book.oncancel = (e) => {
    if (page === 2 && merchant.busy) e.preventDefault();
  };
  $("#close-book").onclick = () => {
    if (page !== 2 || !merchant.busy) book.close();
  };
  book.onclick = (e) => {
    const d = e.target.dataset;
    if (page === 2) {
      if (merchant.busy) return;
      if (d.viewStorage != null) {
        viewingStorage = true;
        book.close();
        return;
      }
      syncMarket();
      merchant.act(e.target, (scrollToTop) => {
        if (page === 2) {
          render();
          if (scrollToTop) content.scrollTop = 0;
        }
      });
    }
    if (d.page != null) {
      if (page === 2 && +d.page !== 2) merchant.leave();
      page = +d.page;
      syncMarket();
      render();
      content.scrollTop = 0;
    }
    if (
      (d.shed && upgradeShed(p, d.shed, +d.rank)) ||
      (d.type && choose(p, d.type, +d.index)) ||
      (d.upgrade && upgrade(p, d.upgrade, +d.rank)) ||
      (d.skill && allocate(p, d.skill))
    ) {
      if (d.shed) yard.applyShedUpgrade(d.shed);
      yard.batch();
      property();
      render();
    }
  };
  return { openMerchant };
}
