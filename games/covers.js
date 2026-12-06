#!/usr/bin/env node
// Renders 1040x780 cover images (checkered background, glossy illustration, big title)
// into ./assets/<slug>/cover.png and ./covers/<slug>.png. Needs Playwright + a built dist/.
const fs = require('fs'), path = require('path');
const { chromium } = require('playwright');

const SH = `<filter id="sh" x="-30%" y="-30%" width="160%" height="170%"><feDropShadow dx="0" dy="16" stdDeviation="14" flood-color="#000" flood-opacity=".33"/></filter>
<linearGradient id="wt" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#e6e7ee"/></linearGradient>
<linearGradient id="gloss" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".55"/><stop offset=".5" stop-color="#fff" stop-opacity="0"/></linearGradient>`;
const ball = (id, c1, c2) => `<radialGradient id="${id}" cx=".35" cy=".3" r=".75"><stop offset="0" stop-color="${c1}"/><stop offset="1" stop-color="${c2}"/></radialGradient>`;
// 3D tile: thickness + face
const tile = (x, y, w, h, rx, face, side, extra = '') => `<rect x="${x}" y="${y + 12}" width="${w}" height="${h}" rx="${rx}" fill="${side}"/><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="${face}"/>${extra}`;

const PIP = { 1: [[.5, .5]], 2: [[.27, .27], [.73, .73]], 3: [[.27, .27], [.5, .5], [.73, .73]], 4: [[.27, .27], [.73, .27], [.27, .73], [.73, .73]], 5: [[.27, .27], [.73, .27], [.5, .5], [.27, .73], [.73, .73]], 6: [[.27, .22], [.73, .22], [.27, .5], [.73, .5], [.27, .78], [.73, .78]] };
function domino(cx, cy, rot, a, b, col) {
  const w = 130, h = 260, x = -w / 2, y = -h / 2;
  const pips = (n, oy) => PIP[n].map(([px, py]) => `<circle cx="${x + px * w}" cy="${y + oy + py * 130}" r="13" fill="${col}"/><circle cx="${x + px * w - 4}" cy="${y + oy + py * 130 - 4}" r="4" fill="#fff" opacity=".35"/>`).join('');
  return `<g transform="translate(${cx} ${cy}) rotate(${rot})" filter="url(#sh)">${tile(x, y, w, h, 26, 'url(#wt)', '#b5b8c8')}<path d="M${x + 18} 0 H${-x - 18}" stroke="#c9cad6" stroke-width="5" stroke-linecap="round"/><circle cx="0" cy="0" r="6" fill="#b0b3c2"/>${pips(a, 0)}${pips(b, 130)}</g>`;
}

