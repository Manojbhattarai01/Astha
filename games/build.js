#!/usr/bin/env node
/*
 * Builds every game in ./src into a self-contained folder in ./dist/<slug>/
 * and a zip in ./dist/<slug>.zip
 *
 *   node build.js                         -> build all
 *   node build.js chess sudoku            -> build only these
 *   BASE_URL=https://games.example.com node build.js
 *        -> adds canonical URLs, og:url, sitemap.xml and robots sitemap line
 *           (each game is expected at BASE_URL/<slug>/)
 */
const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

const ROOT = __dirname;
const SRC = path.join(ROOT, 'src');
const SHARED = path.join(ROOT, '_shared');
const DIST = path.join(ROOT, 'dist');
const BASE = (process.env.BASE_URL || '').replace(/\/$/, '');

const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const read = p => fs.readFileSync(p, 'utf8');

const ICONS = {
  home: '<svg viewBox="0 0 24 24"><path d="M3 11l9-7 9 7"/><path d="M5 10v10h14V10"/></svg>',
  help: '<svg viewBox="0 0 24 24"><path d="M9.2 9a3 3 0 1 1 4.1 2.8c-.8.4-1.3 1.1-1.3 2V15"/><circle cx="12" cy="18.6" r=".6" fill="currentColor"/></svg>',
  sound: '<svg viewBox="0 0 24 24"><path d="M4 9v6h4l5 4V5L8 9H4z"/><path class="wave" d="M16 9a4 4 0 0 1 0 6M18.5 6.5a7.5 7.5 0 0 1 0 11"/><path class="x" d="M17 9l5 6M22 9l-5 6"/></svg>'
};

