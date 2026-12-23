import {
  initializeProgress,
  recordAchievements,
  migrateAchievements,
} from "./progression.js";
import { saveKey } from "./profile.js";
import { migrate } from "./economy.js";
import { initializeMarket } from "./market.js";
export function initializeLedger(player) {
  Object.assign(player, {
    version: 2,
    oak: 0,
    owned: [],
    equipped: {},
    cabinet: {},
    drops: [],
    serial: 0,
    inventory: { materials: {} },
    materialCollection: {},
    materialRoll: null,
    materialRollThrough: 0,
    originalLogSerial: 0,
  });
}
// One record per finished billet. Moving a piece updates that record in place.
export async function storage() {
  const key = saveKey;
  let db;
  try {
    db = await new Promise((ok, fail) => {
      const timer = setTimeout(() => fail(new Error("IndexedDB open timeout")), 2500);
      const open = indexedDB.open(key, 1);
      open.onupgradeneeded = () =>
        open.result.createObjectStore("pieces", { keyPath: "id" });
      open.onsuccess = () => {
        clearTimeout(timer);
        const conn = open.result;
        conn.onversionchange = () => {
          conn.close();
          if (db === conn) db = null;
        };
        ok(conn);
      };
      open.onerror = () => {
        clearTimeout(timer);
        fail(open.error);
      };
      open.onblocked = () => {
        clearTimeout(timer);
        fail(new Error("IndexedDB open blocked"));
      };
    });
  } catch (e) {
    console.warn("IndexedDB unavailable", e);
  }
  let records = [];
  if (db)
    try {
      records = await new Promise((ok, fail) => {
        const get = db.transaction("pieces").objectStore("pieces").getAll();
        get.onsuccess = () => ok(get.result);
        get.onerror = () => fail(get.error);
      });
    } catch {
      db = null;
    }
  try {
    const fallback = JSON.parse(localStorage.getItem(key) || "[]");
    if (fallback.length) {
      const revision = (rows) => rows.find((p) => p.id === -1)?.rev;
      // Versioned fallbacks are complete snapshots. Merging would resurrect sold pieces.
      if (revision(fallback) === undefined) {
        const merged = new Map(records.map((p) => [p.id, p]));
        for (const row of fallback)
          if (
            !merged.has(row.id) ||
            (row.archive && !merged.get(row.id).archive) ||
            row.order > merged.get(row.id).order
          )
            merged.set(row.id, row);
        records = [...merged.values()];
      } else if (revision(fallback) > (revision(records) ?? -1))
        records = fallback;
      records.sort((a, b) => a.id - b.id);
      if (db) {
        const serialized = JSON.stringify(fallback);
        await new Promise((ok, fail) => {
          const tx = db.transaction("pieces", "readwrite"),
            store = tx.objectStore("pieces");
          tx.oncomplete = ok;
          tx.onabort = () => fail(tx.error);
          const read = store.get(-1);
          read.onsuccess = () => {
            if ((read.result?.rev ?? -1) > (revision(records) ?? -1)) {
              tx.abort();
              return;
            }
            store.clear();
            for (const p of records) store.put(p);
          };
        });
        if (localStorage.getItem(key) === serialized)
          localStorage.removeItem(key);
      }
    }
  } catch (error) {
    document.querySelector("#save-error")?.showModal();
    throw error;
  }
  const existing = records.find((p) => p.id === -1);
  records = records.filter((p) => p.id > 0);
  const player = existing || migrate(records);
  const upgrade = player.version !== 2;
  if (upgrade) initializeLedger(player);
  const materialUpgrade =
    !player.inventory?.materials ||
    !player.materialCollection ||
    player.materialRoll === undefined ||
    player.materialRollThrough === undefined ||
    player.originalLogSerial === undefined;
  player.inventory ??= { materials: {} };
  player.inventory.materials ??= {};
  player.materialCollection ??= {};
  player.materialRoll ??= null;
  player.materialRollThrough ??= 0;
  player.originalLogSerial ??= 0;
  initializeProgress(player);
  const marketUpgrade = initializeMarket(player);
  player.stats ??= {
    logs: Array(7).fill(0),
    collected: Array(7).fill(0),
    strikes: 0,
    golden: 0,
    extraFat: 0,
    seconds: 0,
    prior: player.placed,
  };
  migrateAchievements(player);
  recordAchievements(player);
  let failed = false;
  // A single commit contains the event, changed pieces and account. Reject stale tabs.
  function batch(rows = [], deleted = []) {
    if (failed) return Promise.resolve(false);
    const unlocked = recordAchievements(player);
    const committed = () => {
      if (unlocked.length)
        document.dispatchEvent(
          new CustomEvent("achievements-earned", { detail: unlocked }),
        );
      return true;
    };
    const previous = player.rev++;
    const snapshot = structuredClone(player);
    document.dispatchEvent(new Event("ledger"));
    function fail() {
      failed = true;
      const warning = document.querySelector("#save-error");
      if (warning && !warning.open) {
        warning.oncancel = (e) => e.preventDefault();
        warning.showModal();
      }
      return false;
    }
    if (!db) {
      try {
        const disk = JSON.parse(localStorage.getItem(key) || "[]");
        if ((disk.find((p) => p.id === -1)?.rev || 0) !== previous)
          return Promise.resolve(fail());
        const map = new Map(records.map((p) => [p.id, p]));
        for (const row of rows) map.set(row.id, row);
        for (const id of deleted) map.delete(id);
        localStorage.setItem(key, JSON.stringify([snapshot, ...map.values()]));
        return Promise.resolve(committed());
      } catch {
        return Promise.resolve(fail());
      }
    }
    const changes = structuredClone(rows);
    return new Promise((resolve) => {
      try {
        const tx = db.transaction("pieces", "readwrite"),
          store = tx.objectStore("pieces");
        tx.oncomplete = () => resolve(committed());
        tx.onabort = () => resolve(fail());
        const read = store.get(-1);
        read.onsuccess = () => {
          if ((read.result?.rev || 0) !== previous) {
            tx.abort();
            return;
          }
          try {
            for (const row of changes) store.put(row);
            for (const id of deleted) store.delete(id);
            store.put(snapshot);
          } catch {
            tx.abort();
          }
        };
      } catch {
        resolve(fail());
      }
    });
  }
  if (upgrade) {
    const converted = records.filter((p) => p.kind === 6 && p.order);
    player.oak += converted.length;
    records = records.filter((p) => !(p.kind === 6 && p.order));

    if (converted.length || existing)
      await batch(
        records.filter((p) => p.archive),
        converted.map((p) => p.id),
      );
  }
  if ((marketUpgrade || materialUpgrade) && existing && !upgrade) await batch();
  async function wipe() {
    failed = true;
    try {
      localStorage.removeItem(key);
    } catch {}
    if (!db) return;
    await new Promise((resolve) => {
      const timer = setTimeout(resolve, 1000);
      try {
        const tx = db.transaction("pieces", "readwrite");
        tx.objectStore("pieces").clear();
        tx.oncomplete = tx.onabort = tx.onerror = () => {
          clearTimeout(timer);
          resolve();
        };
      } catch {
        clearTimeout(timer);
        resolve();
      }
    });
    try {
      db.close();
    } catch {}
    db = null;
  }
  return { records, batch, player, legacy: !existing, wipe };
}
