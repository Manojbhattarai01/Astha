/* Word Search */
(function () {
  'use strict';
  const { $, store, sound, show, modal, closeModal, toast, confetti, vibrate, seg, setSeg, rng, shuffle, todayKey, daySeed, fmtTime, passScreen } = G;
  const THEMES = {
    'Animals 🦁': 'LION TIGER ZEBRA GIRAFFE MONKEY PANDA KOALA RABBIT FOX WOLF BEAR CAMEL HORSE OTTER MOOSE SLOTH LEMUR BISON',
    'Ocean 🐳': 'WHALE SHARK DOLPHIN OCTOPUS CORAL SQUID CRAB LOBSTER SEAL TURTLE WAVE TIDE REEF SHELL STARFISH OYSTER',
    'Space 🚀': 'PLANET STAR COMET ROCKET ORBIT GALAXY MOON SATURN MARS VENUS NEBULA ASTEROID METEOR ECLIPSE COSMOS ALIEN',
    'Fruits 🍓': 'APPLE BANANA MANGO GRAPE LEMON CHERRY PEACH PLUM KIWI MELON PAPAYA GUAVA LIME ORANGE PEAR APRICOT BERRY',
    'Sports ⚽': 'SOCCER TENNIS HOCKEY GOLF RUGBY CRICKET BOXING SKIING ROWING KARATE SURFING CYCLING ARCHERY DIVING JUDO SKATING',
    'Weather ⛅': 'RAIN SNOW STORM CLOUD SUNNY WINDY THUNDER FOG HAIL BREEZE FROST RAINBOW TORNADO DRIZZLE HUMID SLEET',
    'Kitchen 🍳': 'SPOON FORK KNIFE PLATE BOWL OVEN KETTLE TOASTER PAN POT LADLE WHISK GRATER FRIDGE APRON BLENDER',
    'Music 🎸': 'GUITAR PIANO VIOLIN DRUMS FLUTE TRUMPET CELLO HARP BANJO SONG MELODY RHYTHM CHORUS TEMPO OPERA BAND',
    'Garden 🌻': 'FLOWER TULIP ROSE DAISY LILY SEED SOIL SHOVEL RAKE HOSE BEE WORM POND FENCE BENCH IVY HEDGE ORCHID',
    'Travel ✈️': 'PLANE TRAIN HOTEL TICKET PASSPORT MAP SUITCASE BEACH TOUR CRUISE AIRPORT VISA CAMERA JOURNEY ROUTE GUIDE',
    'Colors 🎨': 'RED BLUE GREEN YELLOW PURPLE ORANGE PINK BROWN BLACK WHITE GREY CYAN MAGENTA TEAL MAROON VIOLET INDIGO BEIGE',
    'School 🎒': 'PENCIL ERASER RULER BOOK DESK TEACHER LESSON CLASS EXAM MATH SCIENCE HISTORY CHALK RECESS LIBRARY NOTEBOOK',
    'Insects 🐞': 'ANT BEE BEETLE MOTH WASP FLY CRICKET LOCUST TERMITE FLEA LADYBUG FIREFLY HORNET MANTIS CICADA APHID',
    'Birds 🦜': 'EAGLE PARROT ROBIN SPARROW OWL CROW PIGEON SWAN DUCK GOOSE HERON FALCON HAWK PENGUIN TOUCAN FINCH CRANE',
    'Desserts 🍰': 'CAKE COOKIE PIE TART BROWNIE MUFFIN DONUT PUDDING FUDGE CANDY TOFFEE WAFFLE CUSTARD SUNDAE CREPE MOUSSE',
    'Camping ⛺': 'TENT FIRE LANTERN COMPASS HIKING TRAIL FOREST RIVER CANOE BACKPACK SLEEPING MARSHMALLOW STARS ROPE AXE CABIN'
  };
  const NAMES = Object.keys(THEMES);
  const COLORS = ['#ff6b6b', '#4c8dff', '#ffb020', '#2fbf71', '#a066ff', '#ff7ad9', '#14b8a6', '#ff8a3c', '#5b6cff', '#e5484d', '#00a3c4', '#8bc34a'];
  const DIFF = { 1: { n: 8, words: 6, dirs: [[0, 1], [1, 0]] }, 2: { n: 10, words: 8, dirs: [[0, 1], [1, 0], [1, 1], [-1, 1]] }, 3: { n: 12, words: 10, dirs: [[0, 1], [1, 0], [1, 1], [-1, 1], [0, -1], [-1, 0], [-1, -1], [1, -1]] } };
  const LV = { 1: 'Easy', 2: 'Normal', 3: 'Hard' };
  const st = store.get('stats', { solved: 0, best: {}, daily: {}, streak: 0, lastDaily: '' });
  const save = () => store.set('stats', st);
  const getDiff = seg($('#diffSeg'), v => store.set('diff', v)); setSeg($('#diffSeg'), store.get('diff', '2'));
  const sel = $('#themeSel');
  sel.innerHTML = '<option value="*">🎲 Random theme</option>' + NAMES.map(n => `<option>${n}</option>`).join('');
  sel.value = store.get('theme', '*'); sel.onchange = () => { store.set('theme', sel.value); sound.play('tap'); };
  function renderStats() {
    $('#dailyDone').textContent = st.daily[todayKey()] ? '✅' : '';
    $('#stats').innerHTML = `<div class="stat"><b>${st.solved}</b><span>Puzzles solved</span></div>` + [1, 2, 3].map(l => `<div class="stat"><b>${st.best[l] ? fmtTime(st.best[l]) : '–'}</b><span>Best ${LV[l]}</span></div>`).join('') + `<div class="stat"><b>${st.streak || 0}</b><span>Daily streak 🔥</span></div>`;
  }
  renderStats();

  /* ---------- generator ---------- */
  function generate(theme, lvl, rand) {
    const D = DIFF[lvl], N = D.n;
    for (let tries = 0; tries < 40; tries++) {
      const pool = shuffle(THEMES[theme].split(' ').filter(w => w.length <= N), rand).slice(0, D.words).sort((a, b) => b.length - a.length);
      const g = Array.from({ length: N * N }, () => '');
      const placed = [];
      let ok = true;
      for (const w of pool) {
        let done = false;
        for (let k = 0; k < 300 && !done; k++) {
          const [dr, dc] = D.dirs[(rand() * D.dirs.length) | 0];
          const r0 = (rand() * N) | 0, c0 = (rand() * N) | 0;
          const r1 = r0 + dr * (w.length - 1), c1 = c0 + dc * (w.length - 1);
          if (r1 < 0 || r1 >= N || c1 < 0 || c1 >= N) continue;
          let fit = true, overlap = 0;
          for (let i = 0; i < w.length; i++) { const ch = g[(r0 + dr * i) * N + c0 + dc * i]; if (ch && ch !== w[i]) { fit = false; break; } if (ch) overlap++; }
          if (!fit || overlap === w.length) continue;
          for (let i = 0; i < w.length; i++) g[(r0 + dr * i) * N + c0 + dc * i] = w[i];
          placed.push({ w, r0, c0, r1, c1 }); done = true;
        }
        if (!done) { ok = false; break; }
      }
      if (!ok) continue;
      const AB = 'EEEAAAIIOOUTTRRSSNNLLDCMHPBGKWYFVZXQJ';
      for (let i = 0; i < g.length; i++) if (!g[i]) g[i] = AB[(rand() * AB.length) | 0];
      return { N, g, words: placed.sort((a, b) => a.w.localeCompare(b.w)) };
    }
    return null;
  }

  /* ---------- game ---------- */
  let S = null;
  const grid = $('#grid'), marks = $('#marks'), board = $('#board');
  function start(mode, daily) {
    const lvl = daily ? 2 : +getDiff();
    const rand = daily ? rng(daySeed() * 7 + 3) : Math.random;
    const theme = daily ? NAMES[daySeed() % NAMES.length] : (sel.value === '*' ? NAMES[(Math.random() * NAMES.length) | 0] : sel.value);
    const P = generate(theme, lvl, rand);
    S = { ...P, mode, daily, lvl, theme, found: [], t0: Date.now(), penalty: 0, over: false, turn: 0, score: [0, 0], anchor: null, drag: null };
    $('#themePill').textContent = daily ? '📅 ' + theme : theme;
    grid.style.gridTemplateColumns = `repeat(${S.N}, 1fr)`; grid.style.gridTemplateRows = `repeat(${S.N}, 1fr)`;
    grid.innerHTML = S.g.map((ch, i) => `<div data-i="${i}">${ch}</div>`).join('');
    show('game'); resize(); renderList(); drawMarks(); hud();
    $('#btnHint').style.display = mode === 'pvp' ? 'none' : '';
    say(mode === 'pvp' ? "Player 1's turn – find a word!" : `Find ${S.words.length} words`);
    clearInterval(S.tm); if (mode === 'solo') S.tm = setInterval(hud, 1000);
  }
  function resize() { if (!S) return; const w = grid.clientWidth || 300; grid.style.setProperty('--fs', Math.round(w / S.N * .52)); marks.setAttribute('viewBox', `0 0 ${S.N} ${S.N}`); }
  window.addEventListener('resize', () => { resize(); });
  const elapsed = () => Math.floor((Date.now() - S.t0) / 1000) + S.penalty;
  function hud() {
    if (!S) return;
    if (S.mode === 'pvp') {
      $('#pA').className = 'pill p1' + (S.turn === 0 && !S.over ? ' turn' : ''); $('#pA').textContent = 'P1 ' + S.score[0];
      $('#pB').className = 'pill p2' + (S.turn === 1 && !S.over ? ' turn' : ''); $('#pB').textContent = 'P2 ' + S.score[1];
    } else {
      $('#pA').className = 'pill'; $('#pA').textContent = '⏱ ' + fmtTime(S.over ? S.final : elapsed());
      $('#pB').className = 'pill'; $('#pB').textContent = `${S.found.length}/${S.words.length}`;
    }
  }
  const say = t => { $('#banner').textContent = t; };
  function renderList(popWord) {
    $('#list').innerHTML = S.words.map(x => { const f = S.found.find(y => y.w === x.w); return `<span class="${f ? 'done' : ''}${popWord === x.w ? ' pop' : ''}" ${f ? `style="background:${f.color}"` : ''}>${x.w}</span>`; }).join('');
  }
  function drawMarks(cur) {
    let h = S.found.map(f => `<line class="found" x1="${f.c0 + .5}" y1="${f.r0 + .5}" x2="${f.c1 + .5}" y2="${f.r1 + .5}" stroke="${f.color}" stroke-width=".78"/>`).join('');
    if (cur) h += `<line class="cur" x1="${cur.c0 + .5}" y1="${cur.r0 + .5}" x2="${cur.c1 + .5}" y2="${cur.r1 + .5}" stroke-width=".78"/>`;
    marks.innerHTML = h;
    grid.querySelectorAll('.on').forEach(e => e.classList.remove('on'));
    if (cur) cellsOf(cur).forEach(i => grid.children[i].classList.add('on'));
  }
  function cellsOf(s) {
    const dr = Math.sign(s.r1 - s.r0), dc = Math.sign(s.c1 - s.c0), n = Math.max(Math.abs(s.r1 - s.r0), Math.abs(s.c1 - s.c0));
    const out = []; for (let k = 0; k <= n; k++) out.push((s.r0 + dr * k) * S.N + s.c0 + dc * k); return out;
  }
  function cellAt(x, y) {
    const r = grid.getBoundingClientRect();
    const c = Math.floor((x - r.left) / r.width * S.N), rr = Math.floor((y - r.top) / r.height * S.N);
    return { r: Math.max(0, Math.min(S.N - 1, rr)), c: Math.max(0, Math.min(S.N - 1, c)) };
  }
  function snap(a, b) {
    let dr = b.r - a.r, dc = b.c - a.c;
    const adr = Math.abs(dr), adc = Math.abs(dc);
    if (adr > adc * 2) dc = 0; else if (adc > adr * 2) dr = 0; else { const m = Math.max(adr, adc); dr = Math.sign(dr) * m; dc = Math.sign(dc) * m; }
    let r1 = a.r + dr, c1 = a.c + dc;
    // clamp keeping the direction
    while (r1 < 0 || r1 >= S.N || c1 < 0 || c1 >= S.N) { r1 -= Math.sign(dr); c1 -= Math.sign(dc); }
    return { r0: a.r, c0: a.c, r1, c1 };
  }
  let lastCells = 0;
  board.addEventListener('pointerdown', e => {
    if (!S || S.over) return;
    const a = cellAt(e.clientX, e.clientY);
    if (S.anchor) { const s = snap(S.anchor, a); S.anchor = null; S.drag = null; if (s.r0 === s.r1 && s.c0 === s.c1) { drawMarks(); return; } drawMarks(s); return submit(s); }
    S.drag = { a, s: { r0: a.r, c0: a.c, r1: a.r, c1: a.c }, moved: false };
    lastCells = 1; drawMarks(S.drag.s); sound.play('tap');
    try { board.setPointerCapture(e.pointerId); } catch (_) { }
  });
  board.addEventListener('pointermove', e => {
    if (!S || !S.drag) return;
    const b = cellAt(e.clientX, e.clientY), s = snap(S.drag.a, b);
    if (s.r1 !== S.drag.s.r1 || s.c1 !== S.drag.s.c1) {
      S.drag.s = s; S.drag.moved = true; drawMarks(s);
      const n = cellsOf(s).length; if (n !== lastCells) { lastCells = n; sound.play('tick'); }
    }
  });
  const up = () => {
    if (!S || !S.drag) return;
    const d = S.drag; S.drag = null;
    if (!d.moved || (d.s.r0 === d.s.r1 && d.s.c0 === d.s.c1)) { S.anchor = d.a; say('Now tap the last letter'); return; }
    submit(d.s);
  };
  board.addEventListener('pointerup', up); board.addEventListener('pointercancel', up);

  function submit(s) {
    const txt = cellsOf(s).map(i => S.g[i]).join('');
    const rev = txt.split('').reverse().join('');
    const hit = S.words.find(x => !S.found.some(f => f.w === x.w) && (x.w === txt || x.w === rev));
    if (hit) {
      const color = S.mode === 'pvp' ? (S.turn === 0 ? '#4c8dff' : '#ff6b8b') : COLORS[S.found.length % COLORS.length];
      S.found.push({ ...s, w: hit.w, color, by: S.turn });
      if (S.mode === 'pvp') S.score[S.turn]++;
      sound.play(S.found.length === S.words.length ? 'success' : 'good'); vibrate(20);
      drawMarks(); renderList(hit.w); hud();
      if (S.found.length === S.words.length) return finish();
      const left = S.words.length - S.found.length;
      say(S.mode === 'pvp' ? `Player ${S.turn + 1} found ${hit.w}! Go again` : `${hit.w}! ${left} to go`);
    } else {
      sound.play('error'); drawMarks();
      if (S.mode === 'pvp') { S.turn = 1 - S.turn; hud(); say(`Missed! Player ${S.turn + 1}'s turn`); }
      else say(txt.length > 1 ? 'Not on the list – keep looking' : '');
    }
  }
  function finish() {
    S.over = true; clearInterval(S.tm); S.final = elapsed(); hud();
    let title, sub = '', emoji = '🏆';
    if (S.mode === 'pvp') {
      const [a, b] = S.score; title = a === b ? "It's a tie!" : `Player ${a > b ? 1 : 2} wins!`; emoji = a === b ? '🤝' : '🏆';
      sub = `<b style="color:var(--p1)">P1 ${a}</b> · <b style="color:var(--p2)">P2 ${b}</b>`;
    } else {
      st.solved++;
      const prev = st.best[S.lvl], rec = !S.daily && (!prev || S.final < prev);
      if (rec) st.best[S.lvl] = S.final;
      if (S.daily) {
        const k = todayKey();
        if (!st.daily[k]) { const y = new Date(); y.setDate(y.getDate() - 1); const yk = y.getFullYear() + '-' + String(y.getMonth() + 1).padStart(2, '0') + '-' + String(y.getDate()).padStart(2, '0'); st.streak = st.lastDaily === yk ? (st.streak || 0) + 1 : 1; st.lastDaily = k; st.daily[k] = S.final; }
      }
      save(); renderStats();
      title = S.daily ? 'Daily puzzle solved!' : 'All words found!';
      sub = `Time <b>${fmtTime(S.final)}</b>${rec ? ' · 🎉 New best!' : ''}${S.daily ? ` · streak ${st.streak} 🔥` : ''}`;
    }
    say(title);
    setTimeout(() => {
      sound.play('win'); confetti();
      const m = modal(`<div class="big-emoji">${emoji}</div><h2>${title}</h2><p>${sub}</p><div class="actions"><button class="btn" id="ag">${S.daily ? 'Play a random puzzle' : 'New puzzle'}</button><button class="btn secondary" data-close>View grid</button><button class="btn secondary" id="mn">Menu</button></div>`);
      m.querySelector('#ag').onclick = () => { closeModal(m); start(S.mode === 'pvp' ? 'pvp' : 'solo', false); };
      m.querySelector('#mn').onclick = () => { closeModal(m); show('menu'); };
    }, 600);
  }
  $('#btnHint').onclick = () => {
    if (!S || S.over || S.mode === 'pvp') return;
    const left = S.words.filter(x => !S.found.some(f => f.w === x.w));
    if (!left.length) return;
    const x = left[(Math.random() * left.length) | 0];
    const el = grid.children[x.r0 * S.N + x.c0]; el.classList.remove('hint'); void el.offsetWidth; el.classList.add('hint');
    setTimeout(() => el.classList.remove('hint'), 2600);
    S.penalty += 15; hud(); sound.play('reveal'); toast(`"${x.w}" starts here (+15s)`);
  };
  $('#btnNew').onclick = () => { if (!S) return; sound.play('whoosh'); start(S.mode, S.daily); };
  $('#btnSolo').onclick = () => { sound.play('pop'); start('solo', false); };
  $('#btnDaily').onclick = () => { sound.play('pop'); start('solo', true); };
  $('#btnPvp').onclick = async () => { sound.play('pop'); start('pvp', false); };
  $('#btnHome').onclick = () => { sound.play('tap'); if (S) { S.over = true; clearInterval(S.tm); } renderStats(); show('menu'); };
})();
