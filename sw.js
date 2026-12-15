// Keeps a copy of the exam on this device so it still loads in airplane mode.
// Network first: whenever the device is online it gets the newest files (and refreshes the copy);
// only when offline does it use the saved copy.
const CACHE = "qls-exam-v3";
const CORE = ["day1.html", "day2.html", "index.html", "style.css", "app.js", "config.js", "data.js", "ooh.js", "calc.js", "questions.js", "questions-day2.js", "lang.js", "terms.js"];
self.addEventListener("install", (e) => { e.waitUntil(caches.open(CACHE).then((c) => c.addAll(CORE)).catch(() => {}).then(() => self.skipWaiting())); });
self.addEventListener("activate", (e) => { e.waitUntil(self.clients.claim()); });
self.addEventListener("fetch", (e) => {
  const r = e.request;
  if (r.method !== "GET" || new URL(r.url).origin !== location.origin) return;
  e.respondWith(fetch(r).then((res) => { if (res.ok) { const cp = res.clone(); caches.open(CACHE).then((c) => c.put(r, cp)); } return res; })
    .catch(() => caches.match(r, { ignoreSearch: true }).then((m) => m || caches.match(new URL(r.url).pathname.split("/").pop() || "index.html", { ignoreSearch: true }))));
});
