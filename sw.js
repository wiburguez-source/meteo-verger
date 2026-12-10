// Garde l'appli sur le téléphone pour qu'elle s'ouvre même sans réseau (fiches de taille comprises).
// La météo et la recherche de commune viennent toujours d'Internet.
// À CHAQUE PUBLICATION : changer le nom du cache, sinon index.html et especes.json peuvent se mélanger.
const CACHE = "verger-v1-2-0";
const SHELL = ["./", "./index.html", "./especes.json", "./manifest.json", "./icon-192.png", "./icon-512.png", "./icon-maskable-512.png", "./apple-touch-icon.png",
  "./fonts/atkinson-hyperlegible-latin-400-normal.woff2", "./fonts/atkinson-hyperlegible-latin-700-normal.woff2", "./fonts/bricolage-grotesque-latin-800-normal.woff2"];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE)
    .then(c => c.addAll(SHELL))
    .then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k.startsWith("verger-") && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  // Fichiers de l'appli : d'abord Internet (pour les mises à jour), mais pas plus de 2,5 s,
  // sinon la copie gardée. Un réseau à moitié mort au fond du jardin ne doit pas laisser un écran blanc.
  if (req.mode === "navigate" || url.origin === location.origin) {
    const chemin = req.mode === "navigate" ? "./index.html" : req;
    const fromNet = fetch(req).then(res => {
      if (res && res.ok && res.status === 200 && res.type === "basic") { const copy = res.clone(); caches.open(CACHE).then(c => c.put(chemin, copy)); }
      return res;
    });
    const secours = () => caches.match(chemin, { ignoreSearch: true }).then(r => r || caches.match("./index.html"));
    e.respondWith(Promise.race([
      fromNet.catch(() => secours()),
      new Promise(r => setTimeout(() => r(secours().then(c => c || fromNet)), 2500))
    ]).then(r => r || fromNet));
    return;
  }
  // Météo et communes : directement par Internet
});