function build(slug) {
  const dir = path.join(SRC, slug);
  const meta = JSON.parse(read(path.join(dir, 'meta.json')));
  const logo = read(path.join(dir, 'logo.svg')).trim();
  const page = read(path.join(dir, 'page.html')).replace(/\{\{LOGO\}\}/g, logo);
  const info = read(path.join(dir, 'info.html'));
  const out = path.join(DIST, slug);
  fs.rmSync(out, { recursive: true, force: true });
  fs.mkdirSync(out, { recursive: true });

  const url = BASE ? `${BASE}/${slug}/` : '';
  const ld = [
    {
      '@context': 'https://schema.org',
      '@type': ['VideoGame', 'WebApplication'],
      name: meta.name,
      description: meta.description,
      genre: meta.genre,
      gamePlatform: ['Web browser', 'Mobile', 'Desktop'],
      applicationCategory: 'GameApplication',
      operatingSystem: 'Any',
      playMode: meta.playMode || ['SinglePlayer', 'MultiPlayer'],
      numberOfPlayers: { '@type': 'QuantitativeValue', minValue: 1, maxValue: meta.maxPlayers || 2 },
      inLanguage: 'en',
      isAccessibleForFree: true,
      offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
      ...(url ? { url, image: url + 'og-image.png' } : {})
    },
    {
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: meta.faq.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } }))
    }
  ];

  const faqHtml = '<h3>Frequently asked questions</h3>' + meta.faq.map(([q, a]) => `<details><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join('');

  const html = `<!DOCTYPE html>
<html lang="en" data-game="${slug}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${esc(meta.title)}</title>
<meta name="description" content="${esc(meta.description)}">
<meta name="keywords" content="${esc(meta.keywords)}">
<meta name="robots" content="index, follow, max-image-preview:large">
<meta name="theme-color" content="${meta.theme}">
<meta name="color-scheme" content="light">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-title" content="${esc(meta.name)}">
${url ? `<link rel="canonical" href="${url}">\n` : ''}<meta property="og:type" content="website">
<meta property="og:title" content="${esc(meta.title)}">
<meta property="og:description" content="${esc(meta.description)}">
<meta property="og:site_name" content="${esc(meta.name)}">
<meta property="og:image" content="${url}og-image.png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
${url ? `<meta property="og:url" content="${url}">\n` : ''}<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${esc(meta.title)}">
<meta name="twitter:description" content="${esc(meta.description)}">
<meta name="twitter:image" content="${url}og-image.png">
<link rel="icon" href="icon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="icon-192.png">
<link rel="manifest" href="manifest.webmanifest">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Fredoka:wght@400;500;600;700&display=swap" rel="stylesheet">
<link rel="stylesheet" href="core.css">
<link rel="stylesheet" href="game.css">
<style>:root{--accent:${meta.theme};--accent-dark:${meta.themeDark};--accent-soft:${meta.themeSoft};--bg:${meta.bg};--bg2:${meta.bg2};${meta.appW ? `--app-w:${meta.appW};` : ''}}</style>
<script type="application/ld+json">${JSON.stringify(ld)}</script>
</head>
<body>
<div class="app">
  <header class="topbar">
    <button class="icon-btn home-btn" id="btnHome" aria-label="Back to menu">${ICONS.home}</button>
    <div class="title" aria-hidden="true">${esc(meta.name)}</div>
    <button class="icon-btn help-btn" aria-label="How to play">${ICONS.help}</button>
    <button class="icon-btn sound-btn" aria-label="Toggle sound">${ICONS.sound}</button>
  </header>
  <main id="main">
${page}
  </main>
</div>
<article class="info" id="about">
  <h1>${esc(meta.h1)}</h1>
${info}
${faqHtml}
</article>
<footer class="footer">${esc(meta.name)} · Free to play · No sign-up · Works offline once loaded</footer>
<script src="core.js"></script>
${(meta.extraFiles || []).filter(f => f.endsWith('.js')).map(f => `<script src="${f}"></script>\n`).join('')}<script src="game.js"></script>
</body>
</html>
`;
  fs.writeFileSync(path.join(out, 'index.html'), html);
  fs.copyFileSync(path.join(SHARED, 'core.css'), path.join(out, 'core.css'));
  fs.copyFileSync(path.join(SHARED, 'core.js'), path.join(out, 'core.js'));
  fs.copyFileSync(path.join(dir, 'game.css'), path.join(out, 'game.css'));
  fs.copyFileSync(path.join(dir, 'game.js'), path.join(out, 'game.js'));
  for (const extra of meta.extraFiles || []) fs.copyFileSync(path.join(dir, extra), path.join(out, extra));

  // icon: logo on a rounded tile
  const inner = logo.replace(/^<svg[^>]*>/, '').replace(/<\/svg>\s*$/, '');
  const vb = (logo.match(/viewBox="([^"]+)"/) || [, '0 0 100 100'])[1];
  const icon = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><rect width="512" height="512" rx="112" fill="${meta.bg}"/><svg x="76" y="76" width="360" height="360" viewBox="${vb}">${inner}</svg></svg>`;
  fs.writeFileSync(path.join(out, 'icon.svg'), icon);

  const manifest = {
    name: meta.name, short_name: meta.short || meta.name, description: meta.description,
    start_url: './', scope: './', display: 'standalone', orientation: 'portrait',
    background_color: meta.bg, theme_color: meta.theme,
    icons: [
      { src: 'icon.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'any' },
      { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
      { src: 'icon-512.png', sizes: '512x512', type: 'image/png' }
    ],
    categories: ['games', 'entertainment']
  };
  fs.writeFileSync(path.join(out, 'manifest.webmanifest'), JSON.stringify(manifest, null, 2));

  const files = ['./', 'index.html', 'core.css', 'core.js', 'game.css', 'game.js', 'icon.svg', 'manifest.webmanifest', ...(meta.extraFiles || [])];
  fs.writeFileSync(path.join(out, 'sw.js'), `const C='${slug}-v${Date.now()}';
const F=${JSON.stringify(files)};
self.addEventListener('install',e=>{e.waitUntil(caches.open(C).then(c=>c.addAll(F)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==C).map(x=>caches.delete(x)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{if(e.request.method!=='GET')return;e.respondWith(caches.match(e.request).then(r=>r||fetch(e.request).then(res=>{if(res.ok&&new URL(e.request.url).origin===location.origin){const cl=res.clone();caches.open(C).then(c=>c.put(e.request,cl))}return res}).catch(()=>caches.match('index.html'))))});
`);
  fs.writeFileSync(path.join(out, 'robots.txt'), `User-agent: *\nAllow: /\n${url ? `Sitemap: ${url}sitemap.xml\n` : ''}`);
  if (url) fs.writeFileSync(path.join(out, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>${url}</loc><changefreq>weekly</changefreq><priority>1.0</priority></url></urlset>\n`);
  fs.writeFileSync(path.join(out, 'README.txt'), `${meta.name}
${'='.repeat(meta.name.length)}

${meta.description}

HOW TO RUN
- Open index.html in any modern browser (double-click works), or
- Upload this whole folder to any static host (Netlify, GitHub Pages, Vercel,
  Cloudflare Pages, shared hosting...). Served over https it also works offline
  and can be installed to the home screen.

SEO
- Title, description, Open Graph/Twitter cards, JSON-LD (VideoGame + FAQPage)
  and a crawlable "How to play" article are already in index.html.
- After you pick a domain, add <link rel="canonical"> and og:url with your real URL
  and list it in a sitemap.xml (or rebuild with BASE_URL set).

Sound can be switched off with the speaker button (top right); the choice is remembered.
`);

  // PNG icons + og image are produced by shots.js (needs Playwright); copy if present
  for (const f of ['icon-192.png', 'icon-512.png', 'og-image.png', 'cover.png']) {
    const p = path.join(ROOT, 'assets', slug, f);
    if (fs.existsSync(p)) fs.copyFileSync(p, path.join(out, f));
  }

  const zip = path.join(DIST, slug + '.zip');
  fs.rmSync(zip, { force: true });
  execSync(`cd "${DIST}" && zip -qr -X "${slug}.zip" "${slug}"`);
  console.log('built', slug, (fs.statSync(zip).size / 1024).toFixed(1) + ' KB');
}

const only = process.argv.slice(2);
const slugs = fs.readdirSync(SRC).filter(s => fs.existsSync(path.join(SRC, s, 'meta.json')) && (!only.length || only.includes(s)));
fs.mkdirSync(DIST, { recursive: true });
slugs.forEach(build);
