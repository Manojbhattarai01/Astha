/* Minesweeper + Mine Hunt */
(function () {
  'use strict';
  const { $, store, sound, show, modal, closeModal, toast, passScreen, confetti, sleep, vibrate, seg, setSeg, shuffle } = G;
  const LEVELS = { beginner: [9, 9, 10], intermediate: [16, 16, 40], expert: [30, 16, 99] }; // cols, rows, mines
  const stats = store.get('stats', { best: {}, wins: {}, played: 0, huntWins: 0 });
  const getDiff = seg($('#diffSeg'), v => store.set('diff', v)); setSeg($('#diffSeg'), store.get('diff', 'beginner'));
  const getBot = seg($('#botSeg'), v => store.set('bot', v)); setSeg($('#botSeg'), store.get('bot', 'normal'));
  function renderStats() {
    const b = stats.best;
    $('#stats').innerHTML = `<div class="stat"><b>${b.beginner != null ? b.beginner + 's' : '–'}</b><span>Beginner</span></div><div class="stat"><b>${b.intermediate != null ? b.intermediate + 's' : '–'}</b><span>Medium</span></div><div class="stat"><b>${b.expert != null ? b.expert + 's' : '–'}</b><span>Expert</span></div><div class="stat"><b>${stats.huntWins}</b><span>Hunt wins</span></div>`;
  }
  renderStats();

  let S = null, timerId = null;
  const field = $('#field');

  function neighbors(i) {
    const { W, H } = S, r = (i / W) | 0, c = i % W, out = [];
    for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) {
      if (!dr && !dc) continue;
      const rr = r + dr, cc = c + dc;
      if (rr >= 0 && rr < H && cc >= 0 && cc < W) out.push(rr * W + cc);
    }
    return out;
  }

  function newGame(mode, opts) {
    let W, H, M;
    if (mode === 'classic') {
      [W, H, M] = LEVELS[opts.diff];
      if (opts.diff === 'expert' && innerWidth < 700) [W, H] = [H, W]; // portrait on phones
    } else { W = 16; H = 16; M = 51; }
    S = Object.assign({ mode, W, H, M, mines: null, open: new Uint8Array(W * H), flag: new Uint8Array(W * H), cnt: null, over: false, started: false, time: 0, flagMode: false, turn: 0, caps: [0, 0], cap: new Int8Array(W * H).fill(-1), busy: false, last: -1 }, opts);
    if (mode !== 'classic') placeMines(-1); // duel: no first-click guarantee needed
    const avail = Math.min(($('#main').clientWidth || innerWidth) - 16, 720);
    const cs = Math.max(mode === 'classic' && opts.diff !== 'beginner' ? 22 : 26, Math.min(44, Math.floor(avail / W)));
    field.style.setProperty('--cs', cs + 'px');
    field.style.gridTemplateColumns = `repeat(${W}, ${cs}px)`;
    let h = '';
    for (let i = 0; i < W * H; i++) { const r = (i / W) | 0, c = i % W; h += `<div class="m-c ${(r + c) % 2 ? 'alt' : ''}" data-i="${i}"></div>`; }
    field.innerHTML = h;
    const duel = mode !== 'classic';
    $('#classicHud').classList.toggle('hidden', duel);
    $('#duelHud').classList.toggle('hidden', !duel);
    $('#banner').classList.toggle('hidden', !duel);
    $('#msTools').classList.toggle('hidden', duel);
    if (duel) { $('#dn0').textContent = mode === 'bot' ? 'You' : 'P1'; $('#dn1').textContent = mode === 'bot' ? '🤖 Bot' : 'P2'; }
    $('#faceBtn').textContent = '🙂';
    setFlagMode(false);
    clearInterval(timerId);
    timerId = setInterval(() => { if (S.started && !S.over && S.mode === 'classic' && document.visibilityState === 'visible' && $('#game').classList.contains('active')) { S.time++; $('#timer').textContent = '⏱ ' + S.time; } }, 1000);
    show('game');
    render();
  }

  function placeMines(safe) {
    const { W, H, M } = S;
    const forbid = new Set(safe >= 0 ? [safe, ...neighbors(safe)] : []);
    const cells = shuffle([...Array(W * H).keys()].filter(i => !forbid.has(i)));
    S.mines = new Uint8Array(W * H);
    cells.slice(0, M).forEach(i => S.mines[i] = 1);
    S.cnt = new Uint8Array(W * H);
    for (let i = 0; i < W * H; i++) S.cnt[i] = neighbors(i).reduce((a, j) => a + S.mines[j], 0);
  }

  function render() {
    const cells = field.children;
    for (let i = 0; i < S.W * S.H; i++) {
      const el = cells[i];
      const r = (i / S.W) | 0, c = i % S.W;
      let cls = 'm-c' + ((r + c) % 2 ? ' alt' : '');
      let txt = '';
      if (S.cap[i] >= 0) cls += ' mine cap' + S.cap[i];
      else if (S.open[i]) {
        cls += ' open';
        if (S.mines[i]) cls += ' mine' + (S.boom === i ? ' boom' : '');
        else if (S.cnt[i]) { cls += ' n' + S.cnt[i]; txt = S.cnt[i]; }
      } else if (S.flag[i]) cls += S.over && !S.mines[i] ? ' wrongflag' : ' flag';
      else if (S.over && S.mines && S.mines[i] && S.mode === 'classic') cls += ' open mine';
      if (i === S.last && S.mode !== 'classic') cls += ' lastmove';
      if (el.className !== cls) el.className = cls;
      if (el.textContent !== String(txt)) el.textContent = txt;
    }
    if (S.mode === 'classic') {
      $('#minesLeft').textContent = '💣 ' + (S.M - S.flag.reduce((a, b) => a + b, 0));
      $('#timer').textContent = '⏱ ' + S.time;
    } else {
      $('#ds0').textContent = S.caps[0]; $('#ds1').textContent = S.caps[1];
      $('#d0').classList.toggle('turn', S.turn === 0 && !S.over);
      $('#d1').classList.toggle('turn', S.turn === 1 && !S.over);
      const left = S.M - S.caps[0] - S.caps[1];
      $('#dneed').textContent = `💣 ${left} left`;
    }
  }

  /* ---------- Input ---------- */
  let press = null;
  field.addEventListener('contextmenu', e => e.preventDefault());
  field.addEventListener('pointerdown', e => {
    const c = e.target.closest('.m-c'); if (!c || !S || S.over) return;
    if (e.button === 2) { if (S.mode === 'classic') toggleFlag(+c.dataset.i); return; }
    press = { i: +c.dataset.i, t: setTimeout(() => { if (press && S.mode === 'classic') { toggleFlag(press.i); press.done = true; } }, 380), x: e.clientX, y: e.clientY };
    if (S.mode === 'classic' && !S.over) $('#faceBtn').textContent = '😮';
  });
  field.addEventListener('pointermove', e => { if (press && Math.hypot(e.clientX - press.x, e.clientY - press.y) > 12) { clearTimeout(press.t); press = null; } });
  window.addEventListener('pointerup', e => {
    if (S && S.mode === 'classic' && !S.over) $('#faceBtn').textContent = '🙂';
    if (!press) return;
    clearTimeout(press.t);
    const p = press; press = null;
    if (p.done || e.button === 2) return;
    tap(p.i);
  });

  function setFlagMode(v) {
    if (S) S.flagMode = v;
    $('#modeBtn .dig').classList.toggle('on', !v); $('#modeBtn .flag').classList.toggle('on', v);
  }
  $('#modeBtn').onclick = () => { setFlagMode(!S.flagMode); sound.play('tap'); };
  document.addEventListener('keydown', e => { if (e.key === 'f' && S && S.mode === 'classic') setFlagMode(!S.flagMode); });

  function toggleFlag(i) {
    if (S.over || S.open[i]) return;
    S.flag[i] ^= 1;
    sound.play(S.flag[i] ? 'mark' : 'erase'); vibrate(25);
    render();
  }

  function tap(i) {
    if (!S || S.over || S.busy) return;
    if (S.mode === 'classic') {
      if (S.flagMode && !S.open[i]) return toggleFlag(i);
      if (S.flag[i]) return;
      if (!S.started) { placeMines(i); S.started = true; }
      if (S.open[i]) return chord(i);
      dig(i);
      checkClassic(i);
    } else {
      if (S.mode === 'bot' && S.turn === 1) return;
      if (S.open[i] || S.cap[i] >= 0) return;
      duelDig(S.turn, i);
    }
  }

  function flood(i) {
    const stack = [i]; let opened = 0;
    while (stack.length) {
      const k = stack.pop();
      if (S.open[k] || S.flag[k] || S.cap[k] >= 0) continue;
      S.open[k] = 1; opened++;
      if (S.cnt[k] === 0 && !S.mines[k]) neighbors(k).forEach(n => { if (!S.open[n]) stack.push(n); });
    }
    return opened;
  }

  function dig(i) {
    if (S.mines[i]) { S.open[i] = 1; S.boom = i; return; }
    const n = flood(i);
    sound.play(n > 6 ? 'whoosh' : 'pop');
  }
  function chord(i) {
    if (!S.cnt[i]) return;
    const nb = neighbors(i);
    const flags = nb.filter(n => S.flag[n]).length;
    if (flags !== S.cnt[i]) { sound.play('tap'); return; }
    let hitMine = -1;
    nb.forEach(n => { if (!S.open[n] && !S.flag[n]) { if (S.mines[n]) hitMine = n; else flood(n); } });
    if (hitMine >= 0) { S.open[hitMine] = 1; S.boom = hitMine; }
    else sound.play('whoosh');
    checkClassic(hitMine);
  }
  function checkClassic(i) {
    if (S.boom >= 0 && S.boom != null) {
      S.over = true; render();
      sound.play('boom'); vibrate([100, 50, 200]);
      $('#faceBtn').textContent = '😵';
      field.animate([{ transform: 'translate(-6px,3px)' }, { transform: 'translate(5px,-4px)' }, { transform: 'none' }], 300);
      stats.played++; store.set('stats', stats);
      setTimeout(() => endModal(false), 1100);
      return;
    }
    render();
    let closed = 0; for (let k = 0; k < S.W * S.H; k++) if (!S.open[k]) closed++;
    if (closed === S.M) {
      S.over = true;
      for (let k = 0; k < S.W * S.H; k++) if (S.mines[k]) S.flag[k] = 1;
      render();
      $('#faceBtn').textContent = '😎';
      stats.played++; stats.wins[S.diff] = (stats.wins[S.diff] || 0) + 1;
      let rec = false;
      if (stats.best[S.diff] == null || S.time < stats.best[S.diff]) { stats.best[S.diff] = S.time; rec = true; }
      store.set('stats', stats); renderStats();
      sound.play('win'); confetti(); vibrate([30, 30, 60]);
      setTimeout(() => endModal(true, rec), 900);
    }
  }
  function endModal(won, rec) {
    const m = modal(`<div class="big-emoji">${won ? '😎' : '💥'}</div><h2>${won ? 'Field cleared!' : 'Boom!'}</h2><p>${won ? `Time: <b>${S.time}s</b>${rec ? ' · 🏅 New best!' : ''}` : 'You stepped on a mine. Try again?'}</p><div class="actions"><button class="btn" id="ag">${won ? 'Play again' : 'Try again'}</button><button class="btn secondary" id="mn">Menu</button><button class="btn secondary" data-close>View board</button></div>`, { dismissable: true });
    m.querySelector('#ag').onclick = () => { closeModal(m); newGame('classic', { diff: S.diff }); };
    m.querySelector('#mn').onclick = () => { closeModal(m); show('menu'); };
  }
  $('#faceBtn').onclick = () => { sound.play('whoosh'); newGame('classic', { diff: S.diff }); };

  /* ---------- Mine Hunt ---------- */
  const name = p => S.mode === 'bot' ? (p === 0 ? 'You' : 'Bot') : 'Player ' + (p + 1);
  const NEED = 26;
  function say(t) { $('#banner').textContent = t; }

  async function duelDig(p, i) {
    S.busy = true; S.last = i;
    if (S.mines[i]) {
      S.cap[i] = p; S.caps[p]++;
      sound.play('coin'); vibrate(40);
      render();
      if (S.caps[p] >= NEED) return duelEnd(p);
      say(`💣 ${name(p)} captured a mine! ${p === 0 && S.mode === 'bot' ? 'Go again!' : 'Again!'}`);
      await sleep(350);
    } else {
      const n = flood(i);
      sound.play(n > 6 ? 'whoosh' : 'pop');
      S.turn = 1 - p;
      render();
      if (S.mode === 'pvp') say(`${name(S.turn)}'s turn – find a mine!`);
      else say(S.turn === 0 ? 'Your turn – find a mine!' : '🤖 Bot is scanning…');
      await sleep(250);
    }
    S.busy = false;
    if (S.mode === 'bot' && S.turn === 1) botMove();
  }

  function analyze() {
    // returns { sure: Set of certain mines, safe: Set, prob: Map }
    const { W, H } = S, N = W * H;
    const known = i => S.cap[i] >= 0; // captured mines are known
    const unknown = i => !S.open[i] && S.cap[i] < 0;
    const sure = new Set(), safe = new Set();
    let changed = true;
    while (changed) {
      changed = false;
      for (let i = 0; i < N; i++) {
        if (!S.open[i] || S.mines[i] || !S.cnt[i]) continue;
        const nb = neighbors(i);
        const unk = nb.filter(n => unknown(n) && !sure.has(n) && !safe.has(n));
        const mk = nb.filter(n => known(n) || sure.has(n)).length;
        const need = S.cnt[i] - mk;
        if (!unk.length) continue;
        if (need === unk.length) { unk.forEach(n => sure.add(n)); changed = true; }
        else if (need === 0) { unk.forEach(n => safe.add(n)); changed = true; }
      }
    }
    const prob = new Map();
    const totalUnknown = [...Array(N).keys()].filter(i => unknown(i) && !sure.has(i) && !safe.has(i));
    const minesLeft = S.M - S.caps[0] - S.caps[1] - sure.size;
    const base = totalUnknown.length ? minesLeft / totalUnknown.length : 0;
    totalUnknown.forEach(i => prob.set(i, base));
    for (let i = 0; i < N; i++) {
      if (!S.open[i] || S.mines[i] || !S.cnt[i]) continue;
      const nb = neighbors(i);
      const unk = nb.filter(n => prob.has(n));
      const mk = nb.filter(n => known(n) || sure.has(n)).length;
      const need = S.cnt[i] - mk;
      if (unk.length) unk.forEach(n => prob.set(n, Math.max(prob.get(n) === base ? 0 : prob.get(n), need / unk.length)));
    }
    return { sure, safe, prob, unknownCells: totalUnknown };
  }

  async function botMove() {
    await sleep(600 + Math.random() * 500);
    if (!S || S.over || S.mode !== 'bot') return;
    const lvl = S.botLevel;
    const a = analyze();
    let target = -1;
    if (a.sure.size && (lvl !== 'easy' || Math.random() < .5)) target = [...a.sure][(Math.random() * a.sure.size) | 0];
    if (target < 0) {
      const cand = [...a.prob.entries()];
      if (lvl === 'easy' || !cand.length) {
        const pool = cand.length ? cand.map(x => x[0]) : a.unknownCells.concat([...a.safe]);
        target = pool[(Math.random() * pool.length) | 0];
      } else {
        shuffle(cand);
        cand.sort((x, y) => y[1] - x[1]);
        target = cand[0][0];
        // normal bot is a little sloppy
        if (lvl === 'normal' && Math.random() < .25) target = cand[Math.min(cand.length - 1, (Math.random() * 6) | 0)][0];
      }
    }
    if (target == null || target < 0) { const u = a.unknownCells.concat([...a.safe]); target = u[(Math.random() * u.length) | 0]; }
    duelDig(1, target);
  }

  function duelEnd(w) {
    S.over = true; render();
    if (S.mode === 'bot' && w === 0) { stats.huntWins++; store.set('stats', stats); renderStats(); }
    const good = S.mode === 'pvp' || w === 0;
    sound.play(good ? 'win' : 'lose'); if (good) confetti();
    say(`${name(w)} ${S.mode === 'bot' && w === 0 ? 'win' : 'wins'}!`);
    setTimeout(() => {
      const m = modal(`<div class="big-emoji">${good ? '🏆' : '🤖'}</div><h2>${S.mode === 'bot' ? (w === 0 ? 'You win the hunt!' : 'The bot wins!') : name(w) + ' wins!'}</h2><p><b style="color:var(--p1)">${name(0)}: ${S.caps[0]}</b> · <b style="color:var(--p2)">${name(1)}: ${S.caps[1]}</b></p><div class="actions"><button class="btn" id="ag">Rematch</button><button class="btn secondary" id="mn">Menu</button></div>`, { dismissable: false });
      m.querySelector('#ag').onclick = () => { closeModal(m); startDuel(S.mode); };
      m.querySelector('#mn').onclick = () => { closeModal(m); show('menu'); };
    }, 900);
  }

  function startDuel(mode) {
    newGame(mode, { botLevel: getBot() });
    say(mode === 'bot' ? 'Your turn – find a mine! First to 26 wins.' : "Player 1's turn – find a mine! First to 26 wins.");
  }

  $('#btnClassic').onclick = () => { sound.play('pop'); newGame('classic', { diff: getDiff() }); };
  $('#btnBot').onclick = () => { sound.play('pop'); startDuel('bot'); };
  $('#btnPvp').onclick = () => { sound.play('pop'); startDuel('pvp'); };
  $('#btnHome').onclick = () => { sound.play('tap'); if (S) S.over = S.over || S.mode !== 'classic'; show('menu'); };
})();