const ART = {
  'dominoes': () => domino(235, 190, -18, 5, 2, '#1f1f26') + domino(370, 215, 14, 6, 4, '#d8262f'),

  'word-guess': () => {
    const L = [['G', '#3fa66b', '#2a7d4f'], ['U', '#e8b830', '#b88a14'], ['E', '#8a95a3', '#66707d'], ['S', '#3fa66b', '#2a7d4f'], ['S', '#e8b830', '#b88a14']];
    const rot = [-8, 5, -4, 6, -6], dy = [10, -14, 8, -10, 12];
    return L.map(([ch, f, s], i) => `<g transform="translate(${60 + i * 120} ${210 + dy[i]}) rotate(${rot[i]})" filter="url(#sh)">${tile(-56, -56, 112, 112, 20, f, s)}<rect x="-56" y="-56" width="112" height="56" rx="20" fill="url(#gloss)"/><text x="0" y="26" font-size="76" font-weight="900" text-anchor="middle" fill="#fff" font-family="Inter, Arial Black, sans-serif">${ch}</text></g>`).join('');
  },

  'sudoku': () => {
    let g = `<g transform="translate(270 200) rotate(-9)" filter="url(#sh)">${tile(-150, -150, 300, 300, 28, 'url(#wt)', '#b5b8c8')}`;
    for (let k = 1; k < 3; k++) g += `<path d="M${-150 + k * 100} -138 V138 M-138 ${-150 + k * 100} H138" stroke="#3c49b8" stroke-width="6" stroke-linecap="round"/>`;
    g += `<rect x="-46" y="-46" width="92" height="92" rx="14" fill="#c9d0ff"/>`;
    const nums = [[0, 0, 5, '#2b2b3a'], [1, 0, 3, '#5b6cf0'], [2, 2, 1, '#2b2b3a'], [1, 1, 9, '#5b6cf0'], [0, 2, 7, '#5b6cf0'], [2, 1, 4, '#2b2b3a'], [2, 0, 8, '#ff5d84']];
    nums.forEach(([c, r, n, col]) => g += `<text x="${-100 + c * 100}" y="${-100 + r * 100 + 26}" font-size="72" font-weight="900" text-anchor="middle" fill="${col}" font-family="Inter, Arial Black, sans-serif">${n}</text>`);
    g += '</g>';
    // pencil
    g += `<g transform="translate(445 215) rotate(32)" filter="url(#sh)"><rect x="-22" y="-150" width="44" height="210" rx="6" fill="#ffc531"/><rect x="-22" y="-150" width="15" height="210" fill="#ffd96b"/><rect x="7" y="-150" width="15" height="210" fill="#e8a91a"/><rect x="-22" y="-190" width="44" height="40" rx="10" fill="#ff8fa8"/><rect x="-24" y="-158" width="48" height="14" fill="#c9ccd8"/><path d="M-22 60 L0 112 L22 60Z" fill="#f3d2a6"/><path d="M-8 92 L0 112 L8 92Z" fill="#3b3b47"/></g>`;
    return g;
  },

  'battleship': () => `
    <g filter="url(#sh)">
      <path d="M90 250 L510 250 L470 320 L130 320Z" fill="#e9eef3"/>
      <path d="M90 250 L510 250 L500 268 L100 268Z" fill="#fff"/>
      <path d="M118 300 L482 300 L470 320 L130 320Z" fill="#e5484d"/>
      <rect x="210" y="196" width="150" height="56" rx="10" fill="#cfd8e0"/><rect x="210" y="196" width="150" height="20" rx="10" fill="#e6ecf1"/>
      <rect x="250" y="150" width="56" height="48" rx="8" fill="#b9c4ce"/><rect x="262" y="162" width="12" height="10" rx="2" fill="#4c8dff"/><rect x="282" y="162" width="12" height="10" rx="2" fill="#4c8dff"/>
      <rect x="268" y="110" width="10" height="42" fill="#7a8b99"/><path d="M278 112 L312 122 L278 132Z" fill="#e5484d"/>
      <rect x="360" y="216" width="100" height="14" rx="7" fill="#7a8b99"/><circle cx="360" cy="224" r="18" fill="#9aa8b5"/>
      <rect x="120" y="222" width="80" height="12" rx="6" fill="#7a8b99"/><circle cx="200" cy="230" r="15" fill="#9aa8b5"/>
      ${[150, 200, 400, 450].map(x => `<circle cx="${x}" cy="284" r="7" fill="#9fb3c3"/>`).join('')}
    </g>
    <clipPath id="sea"><ellipse cx="300" cy="350" rx="275" ry="48"/></clipPath><g clip-path="url(#sea)">
    <path d="M0 318 q30 -20 60 0 t60 0 t60 0 t60 0 t60 0 t60 0 t60 0 t60 0 t60 0 t60 0 V400 H0Z" fill="#7fc6f2" opacity=".95"/>
    <path d="M10 342 q30 -20 60 0 t60 0 t60 0 t60 0 t60 0 t60 0 t60 0 t60 0 t60 0 t60 0 V400 H10Z" fill="#fff" opacity=".85"/></g>
    <g transform="translate(470 110)" filter="url(#sh)"><path d="M0 -78 L18 -28 L72 -40 L32 -2 L66 46 L12 22 L-6 76 L-20 24 L-74 36 L-34 -4 L-64 -52 L-16 -30Z" fill="#ff7a2f"/><path d="M0 -44 L10 -16 L40 -22 L18 0 L36 26 L6 12 L-4 42 L-12 14 L-42 20 L-20 -2 L-36 -28 L-10 -16Z" fill="#ffd23f"/></g>`,

  'minesweeper': () => `
    <g transform="translate(160 230) rotate(-6)" filter="url(#sh)">${tile(-110, -70, 220, 140, 26, '#8bcf5d', '#5e9e38')}
      <rect x="-110" y="-70" width="110" height="70" rx="0" fill="#7fc252" opacity=".7"/><rect x="0" y="0" width="110" height="70" fill="#7fc252" opacity=".7"/>
      <rect x="-12" y="-170" width="12" height="150" rx="5" fill="#3b3b47"/>
      <path d="M0 -168 C40 -160 70 -176 110 -150 C76 -128 44 -138 0 -112Z" fill="#e5484d"/><path d="M0 -168 C40 -160 70 -176 110 -150 C76 -150 44 -150 0 -140Z" fill="#ff7a7f"/>
      <ellipse cx="-6" cy="-18" rx="34" ry="9" fill="#3b3b47"/></g>
    <g transform="translate(420 200)" filter="url(#sh)">
      ${[0, 45, 90, 135].map(a => `<rect x="-11" y="-118" width="22" height="236" rx="11" fill="#2b2b33" transform="rotate(${a})"/>`).join('')}
      <circle r="92" fill="url(#bomb)"/><ellipse cx="-30" cy="-36" rx="26" ry="18" fill="#fff" opacity=".55" transform="rotate(-30 -30 -36)"/>
      <circle cx="-44" cy="-44" r="9" fill="#fff" opacity=".9"/></g>
    <g transform="translate(520 330) rotate(8)" filter="url(#sh)">${tile(-44, -44, 88, 88, 16, '#e5c29f', '#b8916a')}<text x="0" y="24" font-size="66" font-weight="900" text-anchor="middle" fill="#2b6cd6" font-family="Inter, Arial Black, sans-serif">3</text></g>`,

  'chess': () => `
    <g transform="translate(300 300)" filter="url(#sh)">${tile(-230, -55, 460, 110, 24, '#f0d9b5', '#8a5d36')}
      ${[0, 1, 2, 3].map(i => `<path d="M${-230 + i * 115} -55 h115 v110 h-115z" fill="${i % 2 ? '#b58863' : 'none'}" clip-path="url(#cb)"/>`).join('')}</g><clipPath id="cb"><rect x="-230" y="-55" width="460" height="110" rx="24"/></clipPath>
    <ellipse cx="200" cy="300" rx="88" ry="16" fill="#000" opacity=".28"/><ellipse cx="405" cy="300" rx="80" ry="15" fill="#000" opacity=".28"/>
    <g filter="url(#sh)">
      <text x="200" y="300" font-size="270" text-anchor="middle" fill="url(#ivory)" stroke="#2b2b33" stroke-width="7" paint-order="stroke" font-family="DejaVu Sans, Segoe UI Symbol, sans-serif">♚&#xFE0E;</text>
      <text x="405" y="300" font-size="240" text-anchor="middle" fill="url(#ebony)" stroke="#111" stroke-width="4" paint-order="stroke" font-family="DejaVu Sans, Segoe UI Symbol, sans-serif">♞&#xFE0E;</text></g>`,

  'dots-and-boxes': () => {
    let g = `<g transform="translate(300 200) rotate(-7)" filter="url(#sh)">${tile(-170, -170, 340, 340, 36, 'url(#wt)', '#b5b8c8')}`;
    const P = k => -110 + k * 110;
    g += `<rect x="${P(0) + 10}" y="${P(0) + 10}" width="90" height="90" rx="14" fill="#c9dcff"/><text x="${P(0) + 55}" y="${P(0) + 76}" font-size="58" font-weight="900" text-anchor="middle" fill="#4c8dff" font-family="Inter, Arial Black, sans-serif">A</text>`;
    g += `<rect x="${P(1) + 10}" y="${P(1) + 10}" width="90" height="90" rx="14" fill="#ffd0db"/><text x="${P(1) + 55}" y="${P(1) + 76}" font-size="58" font-weight="900" text-anchor="middle" fill="#ff5d84" font-family="Inter, Arial Black, sans-serif">B</text>`;
    const ln = (x1, y1, x2, y2, c) => `<path d="M${P(x1)} ${P(y1)} L${P(x2)} ${P(y2)}" stroke="${c}" stroke-width="16" stroke-linecap="round"/>`;
    g += ln(0, 0, 1, 0, '#4c8dff') + ln(0, 0, 0, 1, '#4c8dff') + ln(0, 1, 1, 1, '#ff5d84') + ln(1, 0, 1, 1, '#4c8dff') + ln(1, 0, 2, 0, '#ff5d84');
    g += ln(1, 1, 2, 1, '#4c8dff') + ln(2, 1, 2, 2, '#ff5d84') + ln(1, 2, 2, 2, '#ff5d84') + ln(1, 1, 1, 2, '#ff5d84') + ln(0, 2, 0, 1, '#4c8dff');
    g += `<path d="M${P(2)} ${P(0)} L${P(2)} ${P(1)}" stroke="#d9d2ef" stroke-width="12" stroke-linecap="round" stroke-dasharray="1 22"/>`;
    for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) g += `<circle cx="${P(c)}" cy="${P(r)}" r="17" fill="url(#dot)"/><circle cx="${P(c) - 5}" cy="${P(r) - 6}" r="5" fill="#fff" opacity=".7"/>`;
    return g + '</g>';
  },

  'petdoku': () => {
    const C = [['#c86bb4', '#9a4b8a'], ['#d4b630', '#a68b17'], ['#52b0da', '#3486ad'], ['#5bb56a', '#3f8a4c'], ['#db7068', '#ad4e47'], ['#a388d6', '#7b62ad'], ['#f29a4a', '#c27228'], ['#4fc1b0', '#33968a'], ['#6c8fd8', '#4d6db0']];
    let g = `<g transform="translate(300 195) rotate(-8)" filter="url(#sh)">`;
    C.forEach(([f, s], i) => {
      const x = -150 + (i % 3) * 102, y = -150 + Math.floor(i / 3) * 102;
      g += tile(x, y, 94, 94, 16, f, s) + `<rect x="${x}" y="${y}" width="94" height="47" rx="16" fill="url(#gloss)" opacity=".6"/>`;
      if ([0, 2, 4, 6, 8].includes(i) && i !== 4) g += `<path d="M${x + 30} ${y + 30} L${x + 64} ${y + 64} M${x + 64} ${y + 30} L${x + 30} ${y + 64}" stroke="#fff" stroke-width="10" stroke-linecap="round"/>`;
    });
    g += `<svg x="-56" y="-62" width="112" height="112" viewBox="0 0 100 100"><path d="M16 40 L22 8 L44 26Z M84 40 L78 8 L56 26Z" fill="#3b3b47"/><path d="M22 16 L25 32 L36 26Z M78 16 L75 32 L64 26Z" fill="#f4a3b4"/><ellipse cx="50" cy="56" rx="38" ry="33" fill="#fff" stroke="#3b3b47" stroke-width="3"/><path d="M13 50 C16 24 40 20 50 32 C60 20 84 24 87 50 C76 40 62 40 50 46 C38 40 24 40 13 50Z" fill="#3b3b47"/><ellipse cx="36" cy="55" rx="8" ry="9" fill="#3b3b47"/><ellipse cx="64" cy="55" rx="8" ry="9" fill="#3b3b47"/><circle cx="38.5" cy="52" r="3" fill="#fff"/><circle cx="66.5" cy="52" r="3" fill="#fff"/><path d="M45 66 h10 l-5 5z" fill="#f08aa0"/><path d="M50 71 v3 M43 76 q7 4 14 0" stroke="#3b3b47" stroke-width="2.4" fill="none" stroke-linecap="round"/><path d="M8 64 L30 67 M8 74 L30 72 M92 64 L70 67 M92 74 L70 72" stroke="#9a9aa5" stroke-width="1.6"/></svg>`;
    return g + '</g>';
  },

  'checkers': () => {
    const chk = (cx, cy, top, side, king) => `<g filter="url(#sh)"><path d="M${cx - 62} ${cy} v22 a62 22 0 0 0 124 0 v-22z" fill="${side}"/><ellipse cx="${cx}" cy="${cy}" rx="62" ry="22" fill="${top}"/><ellipse cx="${cx}" cy="${cy}" rx="44" ry="15" fill="none" stroke="${side}" stroke-width="4" opacity=".6"/>${king ? `<path d="M${cx - 22} ${cy + 4} l-6 -22 l16 10 l12 -18 l12 18 l16 -10 l-6 22z" fill="#ffd23f" stroke="#b8860b" stroke-width="2"/>` : ''}</g>`;
    let g = `<g transform="translate(300 300) scale(1 .5) rotate(45)" filter="url(#sh)"><rect x="-190" y="-190" width="380" height="380" rx="22" fill="#6b3b1f"/>`;
    for (let r = 0; r < 6; r++) for (let c = 0; c < 6; c++) g += `<rect x="${-180 + c * 60}" y="${-180 + r * 60}" width="60" height="60" fill="${(r + c) % 2 ? '#3d2b24' : '#f3dfc0'}"/>`;
    g += '</g>';
    return g + chk(190, 250, '#ff5b55', '#b62b27', false) + chk(190, 226, '#ff5b55', '#b62b27', true) + chk(410, 262, '#3b3b47', '#15151b', false) + chk(300, 330, '#3b3b47', '#15151b', false);
  },

  'gomoku': () => {
    let g = `<g transform="translate(300 210) rotate(-6)" filter="url(#sh)">${tile(-200, -170, 400, 340, 26, '#e5b46a', '#a87430')}`;
    for (let k = 0; k < 7; k++) g += `<path d="M${-170 + k * 56.6} -145 V145 M-170 ${-145 + k * 48.3} H170" stroke="#8a5a22" stroke-width="3" opacity=".75"/>`;
    const at = (c, r) => [-170 + c * 56.6, -145 + r * 48.3];
    [[1, 5], [2, 4], [3, 3], [4, 2], [5, 1]].forEach(([c, r]) => { const [x, y] = at(c, r); g += `<circle cx="${x}" cy="${y}" r="25" fill="url(#ebony)"/><circle cx="${x - 8}" cy="${y - 9}" r="7" fill="#fff" opacity=".35"/>`; });
    [[2, 2], [4, 4], [1, 3], [5, 3]].forEach(([c, r]) => { const [x, y] = at(c, r); g += `<circle cx="${x}" cy="${y}" r="25" fill="url(#ivory)" stroke="#c9c0b0" stroke-width="2"/>`; });
    const [x1, y1] = at(1, 5), [x2, y2] = at(5, 1);
    g += `<path d="M${x1} ${y1} L${x2} ${y2}" stroke="#ff4d5e" stroke-width="10" stroke-linecap="round" opacity=".85"/>`;
    return g + '</g>';
  },

  'mancala': () => {
    const SC = ['#4fc1b0', '#ff6b8b', '#ffd23f', '#4c8dff', '#9b6bff', '#ff9b3d'];
    let g = `<g transform="translate(300 220) rotate(-8)" filter="url(#sh)"><rect x="-270" y="-110" width="540" height="232" rx="110" fill="#7a4a22"/><rect x="-270" y="-122" width="540" height="232" rx="110" fill="#c98c4f"/><rect x="-270" y="-122" width="540" height="100" rx="100" fill="url(#gloss)" opacity=".5"/>`;
    g += `<ellipse cx="-218" cy="-6" rx="38" ry="88" fill="#6e4320"/><ellipse cx="218" cy="-6" rx="38" ry="88" fill="#6e4320"/>`;
    for (let row = 0; row < 2; row++) for (let i = 0; i < 6; i++) {
      const cx = -140 + i * 56, cy = -54 + row * 98;
      g += `<circle cx="${cx}" cy="${cy}" r="25" fill="#6e4320"/><circle cx="${cx}" cy="${cy + 3}" r="23" fill="#5a3518"/>`;
      const n = (i * 3 + row * 2) % 4 + 1;
      for (let k = 0; k < n; k++) g += `<circle cx="${cx + Math.cos(k * 2.1 + i) * (n > 1 ? 9 : 0)}" cy="${cy + Math.sin(k * 2.1 + i) * (n > 1 ? 9 : 0)}" r="8" fill="${SC[(i + k + row) % 6]}"/>`;
    }
    for (let k = 0; k < 9; k++) g += `<circle cx="${218 + Math.cos(k * 1.7) * 18}" cy="${-6 + (k - 4) * 15}" r="9" fill="${SC[k % 6]}"/>`;
    return g + '</g>';
  },

  'nine-mens-morris': () => {
    let g = `<g transform="translate(300 205) rotate(-7)" filter="url(#sh)">${tile(-180, -180, 360, 360, 30, '#f4e2c3', '#b58b55')}`;
    const sq = s => `<rect x="${-s}" y="${-s}" width="${s * 2}" height="${s * 2}" fill="none" stroke="#7a4f22" stroke-width="7"/>`;
    g += sq(145) + sq(97) + sq(49) + `<path d="M0 -145V-49M0 49V145M-145 0H-49M49 0H145" stroke="#7a4f22" stroke-width="7"/>`;
    const pc = (x, y, f) => `<circle cx="${x}" cy="${y + 4}" r="24" fill="#000" opacity=".25"/><circle cx="${x}" cy="${y}" r="24" fill="url(#${f})"/><circle cx="${x - 7}" cy="${y - 8}" r="7" fill="#fff" opacity=".55"/>`;
    g += pc(-145, -145, 'ivory') + pc(0, -145, 'ivory') + pc(145, -145, 'ivory') + pc(-97, 97, 'mblue') + pc(0, 97, 'mblue') + pc(49, -49, 'mblue') + pc(-49, 0, 'ivory') + pc(145, 145, 'mblue');
    g += `<path d="M-145 -145 H145" stroke="#ffd23f" stroke-width="12" stroke-linecap="round" opacity=".55"/>`;
    return `<defs>${ball('mblue', '#8fb0ff', '#2f4fb0')}</defs>` + g + '</g>';
  },

  'ludo': () => {
    const pawn = (x, y, c1, c2) => `<g transform="translate(${x} ${y})" filter="url(#sh)"><ellipse cx="0" cy="58" rx="46" ry="14" fill="${c2}"/><path d="M-40 56 C-30 10 -18 0 -14 -10 h28 C18 0 30 10 40 56z" fill="${c1}"/><path d="M-40 56 C-30 10 -18 0 -14 -10 h10 C-12 10 -22 30 -26 56z" fill="#fff" opacity=".3"/><circle cx="0" cy="-30" r="30" fill="${c1}"/><circle cx="-10" cy="-40" r="10" fill="#fff" opacity=".5"/></g>`;
    const die = (x, y, rot, n) => `<g transform="translate(${x} ${y}) rotate(${rot})" filter="url(#sh)">${tile(-70, -70, 140, 140, 30, '#ffffff', '#c7ccd8')}${PIP[n].map(([a, b]) => `<circle cx="${-70 + a * 140}" cy="${-70 + b * 140}" r="14" fill="#e23b3b"/>`).join('')}</g>`;
    return pawn(110, 230, '#ef4444', '#991b1b') + pawn(490, 230, '#22c55e', '#166534') + die(300, 170, -12, 6) + pawn(200, 300, '#facc15', '#a16207') + pawn(400, 300, '#3b82f6', '#1e3a8a');
  },

  'crazy-eights': () => {
    const card = (x, y, rot, rank, suit, red, big) => `<g transform="translate(${x} ${y}) rotate(${rot})" filter="url(#sh)"><rect x="-80" y="-112" width="160" height="224" rx="16" fill="#fff"/><text x="-62" y="-72" font-size="38" font-weight="900" fill="${red ? '#e23b3b' : '#222'}" font-family="Inter, Arial Black, sans-serif">${rank}</text><text x="-60" y="-38" font-size="30" fill="${red ? '#e23b3b' : '#222'}">${suit}</text><text x="0" y="${big ? 52 : 40}" font-size="${big ? 150 : 110}" font-weight="900" text-anchor="middle" fill="${red ? '#e23b3b' : '#222'}" font-family="Inter, Arial Black, sans-serif">${big || suit}</text></g>`;
    return card(160, 230, -22, 'K', '♣', false) + card(440, 230, 22, '7', '♦', true) + card(232, 200, -9, 'Q', '♠', false) +
      `<g transform="translate(330 190) rotate(8)" filter="url(#sh)"><rect x="-96" y="-134" width="192" height="268" rx="20" fill="#e2433b"/><rect x="-84" y="-122" width="168" height="244" rx="14" fill="none" stroke="#fff" stroke-width="5"/><text x="0" y="70" font-size="210" font-weight="900" text-anchor="middle" fill="#fff" font-family="Inter, Arial Black, sans-serif">8</text>${[['♠', -54, -86, '#fff'], ['♥', 54, -86, '#ffd23f'], ['♦', -54, 104, '#ffd23f'], ['♣', 54, 104, '#fff']].map(([s, a, b, c]) => `<text x="${a}" y="${b}" font-size="34" text-anchor="middle" fill="${c}">${s}</text>`).join('')}</g>`;
  },

  'solitaire': () => {
    const card = (x, y, rot, rank, suit, red) => `<g transform="translate(${x} ${y}) rotate(${rot})" filter="url(#sh)"><rect x="-75" y="-105" width="150" height="210" rx="15" fill="#fff"/><text x="-58" y="-66" font-size="40" font-weight="900" fill="${red ? '#e23b3b' : '#222'}" font-family="Inter, Arial Black, sans-serif">${rank}</text><text x="-56" y="-32" font-size="30" fill="${red ? '#e23b3b' : '#222'}">${suit}</text><text x="10" y="70" font-size="110" text-anchor="middle" fill="${red ? '#e23b3b' : '#222'}">${suit}</text></g>`;
    const back = (x, y, rot) => `<g transform="translate(${x} ${y}) rotate(${rot})" filter="url(#sh)"><rect x="-75" y="-105" width="150" height="210" rx="15" fill="#3657c9" stroke="#fff" stroke-width="6"/><rect x="-58" y="-88" width="116" height="176" rx="10" fill="none" stroke="#9fb4ff" stroke-width="4" stroke-dasharray="10 7"/></g>`;
    return back(110, 210, -18) + card(230, 190, -8, 'K', '♠', false) + card(320, 220, 4, 'Q', '♥', true) + card(410, 250, 14, 'J', '♣', false) + card(490, 150, 20, 'A', '♦', true);
  },

  'hangman': () => {
    const lt = (x, y, rot, ch, f, s) => `<g transform="translate(${x} ${y}) rotate(${rot})" filter="url(#sh)">${tile(-48, -48, 96, 96, 18, f, s)}<rect x="-48" y="-48" width="96" height="48" rx="18" fill="url(#gloss)"/><text x="0" y="22" font-size="64" font-weight="900" text-anchor="middle" fill="#fff" font-family="Inter, Arial Black, sans-serif">${ch}</text></g>`;
    return `<g transform="translate(200 200) rotate(-5)" filter="url(#sh)">${tile(-150, -170, 300, 330, 30, 'url(#wt)', '#b5b8c8')}
      <path d="M-100 130 H40 M-60 130 V-130 H70 V-95 M-60 -86 L-20 -130" stroke="#8a5a2b" stroke-width="14" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
      <circle cx="70" cy="-60" r="34" fill="#ffd6a5" stroke="#d4541f" stroke-width="7"/><circle cx="58" cy="-64" r="5" fill="#333"/><circle cx="82" cy="-64" r="5" fill="#333"/><path d="M56 -48 q14 10 28 0" stroke="#333" stroke-width="5" fill="none" stroke-linecap="round"/>
      <path d="M70 -26 V40 M70 -10 L40 18 M70 -10 L100 18" stroke="#d4541f" stroke-width="11" stroke-linecap="round"/></g>` +
      lt(420, 120, 8, 'A', '#ff7a45', '#c4531f') + lt(510, 230, -8, 'B', '#4c8dff', '#2c62c4') + lt(400, 300, -4, '?', '#2fbf71', '#1f8a50');
  },

  'word-search': () => {
    let g = `<g transform="translate(270 210) rotate(-6)" filter="url(#sh)">${tile(-185, -170, 370, 340, 30, 'url(#wt)', '#b5b8c8')}`;
    g += `<rect x="-160" y="-140" width="320" height="58" rx="29" fill="#ffd23f" opacity=".8"/><rect x="-160" y="-72" width="58" height="210" rx="29" fill="#5cc8ff" opacity=".7"/><rect x="-6" y="-2" width="190" height="58" rx="29" fill="#ff7ad9" opacity=".6" transform="rotate(45 -6 -2) translate(0 -29)"/>`;
    const L = ['WORDF', 'FKSEQ', 'IAMLZ', 'NBOAT', 'DXGTU'];
    L.forEach((row, r) => row.split('').forEach((ch, c) => g += `<text x="${-131 + c * 64}" y="${-94 + r * 66}" font-size="44" font-weight="900" text-anchor="middle" fill="#28433b" font-family="Inter, Arial Black, sans-serif">${ch}</text>`));
    g += '</g>';
    return g + `<g transform="translate(470 270) rotate(-20)" filter="url(#sh)"><rect x="-14" y="56" width="28" height="110" rx="14" fill="#0f7a5a"/><circle r="78" fill="#fff" fill-opacity=".35" stroke="#1aa179" stroke-width="20"/><ellipse cx="-26" cy="-30" rx="24" ry="14" fill="#fff" opacity=".7" transform="rotate(-35 -26 -30)"/></g>`;
  },

  'water-sort': () => {
    const tube = (x, y, rot, cols) => {
      const id = 'tc' + x;
      let l = cols.map((c, i) => `<rect x="-38" y="${130 - (i + 1) * 62}" width="76" height="64" fill="${c}"/>`).join('');
      return `<g transform="translate(${x} ${y}) rotate(${rot})" filter="url(#sh)"><clipPath id="${id}"><path d="M-38 -120 V122 a38 38 0 0 0 76 0 V-120z"/></clipPath><path d="M-38 -120 V122 a38 38 0 0 0 76 0 V-120z" fill="#fff" fill-opacity=".75"/><g clip-path="url(#${id})">${l}<rect x="-30" y="-120" width="12" height="270" fill="#fff" opacity=".35"/></g><path d="M-38 -120 V122 a38 38 0 0 0 76 0 V-120" fill="none" stroke="#fff" stroke-width="7"/><rect x="-50" y="-134" width="100" height="18" rx="9" fill="#fff"/></g>`;
    };
    return tube(140, 210, -10, ['#ff5d7a', '#3ec7ff', '#ffc93c']) + tube(300, 190, 0, ['#3ec7ff', '#3ec7ff', '#3ec7ff', '#3ec7ff']) + tube(460, 210, 10, ['#7be36b', '#ff5d7a']) +
      `<g fill="#fff">${[[300, 30, 18], [210, 70, 10], [400, 60, 12]].map(([x, y, r]) => `<path d="M${x} ${y - r}l${r * .3} ${r * .7} ${r * .7} ${r * .3} -${r * .7} ${r * .3} -${r * .3} ${r * .7} -${r * .3} -${r * .7} -${r * .7} -${r * .3} ${r * .7} -${r * .3}z"/>`).join('')}</g>`;
  },

  'guess-the-person': (av) => {
    const card = (a, cx, cy, rot, s) => `<g transform="translate(${cx} ${cy}) rotate(${rot}) scale(${s})" filter="url(#sh)">${tile(-80, -100, 160, 200, 20, '#fff', '#c9c2bd')}<rect x="-72" y="-92" width="144" height="150" rx="12" fill="${a.tint}"/><svg x="-72" y="-92" width="144" height="150" viewBox="0 0 100 96" preserveAspectRatio="xMidYMax meet">${a.svg.replace(/^<svg[^>]*>/, '').replace(/<\/svg>$/, '')}</svg><rect x="-72" y="58" width="144" height="34" rx="8" fill="#3b3b47"/><text x="0" y="83" font-size="24" font-weight="800" text-anchor="middle" fill="#fff" font-family="Inter, Arial, sans-serif">${a.name}</text></g>`;
    return card(av[0], 150, 225, -14, 1.12) + card(av[2], 450, 225, 13, 1.12) + card(av[1], 300, 205, 0, 1.3) +
      `<g transform="translate(500 60)" filter="url(#sh)"><circle r="54" fill="url(#qball)"/><ellipse cx="-16" cy="-22" rx="20" ry="12" fill="#fff" opacity=".5" transform="rotate(-25 -16 -22)"/><text x="0" y="26" font-size="78" font-weight="900" text-anchor="middle" fill="#fff" font-family="Inter, Arial Black, sans-serif">?</text></g>`;
  }
};

