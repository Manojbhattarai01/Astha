<?php
/**
 * Service worker: makes the site and its games work offline once it has been opened
 * (or added to the home screen). Served from the site root so it controls every page.
 */
require __DIR__ . '/inc/app.php';

header('Content-Type: application/javascript; charset=utf-8');
header('Cache-Control: no-cache, no-store, must-revalidate');
header('Service-Worker-Allowed: ' . base_url());

$s = settings();
$base = base_url();
$AD_HOSTS = '/(googlesyndication|doubleclick|google-analytics|googletagmanager|googleadservices|adservice\.google|fundingchoicesmessages|adtrafficquality|googleads)/i';

// Core files every page needs.
$core = [$base, asset('assets/style.css'), asset('assets/app.js'), $base . 'manifest.php',
    $base . 'assets/icons/icon-192.png', $base . 'assets/icons/icon-512.png', $base . 'assets/icons/apple-touch-icon.png'];
if ($s['site']['logo']) {
    $core[] = $base . ltrim($s['site']['logo'], '/');
}

$pages = [];
$games = []; // one list of files per game, saved game by game
$external = [];
$budget = 30 * 1024 * 1024; // phones (iPhone especially) give each site limited space
$stamp = [filemtime(__FILE__), filemtime(APP_ROOT . '/inc/app.php'), filemtime(APP_ROOT . '/play.php'), filemtime(APP_ROOT . '/index.php'), filemtime(APP_ROOT . '/assets/app.js'), filemtime(APP_ROOT . '/assets/style.css')];

foreach (games_all() as $g) {
    if (empty($g['enabled'])) {
        continue;
    }
    $pages[] = game_url($g['slug']);
    $dir = GAMES_DIR . '/' . $g['slug'];
    if (!is_dir($dir)) {
        continue;
    }
    $entry = game_src($g);
    $list = [$entry];
    if (($t = thumb_url($g)) && !preg_match('#^https?://#', $t)) {
        $list[] = $t;
    }
    $size = 0;
    $it = new RecursiveIteratorIterator(new RecursiveDirectoryIterator($dir, FilesystemIterator::SKIP_DOTS));
    foreach ($it as $f) {
        $name = $f->getFilename();
        if (!$f->isFile() || $name[0] === '.' || preg_match('/^(cover|thumbnail)\.(png|jpe?g|webp)$/i', $name)) {
            continue;
        }
        $rel = substr(str_replace('\\', '/', $f->getPathname()), strlen(GAMES_DIR) + 1);
        $list[] = $base . 'games/' . implode('/', array_map('rawurlencode', explode('/', $rel)));
        $size += $f->getSize();
        $stamp[] = $f->getMTime();
        // Find fonts / libraries the game loads from other websites (CDNs) so they are saved too.
        if (preg_match('/\.(html?|js|mjs|css)$/i', $name) && $f->getSize() < 3 * 1024 * 1024) {
            preg_match_all('#https?://[a-z0-9.-]+\.[a-z]{2,}(?::\d+)?/[^\s"\'()<>\\\\`{}]*#i', (string) file_get_contents($f->getPathname()), $m);
            foreach ($m[0] as $u) {
                $u = rtrim($u, '.,;');
                $host = (string) parse_url($u, PHP_URL_HOST);
                $path = (string) parse_url($u, PHP_URL_PATH);
                if (preg_match($AD_HOSTS, $host) || str_contains($u, '$')) {
                    continue;
                }
                $isAsset = preg_match('/\.(js|mjs|css|woff2?|ttf|otf|png|jpe?g|gif|webp|svg|mp3|ogg|wav|m4a|json|wasm)$/i', $path)
                    || preg_match('/^(fonts\.googleapis\.com|cdn\.jsdelivr\.net|unpkg\.com|cdnjs\.cloudflare\.com|ajax\.googleapis\.com|code\.jquery\.com|cdn\.tailwindcss\.com|esm\.sh|cdn\.skypack\.dev)$/i', $host);
                if ($isAsset && count($external) < 150) {
                    $external[] = html_entity_decode($u, ENT_QUOTES);
                }
            }
        }
    }
    if ($size <= $budget) {
        $budget -= $size;
        $games[] = array_values(array_unique($list));
    } else {
        $games[] = [$entry]; // too big to save up front: saved the first time it is played
    }
}
foreach (pages_all() as $p) {
    if (!empty($p['enabled'])) {
        $pages[] = page_url($p['slug']);
    }
}

