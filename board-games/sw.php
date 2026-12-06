<?php
/**
 * Service worker: makes the site work offline once it has been opened (or added to the home screen).
 * Served from the site root so it controls every page.
 */
require __DIR__ . '/inc/app.php';

header('Content-Type: application/javascript; charset=utf-8');
header('Cache-Control: no-cache, no-store, must-revalidate');
header('Service-Worker-Allowed: ' . base_url());

$s = settings();
$base = base_url();

// Core files every page needs.
$core = [$base, asset('assets/style.css'), asset('assets/app.js'), $base . 'manifest.php',
    $base . 'assets/icons/icon-192.png', $base . 'assets/icons/icon-512.png', $base . 'assets/icons/apple-touch-icon.png'];
if ($s['site']['logo']) {
    $core[] = $base . ltrim($s['site']['logo'], '/');
}

// Every game page and info page.
$pages = [];
$files = [];
$budget = 40 * 1024 * 1024; // download at most ~40 MB of game files up front; bigger games are saved when first played
$stamp = [filemtime(__FILE__), filemtime(APP_ROOT . '/inc/app.php'), filemtime(APP_ROOT . '/play.php'), filemtime(APP_ROOT . '/index.php')];
// (Data files are not stamped: play counts change them on every visit. Pages are
// always fetched fresh when online, so edits still show up.)
foreach (games_all() as $g) {
    if (empty($g['enabled'])) {
        continue;
    }
    $pages[] = game_url($g['slug']);
    if ($t = thumb_url($g)) {
        if (!preg_match('#^https?://#', $t)) {
            $files[] = $t;
        }
    }
    $dir = GAMES_DIR . '/' . $g['slug'];
    if (!is_dir($dir)) {
        continue;
    }
    $list = [];
    $size = 0;
    $it = new RecursiveIteratorIterator(new RecursiveDirectoryIterator($dir, FilesystemIterator::SKIP_DOTS));
    foreach ($it as $f) {
        if (!$f->isFile() || str_starts_with($f->getFilename(), '.')) {
            continue;
        }
        $rel = substr(str_replace('\\', '/', $f->getPathname()), strlen(GAMES_DIR) + 1);
        $list[] = $base . 'games/' . implode('/', array_map('rawurlencode', explode('/', $rel)));
        $size += $f->getSize();
        $stamp[] = $f->getMTime();
    }
    if ($size <= $budget) {
        $budget -= $size;
        array_push($files, ...$list);
    }
}
foreach (pages_all() as $p) {
    if (!empty($p['enabled'])) {
        $pages[] = page_url($p['slug']);
    }
}

$version = substr(md5(json_encode([$core, $pages, $files, $stamp])), 0, 12);
$cfg = json_encode([
    'version' => $version,
    'base'    => $base,
    'core'    => array_values(array_unique($core)),
    'pages'   => array_values(array_unique($pages)),
    'files'   => array_values(array_unique($files)),
    'name'    => $s['site']['name'],
], JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE);
?>
/* <?= e($s['site']['name']) ?> — offline support. Version <?= $version ?> */
const CFG = <?= $cfg ?>;
const PRE = 'bg-pre-' + CFG.version;
const RUN = 'bg-run';
const SKIP = /\/(admin\/|contact\.php|sw\.php|sitemap|robots)/;

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(PRE);
    await cache.addAll(CFG.core);
    // Pages and game files: best effort, one failure must not stop the rest.
    await Promise.allSettled([...CFG.pages, ...CFG.files].map((u) => cache.add(new Request(u, { cache: 'reload' }))));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const first = !(await caches.keys()).some((k) => k.startsWith('bg-pre-') && k !== PRE);
    for (const k of await caches.keys()) {
      if (k.startsWith('bg-pre-') && k !== PRE) await caches.delete(k);
    }
    await self.clients.claim();
    if (first) {
      for (const c of await self.clients.matchAll({ type: 'window' })) c.postMessage({ type: 'offline-ready' });
    }
  })());
});

// Safari refuses redirected responses for page loads, so store a clean copy.
async function clean(res) {
  if (!res.redirected) return res;
  const body = await res.blob();
  return new Response(body, { status: res.status, statusText: res.statusText, headers: res.headers });
}

async function fromCache(req) {
  return (await caches.match(req, { ignoreVary: true })) || (await caches.match(req.url.split('#')[0], { ignoreVary: true }));
}

function offlinePage() {
  const html = `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Offline — ${CFG.name}</title>
<style>body{margin:0;min-height:100vh;display:grid;place-items:center;font-family:system-ui,sans-serif;background:#0e1020;color:#eef0ff;text-align:center;padding:20px}
a{display:inline-block;margin-top:16px;background:#f6b73c;color:#1b1400;padding:12px 22px;border-radius:999px;text-decoration:none;font-weight:700}</style></head>
<body><div><div style="font-size:64px">📴</div><h1>You're offline</h1><p>This page hasn't been saved on your device yet.<br>Your saved games still work.</p><a href="${CFG.base}">Back to games</a></div></body></html>`;
  return new Response(html, { headers: { 'Content-Type': 'text/html; charset=utf-8' } });
}

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);

  // Google Fonts: keep a copy so the site looks right offline.
  if (url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com') {
    event.respondWith((async () => {
      const hit = await caches.match(req);
      if (hit) return hit;
      try {
        const res = await fetch(req);
        (await caches.open(RUN)).put(req, res.clone());
        return res;
      } catch (e) { return new Response('', { status: 503 }); }
    })());
    return;
  }
  if (url.origin !== location.origin || SKIP.test(url.pathname)) return; // ads etc. go straight to the network

  // Website pages: newest version when online, saved copy when offline.
  if (req.mode === 'navigate' && req.destination === 'document') {
    event.respondWith((async () => {
      try {
        const res = await clean(await fetch(req));
        if (res.ok) (await caches.open(RUN)).put(req, res.clone());
        return res;
      } catch (e) {
        return (await fromCache(req)) || offlinePage();
      }
    })());
    return;
  }

  // Game files, pictures, CSS, JS: saved copy first (fast, works offline), refreshed in the background.
  event.respondWith((async () => {
    const hit = await fromCache(req);
    const net = fetch(req).then(async (res) => {
      if (res.ok && res.type === 'basic' && !res.redirected) (await caches.open(RUN)).put(req, res.clone());
      return res;
    }).catch(() => null);
    if (hit) { event.waitUntil(net); return hit; }
    return (await net) || new Response('', { status: 504, statusText: 'Offline' });
  })());
});
