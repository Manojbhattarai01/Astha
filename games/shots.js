#!/usr/bin/env node
// Renders icon-192.png, icon-512.png and og-image.png for each game into ./assets/<slug>/
// Requires Playwright (Chromium). Run before build.js.
const fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
(async () => {
  const browser = await chromium.launch();
  const src = path.join(__dirname, 'src');
  const only = process.argv.slice(2);
  for (const slug of fs.readdirSync(src)) {
    if (only.length && !only.includes(slug)) continue;
    const mp = path.join(src, slug, 'meta.json'); if (!fs.existsSync(mp)) continue;
    const meta = JSON.parse(fs.readFileSync(mp, 'utf8'));
    const logo = fs.readFileSync(path.join(src, slug, 'logo.svg'), 'utf8');
    const out = path.join(__dirname, 'assets', slug); fs.mkdirSync(out, { recursive: true });
    const page = await browser.newPage();
    for (const s of [192, 512]) {
      await page.setViewportSize({ width: s, height: s });
      await page.setContent(`<html><body style="margin:0;background:${meta.bg};display:grid;place-items:center;width:${s}px;height:${s}px"><div style="width:${s * .72}px;height:${s * .72}px">${logo.replace('<svg', '<svg width="100%" height="100%"')}</div></body></html>`);
      await page.screenshot({ path: path.join(out, `icon-${s}.png`) });
    }
    await page.setViewportSize({ width: 1200, height: 630 });
    await page.setContent(`<html><head><link href="https://fonts.googleapis.com/css2?family=Fredoka:wght@500;700&display=swap" rel="stylesheet"></head>
<body style="margin:0;width:1200px;height:630px;font-family:Fredoka,Arial,sans-serif;background:linear-gradient(135deg,${meta.bg},${meta.bg2});display:flex;align-items:center;gap:60px;padding:0 80px;box-sizing:border-box;overflow:hidden">
<div style="flex:none;width:360px;height:360px;border-radius:80px;background:#fff;box-shadow:0 16px 0 rgba(0,0,0,.08),0 30px 60px rgba(0,0,0,.12);display:grid;place-items:center;transform:rotate(-4deg)"><div style="width:270px;height:270px">${logo.replace('<svg', '<svg width="100%" height="100%"')}</div></div>
<div><div style="font-size:96px;font-weight:700;color:${meta.themeDark};line-height:1">${meta.name}</div>
<div style="font-size:34px;color:#5a4a48;margin-top:22px;line-height:1.3">${meta.ogTag || (meta.playMode && meta.playMode.length === 1 ? 'Free daily puzzles · No sign-up' : 'Play free vs Bot or 2 Players')}</div>
<div style="display:inline-block;margin-top:34px;background:${meta.theme};color:#fff;font-size:34px;font-weight:700;padding:16px 38px;border-radius:24px;box-shadow:0 8px 0 ${meta.themeDark}">▶ Play now</div></div></body></html>`);
    await page.waitForTimeout(700);
    await page.screenshot({ path: path.join(out, 'og-image.png') });
    await page.close();
    console.log('assets', slug);
  }
  await browser.close();
})();
