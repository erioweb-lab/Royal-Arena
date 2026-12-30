const CACHE = 'royal-arena-v919';
/* v449: 점진 캐싱 — install은 셸만, 전체 자산은 activate 이후 백그라운드 프리페치 */
const GFONTS=['https://fonts.googleapis.com/css2?family=Hahmlet:wght@600;800&family=Song+Myung&family=Black+Han+Sans&family=Jua&family=Noto+Sans+KR:wght@500;700;900&display=swap'];
const SHELL = ['./', 'index.html','debug-viewport.html', 'manifest.json', 'version.json', 'icon-192.png', 'icon-512.png', 'maskable-512.png',
  'js/g1a-art-assets.js','js/g1b-art-assets.js','js/g1c-art-assets.js','js/g2-sprite-assets.js','js/g3-frame-assets.js','js/g4-ux-data.js',
  'js/g5-core.js','js/g6-battle.js','js/g7-ui-systems.js','js/g8-boot.js','js/g9-wide.js','js/g10-techtree.js','js/g11-camera.js',
  'js/g12-camera-ui.js','js/g13-map-themes.js','js/g14-boss-attacks.js','js/g15-map-terrain.js','js/g16-relics.js','js/g17-fun.js',
  'js/g18-tension.js','js/g19-deck.js','js/g12-skills-v608.js','assets/camera.css','qa-driver.js'];
const ASSETS = [];
SHELL.push('js/g19-deck.js');
SHELL.push('js/g40-hof-art.js','js/g41-glyph-guard.js','js/g42-title-unify.js','js/g43-elem-affinity.js','js/g44-banner-fit.js','js/g45-card-info.js','js/g46-spell-aura.js','js/g47-lab-art.js','js/g48-unlock-clamp.js','js/g49-title-frame.js','js/g50-progress-repair.js');
SHELL.push('js/g21-mapprof.js','js/g22-skill-feedback.js','js/g23-diff-select.js','js/g24-bridge-top.js','js/g25-map-theme-sync.js','js/g26-map-traits.js','js/g27-boss-elements.js','js/g28-terrain-diff.js','js/g29-boss-phase2.js','js/g30-terrain-destruct.js','js/g31-terrain-capture.js','js/g32-weather.js','js/g33-evolve.js');
SHELL.push('js/g51-lab-still-v862.js');
SHELL.push('js/g52-lab-noflicker-v864.js');
SHELL.push('js/g53-lab-scrolllock-v867.js');
SHELL.push('js/g54-weather-v868.js',
  'js/g56-lab-scroll-v902.js?v=902','js/g57-profile-ui-v903.js?v=903','js/g58-howto-fs-v906.js?v=919',
  'js/g59-layout-guard-v909.js?v=909',
  
  );
self.addEventListener('install', e => {
  e.waitUntil((async () => {
    try {
      const c = await caches.open(CACHE);
      await Promise.allSettled(SHELL.concat(GFONTS).map(u => c.add(u)));
    } catch(_) {}
    self.skipWaiting();
  })());
});
self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    await self.clients.claim();
    try {
      const ks = await caches.keys();
      await Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)));
    } catch(_) {}
  })());
});
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  let url; try { url = new URL(req.url); } catch(_) { return; }
  const isNav = req.mode === 'navigate' || /index\.html$/.test(url.pathname) || url.pathname.endsWith('/');
  /* v713: 코드(HTML/JS/CSS/version.json)는 네트워크 우선 — cache-first 고정 사고 방지 */
  const isCode = isNav || /\.(?:js|css)$/i.test(url.pathname) || /version\.json$/i.test(url.pathname);
  if (isCode) {
    e.respondWith(fetch(new Request(req, {cache:'no-store'})).then(res => {
      try { const cp = res.clone(); caches.open(CACHE).then(c => c.put(req, cp)); } catch(_) {}
      return res;
    }).catch(() => caches.match(req).then(r => r || caches.match('./index.html')).then(r => r || fetch(req))));
    return;
  }
  e.respondWith(caches.match(req).then(hit => { const net = fetch(req).then(res => { try { const cp = res.clone(); caches.open(CACHE).then(c => c.put(req, cp)); } catch(_) {} return res; }).catch(() => hit); return hit || net; }));
});