const GAMES = {
  'guess-the-person': ['GUESS THE PERSON', '#ef8a5f', '#e07448'],
  'petdoku': ['PETDOKU', '#d27bb0', '#c2649f'],
  'sudoku': ['SUDOKU', '#6a7af2', '#5868e4'],
  'dominoes': ['DOMINOES', '#2fa36c', '#23925e'],
  'battleship': ['BATTLESHIP', '#3b8fd0', '#2c7fc0'],
  'word-guess': ['WORD GUESS', '#f0b43c', '#e6a42a'],
  'minesweeper': ['MINESWEEPER', '#33aa9b', '#269a8b'],
  'chess': ['CHESS', '#b07a4b', '#a06a3c'],
  'dots-and-boxes': ['DOTS & BOXES', '#9568f3', '#8457e8'],
  'checkers': ['CHECKERS', '#e0524c', '#d0443e'],
  'gomoku': ['GOMOKU', '#d39144', '#c48236'],
  'mancala': ['MANCALA', '#36ad9d', '#2a9d8d'],
  'nine-mens-morris': ["NINE MEN'S MORRIS", '#5a7ddc', '#4b6ed0'],
  'ludo': ['LUDO', '#3a8ae6', '#2c7bd8'],
  'crazy-eights': ['CRAZY EIGHTS', '#2f9c5b', '#258c4f'],
  'solitaire': ['SOLITAIRE', '#2a9a58', '#208a4b'],
  'hangman': ['HANGMAN', '#ff8a55', '#f47a45'],
  'word-search': ['WORD SEARCH', '#25b087', '#1aa079'],
  'water-sort': ['WATER SORT', '#8a6cff', '#7a5cf2']
};
const ONLY = process.argv.slice(2);

