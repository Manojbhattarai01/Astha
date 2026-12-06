/* Ludo */
(function () {
  'use strict';
  const { $, store, sound, show, modal, closeModal, toast, confetti, sleep, vibrate, seg, setSeg } = G;
  const stats = store.get('stats', { wins: {}, games: 0 });
  const LV = { 1: 'Easy', 2: 'Normal', 3: 'Hard' };
  const getNum = seg($('#numSeg'), v => store.set('num', v)); setSeg($('#numSeg'), store.get('num', '4'));
  const getDiff = seg($('#diffSeg'), v => store.set('diff', v)); setSeg($('#diffSeg'), store.get('diff', '2'));
  const getSpeed = seg($('#speedSeg'), v => store.set('speed', v)); setSeg($('#speedSeg'), store.get('speed', '1'));
  function renderStats() { $('#stats').innerHTML = [1, 2, 3].map(l => `<div class="stat"><b>${stats.wins[l] || 0}</b><span>${LV[l]} wins</span></div>`).join('') + `<div class="stat"><b>${stats.games}</b><span>Games</span></div>`; }
  renderStats();

  const C = 40;
  const COL = [
    { name: 'Red', main: '#ef4444', dark: '#b91c1c', soft: '#fde2e2' },
    { name: 'Green', main: '#22c55e', dark: '#15803d', soft: '#dcfce7' },
    { name: 'Yellow', main: '#facc15', dark: '#ca8a04', soft: '#fef9c3' },
    { name: 'Blue', main: '#3b82f6', dark: '#1d4ed8', soft: '#dbeafe' }
  ];
  // 52-square track, index 0 = Red start (row 6, col 1), clockwise
  const TRACK = [];
  (function () {
    const seg = (r0, c0, dr, dc, n) => { for (let i = 0; i < n; i++) TRACK.push([r0 + dr * i, c0 + dc * i]); };
    seg(6, 1, 0, 1, 5); seg(5, 6, -1, 0, 6); seg(0, 7, 0, 1, 2);
    seg(1, 8, 1, 0, 5); seg(6, 9, 0, 1, 6); seg(7, 14, 1, 0, 2);
    seg(8, 13, 0, -1, 5); seg(9, 8, 1, 0, 6); seg(14, 7, 0, -1, 2);
    seg(13, 6, -1, 0, 5); seg(8, 5, 0, -1, 6); seg(7, 0, -1, 0, 2);
  })();
  const START = [0, 13, 26, 39];
  const SAFE = new Set([0, 8, 13, 21, 26, 34, 39, 47]);
  const HOME_COL = [k => [7, 1 + k], k => [1 + k, 7], k => [7, 13 - k], k => [13 - k, 7]];
  const YARD = [[1, 1], [1, 10], [10, 10], [10, 1]]; // top-left of 4x4 inner yard (rows, cols in cells: corner 6x6)
  const FIN = [[7, 6.1], [6.1, 7], [7, 7.9], [7.9, 7]];
  const END = 56; // progress: -1 yard, 0..50 track, 51..55 home lane, 56 home

  function cellOf(p, prog, k) {
    if (prog < 0) { const [r, c] = YARD[p]; return [r + .9 + (k >> 1) * 2.2, c + .9 + (k & 1) * 2.2]; }
    if (prog <= 50) { const [r, c] = TRACK[(START[p] + prog) % 52]; return [r + .5, c + .5]; }
    if (prog < END) { const [r, c] = HOME_COL[p](prog - 51); return [r + .5, c + .5]; }
    const [r, c] = FIN[p]; return [r + .5 + ((k >> 1) - .5) * .45 * (p % 2 ? 1 : 0) + (p % 2 ? 0 : ((k & 1) - .5) * .4), c + .5 + (p % 2 ? ((k & 1) - .5) * .45 : ((k >> 1) - .5) * .4)];
  }
  const trackIdx = (p, prog) => prog >= 0 && prog <= 50 ? (START[p] + prog) % 52 : -1;

  /* ---------- board drawing ---------- */
  function star(cx, cy, r, fill) {
    let d = ''; for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * .45 : r; d += (i ? 'L' : 'M') + (cx + Math.cos(a) * rr).toFixed(1) + ' ' + (cy + Math.sin(a) * rr).toFixed(1); }
    return `<path d="${d}Z" fill="${fill}"/>`;
  }
  function drawBoard() {
    let h = `<defs><filter id="glow" x="-50%" y="-50%" width="200%" height="200%"><feDropShadow dx="0" dy="0" stdDeviation="3" flood-color="#ffd23f"/></filter><filter id="tsh"><feDropShadow dx="1" dy="2.5" stdDeviation="1.5" flood-opacity=".35"/></filter>${COL.map((c, i) => `<radialGradient id="tg${i}" cx=".35" cy=".3"><stop offset="0" stop-color="#fff" stop-opacity=".85"/><stop offset=".35" stop-color="${c.main}"/><stop offset="1" stop-color="${c.dark}"/></radialGradient>`).join('')}</defs>`;
    // yards
    const corners = [[0, 0], [0, 9], [9, 9], [9, 0]];
    corners.forEach(([r, c], i) => {
      h += `<rect x="${c * C}" y="${r * C}" width="${6 * C}" height="${6 * C}" fill="${COL[i].main}"/>`;
      h += `<rect x="${(c + .8) * C}" y="${(r + .8) * C}" width="${4.4 * C}" height="${4.4 * C}" rx="22" fill="#fff"/>`;
      for (let k = 0; k < 4; k++) { const [yr, yc] = cellOf(i, -1, k); h += `<circle cx="${yc * C}" cy="${yr * C}" r="${C * .62}" fill="${COL[i].soft}" stroke="${COL[i].main}" stroke-width="3"/>`; }
    });
    // track cells
    TRACK.forEach(([r, c], i) => {
      let fill = '#fff';
      const owner = START.indexOf(i);
      if (owner >= 0) fill = COL[owner].main;
      h += `<rect class="cell" x="${c * C}" y="${r * C}" width="${C}" height="${C}" style="fill:${fill}"/>`;
      if (owner >= 0) h += `<path d="M${c * C + 12} ${r * C + 20}h16m-6-6l6 6-6 6" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round" transform="rotate(${[0, 90, 180, 270][owner]} ${c * C + 20} ${r * C + 20})"/>`;
      else if (SAFE.has(i)) h += star(c * C + 20, r * C + 20, 14, '#c9d3e2');
    });
    for (let p = 0; p < 4; p++) for (let k = 0; k < 5; k++) { const [r, c] = HOME_COL[p](k); h += `<rect class="cell" x="${c * C}" y="${r * C}" width="${C}" height="${C}" style="fill:${COL[p].main}"/>`; }
    // centre
    const m = 6 * C, M = 9 * C, mid = 7.5 * C;
    h += `<path d="M${m} ${m}L${mid} ${mid}L${m} ${M}Z" fill="${COL[0].main}"/><path d="M${m} ${m}L${M} ${m}L${mid} ${mid}Z" fill="${COL[1].main}"/><path d="M${M} ${m}L${M} ${M}L${mid} ${mid}Z" fill="${COL[2].main}"/><path d="M${m} ${M}L${M} ${M}L${mid} ${mid}Z" fill="${COL[3].main}"/>`;
    h += `<path d="M${m} ${m}L${M} ${M}M${M} ${m}L${m} ${M}" stroke="rgba(255,255,255,.5)" stroke-width="2"/>`;
    h += '<g id="toks"></g>';
    $('#board').innerHTML = h;
  }

  /* ---------- state ---------- */
  let S = null;
  function newGame(mode) {
    const n = +getNum();
    const seats = n === 2 ? [0, 2] : n === 3 ? [0, 1, 2] : [0, 1, 2, 3];
    const BOTN = ['', '🦊 Foxy', '🐼 Panda', '🦉 Owl'];
    S = {
      mode, lvl: +getDiff(), fast: getSpeed() === '2', seats,
      pl: seats.map((c, i) => ({ c, bot: mode === 'bot' && i > 0, name: mode === 'bot' ? (i === 0 ? 'You' : BOTN[i]) : COL[c].name, tok: [-1, -1, -1, -1], done: 0 })),
      cur: 0, dice: 0, sixes: 0, phase: 'roll', over: false, movable: []
    };
    drawBoard(); show('game'); renderTokens(); renderPlayers(); setDice(1);
    beginTurn();
  }
  const say = t => { $('#banner').textContent = t; };
  const P = () => S.pl[S.cur];
  const D = ms => S.fast ? ms * .5 : ms;
  function renderPlayers() {
    $('#plist').innerHTML = S.pl.map((p, i) => `<div class="pill${i === S.cur && !S.over ? ' turn' : ''}" style="color:${COL[p.c].dark};background:${COL[p.c].soft}">${p.name} <span class="dots">${'●'.repeat(p.done)}${'○'.repeat(4 - p.done)}</span></div>`).join('');
  }
  function renderTokens(movingKey) {
    // group by position to fan out stacked tokens
    const groups = {};
    S.pl.forEach((p, pi) => p.tok.forEach((t, k) => { if (t < 0 || t >= END) return; const key = cellOf(p.c, t, k).join(','); (groups[key] = groups[key] || []).push(pi + ':' + k); }));
    let h = '';
    const order = [];
    S.pl.forEach((p, pi) => p.tok.forEach((t, k) => order.push([pi, k])));
    order.sort((a, b) => (a[0] === S.cur) - (b[0] === S.cur));
    for (const [pi, k] of order) {
      const p = S.pl[pi], t = p.tok[k];
      let [r, c] = cellOf(p.c, t, k);
      let sc = t >= END ? .55 : 1;
      const key = r + ',' + c, g = groups[key];
      if (g && g.length > 1) { const j = g.indexOf(pi + ':' + k); const a = j / g.length * Math.PI * 2; r += Math.sin(a) * .2; c += Math.cos(a) * .2; sc = .78; }
      const can = pi === S.cur && S.movable.includes(k) && !P().bot;
      h += `<g class="tok${can ? ' can' : ''}" data-k="${k}" data-p="${pi}" style="transform:translate(${c * C}px,${r * C}px) scale(${sc})"><circle class="ring" r="14"/><ellipse cx="0" cy="11" rx="12" ry="4" fill="rgba(0,0,0,.25)"/><circle class="bodyc" r="14" fill="url(#tg${p.c})" stroke="#fff" stroke-width="3" filter="url(#tsh)"/><circle r="5.5" fill="#fff" opacity=".85"/></g>`;
    }
    $('#toks').innerHTML = h;
  }
  const PIPS = { 1: [4], 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] };
  function setDice(v) { $('#face').innerHTML = Array.from({ length: 9 }, (_, i) => `<i style="${PIPS[v].includes(i) ? '' : 'visibility:hidden'}"></i>`).join(''); }
  function diceState() {
    const d = $('#dice'), p = P();
    d.style.setProperty('--dc', COL[p.c].dark);
    const ready = S.phase === 'roll' && !p.bot && !S.over;
    d.classList.toggle('ready', ready); d.disabled = !ready;
  }

  /* ---------- rules ---------- */
  function canMove(p, k, v) { const t = p.tok[k]; if (t >= END) return false; if (t < 0) return v === 6; return t + v <= END; }
  function beginTurn() {
    if (S.over) return;
    S.phase = 'roll'; S.movable = [];
    renderPlayers(); renderTokens(); diceState();
    const p = P();
    say(p.bot ? `${p.name} is rolling…` : S.mode === 'bot' ? 'Your turn – tap the dice!' : `${COL[p.c].name}'s turn – roll!`);
    if (p.bot) setTimeout(roll, D(650));
  }
  async function roll() {
    if (S.over || S.phase !== 'roll') return;
    S.phase = 'rolling'; diceState();
    const d = $('#dice'); d.classList.remove('roll'); void d.offsetWidth; d.classList.add('roll');
    sound.play('clack');
    for (let i = 0; i < 6; i++) { setDice(1 + ((Math.random() * 6) | 0)); await sleep(D(65)); }
    const v = 1 + ((Math.random() * 6) | 0);
    S.dice = v; setDice(v); sound.play(v === 6 ? 'coin' : 'tick');
    const p = P();
    if (v === 6) { S.sixes++; if (S.sixes === 3) { say('Three 6s – turn over!'); sound.play('error'); toast('🎲 Three sixes in a row – turn lost'); await sleep(D(900)); return nextTurn(); } }
    S.movable = [0, 1, 2, 3].filter(k => canMove(p, k, v));
    if (!S.movable.length) {
      say(p.bot ? `${p.name} rolled ${v} – no move` : `Rolled ${v} – no move possible`);
      await sleep(D(900));
      return v === 6 ? beginTurn() : nextTurn();
    }
    S.phase = 'move'; renderTokens(); diceState();
    if (p.bot) { await sleep(D(450)); return moveTok(botPick(p, v)); }
    // auto move if only one choice, or all movable tokens share the same square
    const spots = new Set(S.movable.map(k => p.tok[k] < 0 ? 'y' : p.tok[k]));
    if (spots.size === 1) { say(`Rolled ${v}`); await sleep(D(380)); return moveTok(S.movable[0]); }
    say(`Rolled ${v} – tap a glowing token`);
  }
  $('#dice').onclick = () => { if (!S || S.over || P().bot || S.phase !== 'roll') return; roll(); };
  $('#board').addEventListener('click', e => {
    const g = e.target.closest('.tok'); if (!g || !S || S.over || S.phase !== 'move' || P().bot) return;
    const pi = +g.dataset.p, k = +g.dataset.k;
    if (pi !== S.cur) { sound.play('error'); return; }
    if (!S.movable.includes(k)) {
      // allow tapping a stacked token: pick any movable at that square
      const p = P(), alt = S.movable.find(m => p.tok[m] === p.tok[k]);
      if (alt === undefined) { sound.play('error'); toast(S.dice === 6 || p.tok[k] >= 0 ? 'That token cannot move' : 'Roll a 6 to leave the yard'); return; }
      return moveTok(alt);
    }
    moveTok(k);
  });

  async function moveTok(k) {
    S.phase = 'anim'; S.movable = []; diceState();
    const p = P(), v = S.dice;
    if (p.tok[k] < 0) { p.tok[k] = 0; sound.play('pop'); renderTokens(); await sleep(D(260)); }
    else {
      for (let s = 0; s < v; s++) { p.tok[k]++; sound.play('tap'); renderTokens(); await sleep(D(150)); }
    }
    let extra = v === 6, msg = '';
    const t = p.tok[k];
    if (t >= END) { p.done++; extra = true; sound.play('success'); msg = '🏠 Home! Bonus roll'; vibrate(30); }
    const ti = trackIdx(p.c, t);
    if (ti >= 0 && !SAFE.has(ti)) {
      S.pl.forEach((o, oi) => {
        if (oi === S.cur) return;
        o.tok.forEach((ot, ok) => { if (trackIdx(o.c, ot) === ti) { o.tok[ok] = -1; extra = true; msg = `💥 Captured ${o.name === 'You' ? 'your' : o.name + "'s"} token! Bonus roll`; } });
      });
      if (msg.startsWith('💥')) { sound.play('capture'); vibrate(60); }
    }
    renderTokens(); renderPlayers();
    if (msg) toast(msg);
    if (p.done === 4) return win();
    await sleep(D(250));
    if (extra) { if (v !== 6) S.sixes = 0; beginTurn(); } else nextTurn();
  }
  function nextTurn() { S.sixes = 0; S.cur = (S.cur + 1) % S.pl.length; beginTurn(); }

  /* ---------- AI ---------- */
  function threatAt(p, ti) {
    // how many opponent tokens could hit track index ti next turn (1..6 behind)
    if (ti < 0 || SAFE.has(ti)) return 0;
    let n = 0;
    S.pl.forEach(o => { if (o === p) return; o.tok.forEach(ot => { const oi = trackIdx(o.c, ot); if (oi < 0) { if (ot < 0 && START[o.c] === ti) n += .4; return; } const d = (ti - oi + 52) % 52; if (d >= 1 && d <= 6 && ot + d <= 50) n++; }); });
    return n;
  }
  function botPick(p, v) {
    const opts = S.movable;
    if (S.lvl === 1) return opts[(Math.random() * opts.length) | 0];
    const w = S.lvl === 3 ? 1.6 : 1;
    let best = opts[0], bs = -1e9;
    for (const k of opts) {
      const t0 = p.tok[k], t1 = t0 < 0 ? 0 : t0 + v, ti = trackIdx(p.c, t1), ti0 = trackIdx(p.c, t0);
      let s = 0;
      if (t0 < 0) s += 40;
      if (t1 >= END) s += 60;
      if (t1 > 50 && t0 <= 50) s += 30;
      if (ti >= 0 && !SAFE.has(ti)) S.pl.forEach(o => { if (o !== p) o.tok.forEach(ot => { if (trackIdx(o.c, ot) === ti) s += 70 + ot; }); });
      if (ti >= 0 && SAFE.has(ti)) s += 14;
      s -= threatAt(p, ti) * 28 * w;
      s += threatAt(p, ti0) * 22 * w; // escaping danger
      s += t1 * .4;
      if (S.lvl === 2) s += Math.random() * 6;
      if (s > bs) { bs = s; best = k; }
    }
    return best;
  }

  function win() {
    S.over = true; diceState(); renderPlayers();
    const p = P();
    const good = S.mode === 'pvp' || !p.bot;
    stats.games++; if (S.mode === 'bot' && !p.bot) stats.wins[S.lvl] = (stats.wins[S.lvl] || 0) + 1;
    store.set('stats', stats); renderStats();
    const title = S.mode === 'bot' ? (p.bot ? `${p.name} wins!` : 'You win! 🎉') : `${COL[p.c].name} wins!`;
    say(title);
    const rank = S.pl.slice().sort((a, b) => b.done - a.done || b.tok.reduce((x, y) => x + Math.max(0, y), 0) - a.tok.reduce((x, y) => x + Math.max(0, y), 0));
    setTimeout(() => {
      sound.play(good ? 'win' : 'lose'); if (good) confetti();
      const m = modal(`<div class="big-emoji">${good ? '🏆' : '🎲'}</div><h2>${title}</h2><p>${rank.map((r, i) => `${['🥇', '🥈', '🥉', '4️⃣'][i]} <b style="color:${COL[r.c].dark}">${r.name}</b> – ${r.done}/4 home`).join('<br>')}</p><div class="actions"><button class="btn" id="ag">Play again</button><button class="btn secondary" id="mn">Menu</button></div>`, { dismissable: false });
      m.querySelector('#ag').onclick = () => { closeModal(m); newGame(S.mode); };
      m.querySelector('#mn').onclick = () => { closeModal(m); show('menu'); };
    }, 700);
  }
  document.addEventListener('keydown', e => { if ((e.key === ' ' || e.key === 'Enter') && S && document.getElementById('game').classList.contains('active') && !document.querySelector('.modal-back')) { e.preventDefault(); $('#dice').click(); } });
  $('#btnBot').onclick = () => { sound.play('pop'); newGame('bot'); };
  $('#btnPvp').onclick = () => { sound.play('pop'); newGame('pvp'); };
  $('#btnHome').onclick = () => { sound.play('tap'); if (S) S.over = true; show('menu'); };
})();