$version = substr(md5(json_encode([$core, $pages, $games, $external, $stamp])), 0, 12);
$cfg = json_encode([
    'version'  => $version,
    'base'     => $base,
    'core'     => array_values(array_unique($core)),
    'pages'    => array_values(array_unique($pages)),
    'games'    => $games,
    'external' => array_values(array_unique($external)),
    'name'     => $s['site']['name'],
], JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE);
?>
/* <?= e($s['site']['name']) ?> — offline support. Version <?= $version ?> */
const CFG = <?= $cfg ?>;
const PRE = 'bg-pre-' + CFG.version;
const RUN = 'bg-run';
const SKIP = /\/(admin\/|contact\.php|rate\.php|push-subscribe\.php|sw\.php|sitemap|robots)/;
const ADS = <?= $AD_HOSTS ?>;

// Safari refuses redirected responses for page loads, so store a clean copy.
async function clean(res) {
  if (!res || !res.redirected) return res;
  const body = await res.blob();
  return new Response(body, { status: res.status, statusText: res.statusText, headers: res.headers });
}

async function save(cache, url) {
  const external = !url.startsWith('/') && new URL(url).origin !== location.origin;
  const req = new Request(url, external ? { mode: 'no-cors' } : { cache: 'reload', credentials: 'same-origin' });
  const res = await fetch(req);
  if (!external && !res.ok) throw new Error(url + ' ' + res.status);
  await cache.put(url, await clean(res));
}

async function saveAll(urls) {
  const cache = await caches.open(PRE);
  // A few at a time: phones don't like dozens of parallel downloads.
  const queue = urls.slice();
  const worker = async () => { while (queue.length) { const u = queue.shift(); try { if (!(await cache.match(u))) await save(cache, u); } catch (e) {} } };
  await Promise.all([worker(), worker(), worker(), worker()]);
}

// Install quickly (site pages only) so the app — and notifications — work at once;
// the games are saved in the background right after (see saveGames).
self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(PRE);
    for (const u of CFG.core) { try { await save(cache, u); } catch (e) {} }
    await saveAll(CFG.pages);
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim());
  saveGames(); // the open page also asks for this ('save-all'), which keeps the worker awake
});

// Save every game for offline use. The previous version's copy is kept until this finishes.
let saving = null;
function saveGames() {
  if (!saving) {
    saving = (async () => {
      for (const files of CFG.games) await saveAll(files);
      await saveAll(CFG.external);
      for (const k of await caches.keys()) {
        if (k.startsWith('bg-pre-') && k !== PRE) await caches.delete(k);
      }
      for (const c of await self.clients.matchAll({ type: 'window' })) c.postMessage({ type: 'offline-ready' });
    })().finally(() => { saving = null; });
  }
  return saving;
}

self.addEventListener('message', (event) => {
  if (!event.data) return;
  if (event.data.type === 'save-all') event.waitUntil(saveGames());
  // Page asks: "save these now" (e.g. a game that was too big to save up front).
  if (event.data.type === 'save' && Array.isArray(event.data.urls)) {
    event.waitUntil(saveAll(event.data.urls).then(() => event.source && event.source.postMessage({ type: 'saved' })));
  }
});

