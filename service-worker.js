const CACHE = "elempi-wood-splitting-asmr-static-v0.54-asmr-feel-fe44ba8";
const SHELL = [
  "/",
  "/manifest.webmanifest",
  "/icon.svg",
  "/service-worker.js",
  "/asmr.css",
  "/game.js",
  "/asmr-config.js",
  "/profile.js",
  "/feedback.js",
  "/stack-capacity.js",
  "/cracks.js",
  "/strike.js",
  "/progression.js",
  "/balance.js",
  "/economy.js",
  "/extras.js",
  "/journal.js",
  "/merchant.js",
  "/market.js",
  "/weather.js",
  "/pile.js",
  "/rack.js",
  "/sound.js",
  "/split.js",
  "/stock.js",
  "/wood.js",
  "/axe.js",
  "/physics.js",
  "/items.js",
  "/shed.png",
  "/forest.png",
  "/wood.png",
  "/axe.png",
  "/axe-hatchet.png",
  "/axe-maul.png",
  "/axe-felling.png",
  "/axe-bearded.png",
  "/axe-doublebit.png",
  "/axe-wedge.png",
  "/axe-inferno.png",
  "/axe-thunder.png",
  "/axe-storm.png",
  "/axe-frost.png",
  "/axe-sunforged.png",
  "/axe-obsidian.png",
  "/axe-sylvan.png",
  "/axe-dev.png",
  "/axe-twinfang.png",
  "/lantern.png",
  "/empty.png",
  "/species.png",
  "/properties.png",
  "/lib/three.module.js",
  "/lib/three.core.js",
  "/lib/cannon-es.js",
  "/audio/wood_heavy_0.ogg",
  "/audio/wood_heavy_1.ogg",
  "/audio/wood_heavy_2.ogg",
  "/audio/wood_medium_0.ogg",
  "/audio/wood_medium_1.ogg",
  "/audio/wood_medium_2.ogg",
  "/audio/wood_light_0.ogg",
  "/audio/wood_light_1.ogg",
  "/audio/wood_light_2.ogg",
  "/audio/plank_stack_0.ogg",
  "/audio/plank_stack_1.ogg",
  "/audio/plank_stack_2.ogg",
  "/audio/floor_thud_0.ogg",
  "/audio/floor_thud_1.ogg",
  "/audio/floor_thud_2.ogg",
  "/audio/thunder_0.ogg",
  "/audio/thunder_1.ogg",
  "/audio/thunder_2.ogg",
  "/audio/thunder_3.ogg",
  "/audio/ice_0.ogg",
  "/audio/ice_1.ogg",
  "/audio/ice_2.ogg",
  "/stumps/birch-side.jpg",
  "/stumps/birch-top.jpg",
  "/stumps/moss-side.jpg",
  "/stumps/moss-top.jpg",
  "/stumps/ember-side.jpg",
  "/stumps/ember-top.jpg",
  "/stumps/frost-side.jpg",
  "/stumps/frost-top.jpg",
  "/stumps/granite-side.jpg",
  "/stumps/granite-top.jpg",
];
self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE).then((cache) => cache.addAll(SHELL)).then(() => self.skipWaiting()),
  );
});
self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((key) => key.startsWith("elempi-wood-splitting-asmr-") && key !== CACHE).map((key) => caches.delete(key))))
      .then(() => self.clients.claim()),
  );
});
self.addEventListener("fetch", (event) => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== "GET" || url.origin !== self.location.origin) return;
  event.respondWith(
    caches.match(request).then((cached) => {
      if (cached) return cached;
      return fetch(request).then((response) => {
        if (response.ok && url.pathname.startsWith("/")) {
          const copy = response.clone();
          caches.open(CACHE).then((cache) => cache.put(request, copy));
        }
        return response;
      });
    }),
  );
});