(async () => {
  const av = await (async () => {
    const b = await chromium.launch(); const p = await b.newPage();
    await p.goto('file://' + path.join(__dirname, 'dist/guess-the-person/index.html'));
    const r = await p.evaluate(() => [0, 9, 20].map(i => { const c = document.querySelector(`#board .card[data-id="${i}"]`); return { svg: c.querySelector('.face svg').outerHTML, name: c.getAttribute('aria-label'), tint: c.style.getPropertyValue('--tint') }; }));
    await b.close(); return r;
  })();
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1040, height: 780 } });
  fs.mkdirSync(path.join(__dirname, 'covers'), { recursive: true });
  for (const [slug, [title, a, b]] of Object.entries(GAMES)) {
    if (ONLY.length && !ONLY.includes(slug)) continue;
    const fs_ = Math.min(150, Math.floor(1700 / (title.length + 3.5)));
    const html = `<html><head><link href="https://fonts.googleapis.com/css2?family=Inter:wght@800;900&display=swap" rel="stylesheet"></head>
<body style="margin:0;width:1040px;height:780px;overflow:hidden;position:relative;font-family:Inter,'Arial Black',sans-serif;
background:repeating-conic-gradient(${a} 0 25%, ${b} 0 50%) 0 0/156px 156px">
<div style="position:absolute;inset:0;background:radial-gradient(circle at 50% 32%, rgba(255,255,255,.28), transparent 45%), linear-gradient(160deg, rgba(255,255,255,.12), transparent 45%, rgba(0,0,0,.42))"></div>
<svg style="position:absolute;left:150px;top:6px" width="740" height="542" viewBox="0 0 600 440" overflow="visible"><defs>${SH}${ball('bomb', '#6b6b78', '#111116')}${ball('dot', '#6a5a8f', '#241a3d')}${ball('qball', '#ffd23f', '#f0876a')}
<linearGradient id="ivory" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#e4ded3"/></linearGradient>
<linearGradient id="ebony" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#55555f"/><stop offset="1" stop-color="#18181d"/></linearGradient></defs>${ART[slug](av)}</svg>
<div style="position:absolute;left:0;right:0;top:${560 - fs_ / 2}px;text-align:center;color:#fff;font-weight:900;font-size:${fs_}px;letter-spacing:${fs_ > 120 ? 2 : 0}px;line-height:1;
text-shadow:0 2px 0 rgba(0,0,0,.25),0 7px 0 rgba(0,0,0,.28),0 14px 30px rgba(0,0,0,.35);-webkit-text-stroke:2px rgba(0,0,0,.08)">${title}</div></body></html>`;
    await page.setContent(html);
    await page.waitForTimeout(900);
    const out = path.join(__dirname, 'covers', slug + '.png');
    await page.screenshot({ path: out });
    fs.mkdirSync(path.join(__dirname, 'assets', slug), { recursive: true });
    fs.copyFileSync(out, path.join(__dirname, 'assets', slug, 'cover.png'));
    console.log('cover', slug);
  }
  await browser.close();
})();