// Look in every cache, also trying the other address style for game pages.
async function fromCache(req) {
  const opts = { ignoreVary: true };
  const url = new URL(req.url);
  url.hash = '';
  let hit = await caches.match(req, opts) || await caches.match(url.href, opts);
  if (hit) return hit;
  const g = url.searchParams.get('g') || (url.pathname.match(/\/game\/([a-z0-9-]+)\/?$/) || [])[1];
  if (g) {
    hit = await caches.match(CFG.base + 'game/' + g, opts) || await caches.match(CFG.base + 'play.php?g=' + g, opts);
    if (hit) return hit;
  }
  if (url.pathname.endsWith('/')) return caches.match(url.pathname.slice(0, -1), opts);
  return caches.match(url.pathname + '/', opts);
}

function offlinePage() {
  const html = `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Offline — ${CFG.name}</title>
<style>body{margin:0;min-height:100vh;display:grid;place-items:center;font-family:system-ui,sans-serif;background:#0e1020;color:#eef0ff;text-align:center;padding:20px}
a{display:inline-block;margin-top:16px;background:#f6b73c;color:#1b1400;padding:12px 22px;border-radius:999px;text-decoration:none;font-weight:700}</style></head>
<body><div><div style="font-size:64px">📴</div><h1>You're offline</h1><p>This page hasn't been saved on your device yet.<br>Your saved games still work.</p><a href="${CFG.base}">Back to games</a></div></body></html>`;
  return new Response(html, { headers: { 'Content-Type': 'text/html; charset=utf-8' } });
}

async function put(req, res) {
  try { (await caches.open(RUN)).put(req, res); } catch (e) {}
}

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);

  if (url.origin !== location.origin) {
    if (ADS.test(url.hostname)) return; // ads always come from the network
    // Fonts and libraries from other websites: saved copy first, so games work offline.
    event.respondWith((async () => {
      const hit = await caches.match(req, { ignoreVary: true }) || await caches.match(req.url, { ignoreVary: true });
      if (hit) return hit;
      try {
        const res = await fetch(req);
        if (res.ok || res.type === 'opaque') put(req, res.clone());
        return res;
      } catch (e) { return new Response('', { status: 504, statusText: 'Offline' }); }
    })());
    return;
  }
  if (SKIP.test(url.pathname)) return;

  // Website pages: newest version when online, saved copy when offline.
  if (req.mode === 'navigate' && req.destination !== 'iframe') {
    event.respondWith((async () => {
      try {
        const res = await clean(await fetch(req));
        if (res.ok) put(req, res.clone());
        return res;
      } catch (e) {
        return (await fromCache(req)) || offlinePage();
      }
    })());
    return;
  }

  // Game files (also the game inside the page), pictures, CSS, JS: saved copy first, refreshed in the background.
  event.respondWith((async () => {
    const hit = await fromCache(req);
    const net = fetch(req).then(async (res) => {
      res = await clean(res);
      if (res.ok) put(req, res.clone());
      return res;
    }).catch(() => null);
    if (hit) { event.waitUntil(net); return hit; }
    return (await net) || new Response('Offline', { status: 504, statusText: 'Offline' });
  })());
});

// Notifications sent from the admin panel.
self.addEventListener('push', (event) => {
  let msg = {};
  try { msg = event.data ? event.data.json() : {}; } catch (e) { msg = { body: event.data ? event.data.text() : '' }; }
  const opts = {
    body: msg.body || '',
    icon: msg.icon || CFG.base + 'assets/icons/icon-192.png',
    badge: msg.badge || CFG.base + 'assets/icons/icon-192.png',
    tag: msg.tag || 'bg-news',
    data: { url: msg.url || CFG.base },
  };
  if (msg.image) opts.image = msg.image;
  event.waitUntil(self.registration.showNotification(msg.title || CFG.name, opts));
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const target = new URL((event.notification.data && event.notification.data.url) || CFG.base, self.location.origin).href;
  event.waitUntil((async () => {
    const wins = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    for (const w of wins) {
      if (w.url === target && 'focus' in w) return w.focus();
    }
    for (const w of wins) {
      if ('navigate' in w && new URL(w.url).origin === self.location.origin) {
        try { await w.navigate(target); return w.focus(); } catch (e) {}
      }
    }
    return self.clients.openWindow(target);
  })());
});
