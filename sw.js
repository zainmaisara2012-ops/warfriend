const CACHE = "warfriend-v2";
const FILES = ["./", "./index.html", "./manifest.json", "./assets/config.json", "./assets/guns.json"];
self.addEventListener("install", function(e) {
  e.waitUntil(caches.open(CACHE).then(function(c) { return c.addAll(FILES).catch(function(){}); }));
});
self.addEventListener("activate", function(e) {
  e.waitUntil(caches.keys().then(function(keys) {
    return Promise.all(keys.map(function(k) { if (k !== CACHE) { return caches.delete(k); } }));
  }));
});
self.addEventListener("fetch", function(e) {
  e.respondWith(caches.match(e.request).then(function(r) { return r || fetch(e.request).catch(function(){ return r; }); }));
});
