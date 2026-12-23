import { market, woods } from "./balance.js";
import { coins, buyLogs, canRecover, recoverLog } from "./economy.js";
import {
  demandStatus,
  effectivePrice,
  logPrice,
  marketTimeRemaining,
  ordinary,
  quoteSale,
} from "./market.js";
import { effective } from "./progression.js";

const integer = new Intl.NumberFormat("en-US");
const decimal = new Intl.NumberFormat("en-US", { maximumFractionDigits: 2 });
const goldRate = (n) => decimal.format(n);

export function merchantInterface(yard) {
  const p = yard.player;
  let quantity = 1,
    busy = false,
    tab = "buy",
    sellKind = 0,
    sellCount = 1,
    review = null,
    notice = "";
  const quote = (rows) => quoteSale(p, rows, effective(p).raw.fortune).gold;
  function marketDetails(kind) {
    const { remaining, saturation } = demandStatus(p, kind);
    const rate = effectivePrice(p, kind, effective(p).raw.fortune);
    const percent = integer.format(saturation * 100) + "%";
    const max = market.demandLimits.at(-1) * 100;
    return `<dl class="merchant-prices">
      <dt>Purchase per raw log</dt><dd>${integer.format(logPrice(p, kind))} Gold</dd>
      <dt>Base sale per piece</dt><dd>${goldRate(market.saleTiers[kind][0])} Gold</dd>
      <dt>Current sale per piece (with Fortune)</dt><dd>${goldRate(rate)} Gold</dd>
      <dt>Normal demand left</dt><dd>${integer.format(remaining)} pieces</dd>
      <dt>Market saturation</dt><dd>${percent}</dd>
    </dl>
    <progress class="merchant-saturation" aria-label="${woods[kind].name} market saturation" aria-valuetext="${percent}" value="${Math.min(max, saturation * 100)}" max="${max}"></progress>`;
  }
  function countdown() {
    const minutes = Math.ceil(marketTimeRemaining(p) / 60_000);
    return `Market refresh in ${Math.floor(minutes / 60)}h ${minutes % 60}m`;
  }
  function marketChanged() {
    if (!review) return;
    review = null;
    notice = "Market prices refreshed. Review the current offer.";
  }
  function saleInventory() {
    return [...yard.inventory()]
      .filter(([kind]) => ordinary(kind))
      .sort(([a], [b]) => a - b);
  }
  function sellPanel() {
    const inventory = saleInventory();
    if (!inventory.length)
      return "<p>No firewood in storage. Transfer stacked wood into storage before selling.</p>";
    const kinds = new Map(inventory);
    if (!kinds.has(sellKind)) {
      sellKind = inventory[0][0];
      sellCount = 1;
    }
    const rows = kinds.get(sellKind);
    const all = inventory.flatMap(([, pieces]) => pieces);
    sellCount = Number.isInteger(sellCount)
      ? Math.min(rows.length, Math.max(1, sellCount))
      : 1;
    if (review) {
      const bySpecies = new Map();
      for (const piece of review.rows) {
        const kind = piece.kind ?? 0;
        bySpecies.set(kind, (bySpecies.get(kind) ?? 0) + 1);
      }
      return `<section class="merchant-item" aria-label="Sale review">
        <strong>Review sale</strong>
        ${[...bySpecies]
          .map(
            ([kind, count]) => `<div class="merchant-line">
          <strong>${woods[kind].name} · ${integer.format(count)} pieces</strong>
          ${marketDetails(kind)}
        </div>`,
          )
          .join("")}
        <strong data-sale-total>${integer.format(review.gold)} Gold to receive</strong>
        <div class="confirm-actions">
          <button data-cancel-sale ${busy ? "disabled" : ""}>Cancel</button>
          <button class="confirm-primary" data-confirm-sale ${busy ? "disabled" : ""}>Confirm sale</button>
        </div>
      </section>`;
    }
    return `<section class="merchant-item">
      <label class="merchant-species">Stored species
        <select data-sell-kind>
          ${inventory.map(([kind, pieces]) => `<option value="${kind}" ${kind === sellKind ? "selected" : ""}>${woods[kind].name} · ${integer.format(pieces.length)} pieces</option>`).join("")}
        </select>
      </label>
      ${marketDetails(sellKind)}
      <label class="merchant-species">Pieces to sell
        <input id="merchant-sale-quantity" type="number" inputmode="numeric" min="1" max="${rows.length}" step="1" value="${sellCount}" required>
      </label>
      <div class="merchant-actions merchant-sale-actions">
        <button data-review-sale="quantity">Sell quantity · ${integer.format(quote(rows.slice(0, sellCount)))} Gold</button>
        <button data-review-sale="species">Sell all ${woods[sellKind].name} · ${integer.format(quote(rows))} Gold</button>
        <button data-review-sale="all">Sell all ${integer.format(all.length)} pieces · ${integer.format(quote(all))} Gold</button>
      </div>
    </section>`;
  }
  function input(event, content, repaint) {
    if (tab !== "sell" || busy || review) return;
    if (event.type === "change" && event.target.matches("[data-sell-kind]")) {
      sellKind = +event.target.value;
      sellCount = 1;
      repaint();
    } else if (
      event.type === "input" &&
      event.target.id === "merchant-sale-quantity"
    ) {
      sellCount = event.target.valueAsNumber;
      const button = content.querySelector('[data-review-sale="quantity"]');
      const rows = yard.inventory().get(sellKind);
      button.disabled =
        !event.target.validity.valid || !(sellCount <= rows?.length);
      button.textContent = button.disabled
        ? "Enter a quantity to sell"
        : `Sell quantity · ${integer.format(quote(rows.slice(0, sellCount)))} Gold`;
    }
  }
  function buyPanel() {
    return `
      <div class="merchant-batches" aria-label="Purchase quantity">
        ${market.purchases.map((n) => `<button data-log-quantity="${n}" aria-pressed="${n === quantity}">${n} log${n === 1 ? "" : "s"}</button>`).join("")}
      </div>
      ${woods
        .map(({ name }, kind) => {
          const owned = p.raw[kind];
          const selected = p.wood === kind;
          const regular = ordinary(kind);
          if (!regular && !owned && !selected && p.work?.kind !== kind)
            return "";
          const unit = regular ? logPrice(p, kind) : 0;
          const total = unit * quantity;
          return `<section class="merchant-item">
          <div class="merchant-species"><strong>${name}</strong><span>${integer.format(owned)} owned</span></div>
          ${regular ? marketDetails(kind) : "<small>Rare logs found while loading ordinary wood</small>"}
          <div class="merchant-actions">
            ${regular ? `<button data-buy-log="${kind}" ${busy || coins(p) < total ? "disabled" : ""}>Buy ${quantity} · ${integer.format(total)} Gold</button>` : ""}
            <button data-select-log="${kind}" ${busy || selected || !owned ? "disabled" : ""}>${selected ? "Selected" : "Split this wood"}</button>
          </div>
        </section>`;
        })
        .join("")}
      ${
        canRecover(p, yard.records)
          ? `<button data-recover-log ${busy ? "disabled" : ""}>Request one free Spruce log</button>`
          : ""
      }`;
  }
  function render() {
    return `
      <section class="merchant-summary">
        <strong>${integer.format(coins(p))} Gold available</strong>
        <span data-market-countdown>${countdown()}</span>
        <button data-view-storage ${busy ? "disabled" : ""}>View Storage</button>
      </section>
      <div class="merchant-tabs" aria-label="Merchant sections">
        <button data-merchant-tab="buy" aria-pressed="${tab === "buy"}" ${busy ? "disabled" : ""}>Buy Logs</button>
        <button data-merchant-tab="sell" aria-pressed="${tab === "sell"}" ${busy ? "disabled" : ""}>Sell Firewood</button>
      </div>
      <p class="merchant-status" role="status" ${notice ? "" : "hidden"}>${notice}</p>
      ${tab === "sell" ? sellPanel() : buyPanel()}`;
  }
  async function act(button, repaint) {
    const {
      logQuantity,
      buyLog,
      selectLog,
      recoverLog: recover,
    } = button.dataset;
    if (busy) return;
    const { merchantTab, reviewSale, confirmSale, cancelSale } = button.dataset;
    if (merchantTab === "buy" || merchantTab === "sell") {
      tab = merchantTab;
      review = null;
      notice = "";
      repaint(true);
      return;
    }
    if (tab === "sell") {
      if (reviewSale) {
        const inventory = saleInventory();
        const selected = new Map(inventory).get(sellKind) ?? [];
        if (
          reviewSale === "quantity" &&
          (!Number.isInteger(sellCount) ||
            sellCount < 1 ||
            sellCount > selected.length)
        )
          return;
        const rows =
          reviewSale === "all"
            ? inventory.flatMap(([, pieces]) => pieces)
            : reviewSale === "species"
              ? selected
              : selected.slice(0, sellCount);
        if (!rows.length) return;
        review = { rows, gold: quote(rows) };
        notice = "";
      } else if (cancelSale != null) {
        review = null;
      } else if (confirmSale != null && review) {
        const { rows, gold } = review;
        busy = true;
        repaint();
        const ok = await yard.sell(rows, gold);
        busy = false;
        review = null;
        notice = ok
          ? `Sold ${integer.format(rows.length)} pieces for ${integer.format(gold)} Gold.`
          : "Sale could not be completed. Review the current offer.";
      } else return;
      repaint(true);
      return;
    }
    if (logQuantity != null) {
      quantity = +logQuantity;
      repaint();
      return;
    }
    const before = { raw: [...p.raw], spent: p.spent, wood: p.wood };
    if (buyLog != null) {
      if (!buyLogs(p, +buyLog, quantity)) return;
    } else if (selectLog != null) {
      if (!p.raw[+selectLog]) return;
      p.wood = +selectLog;
    } else if (recover != null) {
      if (!recoverLog(p, yard.records)) return;
    } else return;
    busy = true;
    repaint();
    if (!(await yard.batch())) Object.assign(p, before);
    busy = false;
    repaint();
  }
  function leave() {
    if (!busy) {
      review = null;
      notice = "";
    }
  }
  function openTab(next) {
    leave();
    if (!busy) tab = next;
  }
  return {
    render,
    act,
    input,
    leave,
    openTab,
    countdown,
    marketChanged,
    get tab() {
      return tab;
    },
    get busy() {
      return busy;
    },
  };
}
