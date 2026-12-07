// Renders a 1040x780 thumbnail per game: node games/thumbnails/make.js
const { chromium } = require('playwright');
const path = require('path');

const OUT = __dirname;
const W = 1040, H = 780;
const S = 'stroke="#fff" stroke-width="12" stroke-linejoin="round" stroke-linecap="round"';
const shine = (x, y, w, h, r = 6) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="#fff" opacity=".35"/>`;
const star = (x, y, s) => `<path transform="translate(${x},${y}) scale(${s})" d="M0,-20 C3,-5 5,-3 20,0 C5,3 3,5 0,20 C-3,5 -5,3 -20,0 C-5,-3 -3,-5 0,-20Z" fill="#fff"/>`;
const pips = (cx, cy, n, s = 1) => { // die pips
  const o = 26 * s, P = { 1: [[0, 0]], 2: [[-1, -1], [1, 1]], 3: [[-1, -1], [0, 0], [1, 1]], 4: [[-1, -1], [1, -1], [-1, 1], [1, 1]], 5: [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]], 6: [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]] }[n];
  return P.map(([a, b]) => `<circle cx="${cx + a * o}" cy="${cy + b * o}" r="${10 * s}" fill="#2b2d42"/>`).join('');
};
const hexPts = (cx, cy, r) => [...Array(6)].map((_, k) => { const a = Math.PI / 180 * (60 * k - 30); return `${cx + r * Math.cos(a)},${cy + r * Math.sin(a)}`; }).join(' ');

const GAMES = [
  { slug: 'estate-empire', title: 'ESTATE EMPIRE', c1: '#2ec4a6', c2: '#127a6a', art: `
    <g transform="translate(250,250) rotate(-12)"><rect x="-80" y="-80" width="160" height="160" rx="30" fill="#fff" ${S}/>${pips(0, 0, 5)}</g>
    <g transform="translate(790,270) rotate(14)"><rect x="-75" y="-75" width="150" height="150" rx="28" fill="#fff" ${S}/>${pips(0, 0, 3, .95)}</g>
    <g transform="translate(520,0)">
      <rect x="-95" y="70" width="190" height="300" rx="10" fill="#4f7cff" ${S}/>
      ${[0, 1, 2, 3].map(r => [0, 1, 2].map(c => `<rect x="${-68 + c * 50}" y="${100 + r * 58}" width="36" height="38" rx="5" fill="#ffe066"/>`).join('')).join('')}
      <rect x="-25" y="320" width="50" height="50" fill="#2b2d42"/>
      ${shine(-82, 80, 14, 230)}
    </g>
    <g transform="translate(395,230)"><polygon points="-80,0 0,-70 80,0" fill="#ef476f" ${S}/><rect x="-62" y="0" width="124" height="135" fill="#fff6e0" ${S}/><rect x="-18" y="70" width="36" height="65" fill="#c0603a"/><rect x="-48" y="22" width="28" height="28" fill="#7cc6e8"/></g>
    <g transform="translate(650,250)"><polygon points="-70,0 0,-60 70,0" fill="#ffb703" ${S}/><rect x="-55" y="0" width="110" height="115" fill="#fff6e0" ${S}/><rect x="-16" y="55" width="32" height="60" fill="#c0603a"/><rect x="18" y="20" width="26" height="26" fill="#7cc6e8"/></g>` },

  { slug: 'hex-harvest', title: 'HEX HARVEST', c1: '#3aa0d8', c2: '#145d8f', art: `
    <polygon points="${hexPts(430, 175, 105)}" fill="#2d9a5f" ${S}/>
    <polygon points="${hexPts(612, 175, 105)}" fill="#f4c430" ${S}/>
    <polygon points="${hexPts(339, 333, 105)}" fill="#d9534f" ${S}/>
    <polygon points="${hexPts(521, 333, 105)}" fill="#9aa5b8" ${S}/>
    <polygon points="${hexPts(703, 333, 105)}" fill="#8fd694" ${S}/>
    <g fill="#1d6b40"><polygon points="410,175 430,120 450,175"/><polygon points="440,190 458,140 476,190"/><rect x="427" y="172" width="6" height="18" fill="#6b3e1f"/></g>
    <g fill="#c79100"><rect x="598" y="130" width="8" height="70" rx="4"/><rect x="616" y="122" width="8" height="78" rx="4"/><ellipse cx="602" cy="130" rx="9" ry="20"/><ellipse cx="620" cy="122" rx="9" ry="20"/></g>
    <g fill="#a33" ><rect x="305" y="320" width="34" height="18" rx="2"/><rect x="343" y="320" width="34" height="18" rx="2"/><rect x="324" y="342" width="34" height="18" rx="2"/></g>
    <polygon points="485,365 515,305 545,365" fill="#6b7489"/><polygon points="510,365 535,320 560,365" fill="#7f889d"/>
    <circle cx="521" cy="253" r="36" fill="#fdf6e3" ${S}/><text x="521" y="268" font-size="44" font-weight="900" text-anchor="middle" fill="#c1121f" font-family="Inter Display">8</text>
    <g transform="translate(703,315)"><polygon points="-40,10 -40,-20 0,-55 40,-20 40,10" fill="#ef476f" ${S}/></g>` },

  { slug: 'color-clash', title: 'COLOR CLASH', c1: '#ff5d8f', c2: '#b8235a', art: `
    ${[['#ffd166', '7', -22, 330], ['#06d6a0', '⇄', 0, 520], ['#118ab2', '+2', 22, 710]].map(([c, t, rot, x]) => `
      <g transform="translate(${x},250) rotate(${rot})"><rect x="-105" y="-150" width="210" height="300" rx="28" fill="${c}" ${S}/>
      <ellipse cx="0" cy="0" rx="80" ry="120" transform="rotate(25)" fill="#fff" opacity=".9"/>
      <text x="0" y="38" font-size="${t.length > 1 ? 96 : 120}" font-weight="900" text-anchor="middle" fill="${c}" font-family="Inter Display" stroke="#2b2d42" stroke-width="5" paint-order="stroke">${t}</text>
      <text x="-74" y="-102" font-size="40" font-weight="900" fill="#fff" font-family="Inter Display">${t}</text>${shine(-90, -136, 12, 220)}</g>`).join('')}` },

  { slug: 'rail-rivals', title: 'RAIL RIVALS', c1: '#ff9a3c', c2: '#b4531a', art: `
    <g transform="translate(0,20)">
    ${[['#d62828', 0], ['#1d6fd1', 1], ['#2a9d50', 2], ['#f2c80f', 3], ['#8338ec', 4]].map(([c, i]) => `<rect x="${110 + i * 170}" y="355" width="150" height="34" rx="8" fill="${c}" ${S}/>`).join('')}
    <g transform="translate(520,0)">
      <rect x="-230" y="170" width="300" height="150" rx="18" fill="#e63946" ${S}/>
      <rect x="60" y="110" width="170" height="210" rx="18" fill="#e63946" ${S}/>
      <rect x="95" y="140" width="100" height="70" rx="10" fill="#bde0fe"/>
      <rect x="-200" y="110" width="50" height="70" rx="6" fill="#2b2d42" ${S}/>
      <circle cx="-175" cy="78" r="26" fill="#fff" opacity=".85"/><circle cx="-130" cy="48" r="20" fill="#fff" opacity=".7"/><circle cx="-90" cy="28" r="14" fill="#fff" opacity=".55"/>
      <rect x="-230" y="225" width="300" height="20" fill="#ffd166"/>
      ${[-170, -60, 50, 160].map(x => `<circle cx="${x}" cy="325" r="38" fill="#2b2d42" ${S}/><circle cx="${x}" cy="325" r="12" fill="#ffd166"/>`).join('')}
      ${shine(-215, 182, 280, 12)}
    </g></g>` },

  { slug: 'manor-mystery', title: 'MANOR MYSTERY', c1: '#7b4fd6', c2: '#2e1a5e', art: `
    <g transform="translate(450,0)">
      <polygon points="-170,190 0,80 170,190" fill="#4a3a6b" ${S}/>
      <rect x="-150" y="190" width="300" height="190" fill="#5c4a80" ${S}/>
      ${[-110, -45, 45, 110].map(x => `<rect x="${x - 20}" y="225" width="40" height="55" rx="20" fill="#ffd166"/>`).join('')}
      <rect x="-28" y="300" width="56" height="80" rx="28" fill="#2b2d42"/>
      <rect x="85" y="95" width="34" height="70" fill="#4a3a6b" ${S}/>
    </g>
    <g transform="translate(690,250) rotate(-30)">
      <rect x="-24" y="95" width="48" height="140" rx="20" fill="#8d5b3e" ${S}/>
      <circle cx="0" cy="0" r="110" fill="#bde0fe" fill-opacity=".55" stroke="#d9b779" stroke-width="30"/>
      <circle cx="0" cy="0" r="110" fill="none" stroke="#fff" stroke-width="8"/>
      <path d="M-55,-45 A70,70 0 0 1 10,-80" stroke="#fff" stroke-width="14" fill="none" stroke-linecap="round" opacity=".8"/>
    </g>
    <text x="690" y="285" font-size="120" font-weight="900" text-anchor="middle" fill="#fff" font-family="Inter Display">?</text>` },

  { slug: 'magnet-stones', title: 'MAGNET STONES', c1: '#f25c54', c2: '#9b2226', art: `
    <g transform="translate(360,240) rotate(-20)">
      <path d="M-110,-140 L-110,20 A110,110 0 0 0 110,20 L110,-140 L50,-140 L50,20 A50,50 0 0 1 -50,20 L-50,-140 Z" fill="#e63946" ${S}/>
      <rect x="-110" y="-140" width="60" height="55" fill="#e9ecef" stroke="#fff" stroke-width="12"/>
      <rect x="50" y="-140" width="60" height="55" fill="#e9ecef" stroke="#fff" stroke-width="12"/>
    </g>
    ${[[610, 180], [700, 290], [800, 175]].map(([x, y]) => `<g><circle cx="${x}" cy="${y}" r="58" fill="#2b2d42" ${S}/><ellipse cx="${x - 18}" cy="${y - 22}" rx="20" ry="12" fill="#fff" opacity=".35"/></g>`).join('')}
    <g stroke="#fff" stroke-width="10" stroke-linecap="round" fill="none" opacity=".9"><path d="M500,170 q20,20 0,40"/><path d="M530,150 q30,40 0,80"/><path d="M560,330 q-25,15 -10,45"/></g>` },

  { slug: 'letter-grid', title: 'LETTER GRID', c1: '#2a9d8f', c2: '#1b4b5a', art: `
    ${[['P', 3, 230, -10, 225], ['L', 1, 400, -4, 205], ['A', 1, 570, 4, 205], ['Y', 3, 740, 10, 225]].map(([l, v, x, r, y]) => `
      <g transform="translate(${x},${y}) rotate(${r})"><rect x="-75" y="-80" width="150" height="160" rx="20" fill="#f7d58b" ${S}/>
      <rect x="-75" y="62" width="150" height="18" rx="6" fill="#d9a94e"/>
      <text x="0" y="40" font-size="110" font-weight="900" text-anchor="middle" fill="#3b2a10" font-family="Inter Display">${l}</text>
      <text x="50" y="58" font-size="30" font-weight="900" text-anchor="middle" fill="#3b2a10" font-family="Inter Display">${v}</text>${shine(-62, -68, 10, 120)}</g>`).join('')}
    <g transform="translate(485,370)">${['#d1495b', '#f4a6a6', '#2a9d8f', '#a8dadc', '#d1495b'].map((c, i) => `<rect x="${-130 + i * 54}" y="0" width="46" height="46" rx="8" fill="${c}" stroke="#fff" stroke-width="6"/>`).join('')}</g>` },

  { slug: 'rummy-tiles', title: 'RUMMY TILES', c1: '#27b37b', c2: '#0b5e40', art: `
    <g transform="translate(520,250) rotate(-6)"><rect x="-370" y="70" width="740" height="70" rx="16" fill="#8d5b3e" ${S}/></g>
    ${[['5', '#d62828'], ['6', '#d62828'], ['7', '#d62828'], ['☺', '#9b2ccf']].map(([t, c], i) => `
      <g transform="translate(${265 + i * 170},${235 - i * 14}) rotate(-6)"><rect x="-72" y="-105" width="144" height="200" rx="18" fill="#fdf6e3" ${S}/>
      <rect x="-72" y="80" width="144" height="15" rx="6" fill="#d8ccad"/>
      <text x="0" y="${t === '☺' ? 40 : 45}" font-size="${t === '☺' ? 110 : 130}" font-weight="900" text-anchor="middle" fill="${c}" font-family="${t === '☺' ? 'DejaVu Sans' : 'Inter Display'}">${t}</text>${shine(-60, -92, 10, 160)}</g>`).join('')}` },

  { slug: 'five-chips', title: 'FIVE CHIPS', c1: '#4c8dff', c2: '#1d3f9e', art: `
    ${[['A', '♠', '#2b2d42', -18, 300], ['K', '♥', '#d62828', 0, 440], ['J', '♦', '#d62828', 18, 580]].map(([r, s, c, rot, x]) => `
      <g transform="translate(${x},240) rotate(${rot})"><rect x="-95" y="-135" width="190" height="270" rx="22" fill="#fff" stroke="#fff" stroke-width="10"/>
      <rect x="-95" y="-135" width="190" height="270" rx="22" fill="none" stroke="#d6dbe6" stroke-width="3"/>
      <text x="-62" y="-80" font-size="48" font-weight="900" text-anchor="middle" fill="${c}" font-family="Inter Display">${r}</text>
      <text x="0" y="45" font-size="130" text-anchor="middle" fill="${c}" font-family="DejaVu Sans">${s}</text></g>`).join('')}
    ${[[760, 330, '#3a86ff'], [770, 300, '#3a86ff'], [780, 270, '#3a86ff'], [690, 180, '#ef476f'], [840, 180, '#ef476f']].map(([x, y, c]) => `
      <g><ellipse cx="${x}" cy="${y + 14}" rx="68" ry="30" fill="#000" opacity=".15"/><ellipse cx="${x}" cy="${y}" rx="68" ry="34" fill="${c}" ${S}/><ellipse cx="${x}" cy="${y}" rx="38" ry="18" fill="none" stroke="#fff" stroke-width="6" stroke-dasharray="10 8"/></g>`).join('')}` },
  { slug: 'bagh-chal', title: 'BAGH CHAL', c1: '#ff9f1c', c2: '#c2410c', art: `
    <g transform="translate(520,215) rotate(-4)"><rect x="-200" y="-200" width="400" height="400" rx="34" fill="#fff" ${S}/>
      <g stroke="#c98a4b" stroke-width="9" stroke-linecap="round">${[0, 1, 2, 3, 4].map(i => `<line x1="${-150 + i * 75}" y1="-150" x2="${-150 + i * 75}" y2="150"/><line x1="-150" y1="${-150 + i * 75}" x2="150" y2="${-150 + i * 75}"/>`).join('')}
      <line x1="-150" y1="-150" x2="150" y2="150"/><line x1="150" y1="-150" x2="-150" y2="150"/><polyline points="0,-150 150,0 0,150 -150,0 0,-150" fill="none"/></g>
      ${[[-150, -150, 't'], [150, -150, 't'], [0, 0, 'g'], [-75, 75, 'g'], [75, -75, 'g'], [-150, 150, 't'], [150, 75, 'g']].map(([x, y, k]) => `<circle cx="${x}" cy="${y}" r="40" fill="${k === 't' ? '#ff9f1c' : '#fdfbf3'}" stroke="#6b3b17" stroke-width="5"/><text x="${x}" y="${y + 17}" font-size="46" text-anchor="middle" font-family="Noto Color Emoji">${k === 't' ? '🐯' : '🐐'}</text>`).join('')}</g>
    <g transform="translate(180,300) rotate(-12)"><circle r="78" fill="#ffd166" ${S}/><text y="30" font-size="88" text-anchor="middle" font-family="Noto Color Emoji">🐯</text></g>
    <g transform="translate(860,290) rotate(10)"><circle r="70" fill="#fff" ${S}/><text y="27" font-size="78" text-anchor="middle" font-family="Noto Color Emoji">🐐</text></g>` },

  { slug: 'mahjong', title: 'MAHJONG', c1: '#22b573', c2: '#0b6b45', art: `
    ${[[-2, 0], [-1, 0], [0, 0], [1, 0], [2, 0], [-1, -1], [0, -1], [1, -1]].map(([c, l], i) => {
      const x = 520 + c * 150 + (l ? 75 : 0) - 75 * 0, y = 270 + l * 150 - (l ? 20 : 0); const kind = i % 4;
      const face = kind === 0 ? [[-28, -40], [28, -40], [0, 0], [-28, 40], [28, 40]].map(([a, b]) => `<circle cx="${a}" cy="${b}" r="20" fill="#1d70b8"/><circle cx="${a}" cy="${b}" r="8" fill="#fff"/>`).join('')
        : kind === 1 ? [-30, 0, 30].map(a => `<rect x="${a - 9}" y="-60" width="18" height="52" rx="8" fill="#1a8f4d"/><rect x="${a - 9}" y="8" width="18" height="52" rx="8" fill="#1a8f4d"/>`).join('')
        : kind === 2 ? `<rect x="-42" y="-55" width="84" height="110" rx="10" fill="none" stroke="#d62828" stroke-width="12"/><circle r="16" fill="#d62828"/>`
        : `<text y="30" font-size="84" text-anchor="middle" font-family="Noto Color Emoji">🌸</text>`;
      return `<g transform="translate(${x - (l ? 75 : 0)},${y})"><rect x="-62" y="-80" width="134" height="180" rx="18" fill="#e9dcc0" ${S}/><rect x="-68" y="-88" width="134" height="176" rx="18" fill="#fffaf0" stroke="#fff" stroke-width="8"/>${face}</g>`; }).join('')}` },

  { slug: 'shade-guess', title: 'SHADE GUESS', c1: '#8b5cf6', c2: '#4c1d95', art: `
    <g transform="translate(520,220) rotate(-3)"><rect x="-330" y="-190" width="660" height="380" rx="34" fill="#fff" ${S}/>
      ${[...Array(6)].map((_, r) => [...Array(12)].map((_, c) => `<rect x="${-300 + c * 50}" y="${-162 + r * 54}" width="46" height="50" rx="8" fill="hsl(${c * 30},${85}%,${78 - r * 9}%)"/>`).join('')).join('')}
      <rect x="${-300 + 7 * 50 - 4}" y="${-162 + 3 * 54 - 4}" width="54" height="58" rx="10" fill="none" stroke="#2b2d42" stroke-width="7"/></g>
    ${[[355, 120, '#ef476f'], [705, 240, '#06d6a0'], [470, 330, '#ffd166']].map(([x, y, c]) => `<g transform="translate(${x},${y})"><path d="M0,40 C-30,0 -34,-12 -34,-24 A34,34 0 1 1 34,-24 C34,-12 30,0 0,40Z" fill="${c}" ${S}/><circle cy="-24" r="12" fill="#fff"/></g>`).join('')}
    <g transform="translate(150,330) rotate(-10)"><rect x="-90" y="-50" width="180" height="100" rx="22" fill="#fff" ${S}/><text y="18" font-size="50" font-weight="900" text-anchor="middle" fill="#4c1d95" font-family="Inter Display">“SKY”</text></g>` },

  { slug: 'chai-stall', title: 'CHAI STALL', c1: '#f4a261', c2: '#a0522d', art: `
    <g transform="translate(520,235)"><path d="M-150,-90 L150,-90 L125,140 Q120,170 90,170 L-90,170 Q-120,170 -125,140 Z" fill="#fff" ${S}/>
      <path d="M150,-40 C230,-40 230,90 140,90" fill="none" stroke="#fff" stroke-width="34" stroke-linecap="round"/>
      <ellipse cx="0" cy="-88" rx="146" ry="26" fill="#c98a4b" stroke="#fff" stroke-width="10"/>
      <path d="M-50,-140 C-70,-180 -30,-200 -50,-240 M10,-140 C-10,-180 30,-200 10,-240 M70,-140 C50,-180 90,-200 70,-240" fill="none" stroke="#fff" stroke-width="12" stroke-linecap="round" opacity=".9"/>
      <rect x="-120" y="20" width="240" height="22" rx="10" fill="#f4a261"/></g>
    ${[[210, 140, '🍋', '#fff3b0'], [170, 320, '🌿', '#c7f0c4'], [850, 150, '🌹', '#ffd6e0'], [870, 330, '🌰', '#f1d3b3']].map(([x, y, e, c], i) => `<g transform="translate(${x},${y}) rotate(${i % 2 ? 8 : -8})"><rect x="-70" y="-70" width="140" height="140" rx="26" fill="${c}" ${S}/><text y="30" font-size="80" text-anchor="middle" font-family="Noto Color Emoji">${e}</text></g>`).join('')}` },

  { slug: 'carrom', title: 'CARROM', c1: '#e63946', c2: '#8d1b24', art: `
    <g transform="translate(520,215) scale(.74) rotate(45)"><rect x="-190" y="-190" width="380" height="380" rx="26" fill="#fff" ${S}/>
      <rect x="-160" y="-160" width="320" height="320" rx="6" fill="#f3d9a4"/>
      ${[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b]) => `<circle cx="${a * 140}" cy="${b * 140}" r="24" fill="#2b2d42"/>`).join('')}
      <circle r="62" fill="none" stroke="#8d5b3e" stroke-width="5"/></g>
    ${[[0, 0, '#e63946'], [-38, -22, '#fff'], [38, -22, '#2b2d42'], [0, 44, '#fff'], [-38, 22, '#2b2d42'], [38, 22, '#fff'], [0, -44, '#2b2d42']].map(([x, y, c]) => `<circle cx="${520 + x * .74}" cy="${215 + y * .74}" r="15" fill="${c}" stroke="#5b3a1e" stroke-width="4"/>`).join('')}
    <g transform="translate(205,320)"><circle r="62" fill="#4cc9f0" ${S}/><circle r="34" fill="none" stroke="#fff" stroke-width="7"/></g>
    <g transform="translate(850,140)"><circle r="46" fill="#2b2d42" ${S}/><circle r="22" fill="none" stroke="#fff" stroke-width="5"/></g>
    <g transform="translate(870,330)"><circle r="40" fill="#fff" ${S}/><circle r="18" fill="none" stroke="#c9a26b" stroke-width="5"/></g>` },

  { slug: 'tower-tumble', title: 'TOWER TUMBLE', c1: '#4cc9f0', c2: '#1d4e89', art: `
    <g transform="translate(520,0)">${[...Array(8)].map((_, l) => { const y = 400 - l * 46; return l % 2
      ? [0, 1].map(s => `<rect x="${-126 + s * 128}" y="${y}" width="124" height="42" rx="7" fill="${s ? '#e8b77d' : '#f0c48b'}" stroke="#fff" stroke-width="7"/>`).join('')
      : [0, 1, 2].map(s => (l === 4 && s === 1) ? '' : `<rect x="${-126 + s * 85}" y="${y}" width="82" height="42" rx="7" fill="${s === 1 ? '#f0c48b' : '#e3ad70'}" stroke="#fff" stroke-width="7"/>`).join(''); }).join('')}</g>
    <g transform="translate(720,${400 - 4 * 46 + 21}) rotate(4)"><rect x="-41" y="-21" width="82" height="42" rx="7" fill="#ffd166" stroke="#fff" stroke-width="7"/></g>
    <path d="M790,215 l60,0 m-18,-16 l18,16 l-18,16" fill="none" stroke="#fff" stroke-width="12" stroke-linecap="round" stroke-linejoin="round"/>
    <g transform="translate(210,300) rotate(-14)"><rect x="-80" y="-30" width="160" height="60" rx="10" fill="#fff" ${S}/><rect x="-60" y="-8" width="120" height="16" rx="8" fill="#e3ad70"/></g>` },

  { slug: 'critter-stack', title: 'CRITTER STACK', c1: '#7bd389', c2: '#1f7a3f', art: `
    <g transform="translate(520,0)"><rect x="-150" y="350" width="300" height="80" rx="22" fill="#8d5b3e" ${S}/>
      ${[[0, 300, 120, 80, '#fff', '🐑'], [-10, 210, 100, 76, '#a5d8ff', '🐧'], [12, 128, 130, 66, '#b5e48c', '🐢'], [-4, 50, 86, 72, '#ffd166', '🐱']].map(([x, y, w, h, c, e], i) => `<g transform="translate(${x},${y}) rotate(${[-3, 5, -6, 4][i]})"><rect x="${-w / 2}" y="${-h / 2}" width="${w}" height="${h}" rx="${h / 2.4}" fill="${c}" ${S}/><text y="${h * 0.28}" font-size="${h * 0.78}" text-anchor="middle" font-family="Noto Color Emoji">${e}</text></g>`).join('')}</g>
    <g transform="translate(210,280) rotate(-12)"><rect x="-70" y="-70" width="140" height="140" rx="28" fill="#fff" ${S}/>${pips(0, 0, 2)}</g>
    <g transform="translate(840,300) rotate(14)"><rect x="-80" y="-45" width="160" height="90" rx="38" fill="#ff9aa2" ${S}/><text y="26" font-size="68" text-anchor="middle" font-family="Noto Color Emoji">🐸</text></g>` },
];

const page = g => `<!DOCTYPE html><html><head><style>
  html,body{margin:0;width:${W}px;height:${H}px;overflow:hidden}
  .bg{position:absolute;inset:0;background:linear-gradient(160deg,${g.c1},${g.c2});}
  .chk{position:absolute;inset:0;background-image:conic-gradient(rgba(255,255,255,.07) 25%,transparent 0 50%,rgba(255,255,255,.07) 0 75%,transparent 0);background-size:156px 156px;}
  .vig{position:absolute;inset:0;background:radial-gradient(circle at 50% 30%,rgba(255,255,255,.22),transparent 55%),radial-gradient(circle at 50% 120%,rgba(0,0,0,.28),transparent 60%);}
  svg{position:absolute;left:-20px;top:22px;width:${W+40}px;height:470px;overflow:visible;filter:drop-shadow(0 14px 18px rgba(0,0,0,.28))}
  h1{position:absolute;left:0;right:0;top:500px;margin:0;text-align:center;font:900 132px/1 'Inter Display','Inter',sans-serif;color:#fff;letter-spacing:1px;white-space:nowrap;
     text-shadow:0 7px 0 rgba(0,0,0,.22),0 16px 28px rgba(0,0,0,.25)}
</style></head><body><div class="bg"></div><div class="chk"></div><div class="vig"></div>
<svg viewBox="0 0 ${W} 440">${g.art}${star(520, 10, 1.4)}${star(150, 90, .8)}${star(900, 70, 1)}${star(880, 390, .6)}</svg>
<h1><span id="t">${g.title}</span></h1>
<script>document.fonts.ready.then(()=>{const t=document.getElementById('t'),h=t.parentNode;let s=132;while(t.getBoundingClientRect().width>950&&s>60){s-=2;h.style.fontSize=s+'px';h.style.top=(505+(132-s)/2)+'px';}document.body.dataset.ok=1;});</script>
</body></html>`;

(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
  const only = process.argv.slice(2);
  for (const g of GAMES.filter(g => !only.length || only.includes(g.slug))) {
    await p.setContent(page(g)); await p.waitForSelector('body[data-ok]');
    await p.screenshot({ path: path.join(OUT, g.slug + '.png') });
    console.log('wrote', g.slug + '.png');
  }
  await b.close();
})();
