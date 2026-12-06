/* Checkers – American rules */
(function () {
  'use strict';
  const { $, store, sound, show, modal, closeModal, toast, confetti, sleep, vibrate, seg, setSeg } = G;
  const stats = store.get('stats', { wins: {}, games: 0 });
  const getDiff = seg($('#diffSeg'), v => store.set('diff', v)); setSeg($('#diffSeg'), store.get('diff', '2'));
  const LV = { 1: 'Easy', 2: 'Normal', 3: 'Hard' };
  function renderStats() { $('#stats').innerHTML = [1, 2, 3].map(l => `<div class="stat"><b>${stats.wins[l] || 0}</b><span>${LV[l]} wins</span></div>`).join(''); }
  renderStats();

  /* ---------- Rules: 1 red man, 2 red king, -1 black man, -2 black king. Red = side 1 moves up ---------- */
  const rc = i => [i >> 3, i & 7];
  function start() { const b = new Array(64).fill(0); for (let i = 0; i < 64; i++) { const [r, c] = rc(i); if ((r + c) % 2) { if (r < 3) b[i] = -1; else if (r > 4) b[i] = 1; } } return b; }
  const mine = (v, side) => v !== 0 && Math.sign(v) === side;
  function dirs(v) { const k = Math.abs(v) === 2; if (k) return [[-1, -1], [-1, 1], [1, -1], [1, 1]]; return v > 0 ? [[-1, -1], [-1, 1]] : [[1, -1], [1, 1]]; }
  function jumpsFrom(b, from, v, path, caps, out) {
    let found = false;
    const [r, c] = rc(path[path.length - 1]);
    for (const [dr, dc] of dirs(v)) {
      const mr = r + dr, mc = c + dc, tr = r + 2 * dr, tc = c + 2 * dc;
      if (tr < 0 || tr > 7 || tc < 0 || tc > 7) continue;
      const mid = mr * 8 + mc, to = tr * 8 + tc;
      if (b[to] !== 0 || caps.includes(mid) || !(b[mid] !== 0 && Math.sign(b[mid]) !== Math.sign(v))) continue;
      found = true;
      const crowned = Math.abs(v) === 1 && (v > 0 ? tr === 0 : tr === 7);
      if (crowned) out.push({ path: path.concat(to), caps: caps.concat(mid), crown: true });
      else jumpsFrom(b, from, v, path.concat(to), caps.concat(mid), out);
    }
    if (!found && caps.length) out.push({ path, caps, crown: false });
  }
  function moves(b, side) {
    const jumps = [], steps = [];
    for (let i = 0; i < 64; i++) {
      const v = b[i]; if (!mine(v, side)) continue;
      const saved = b[i]; b[i] = 0; // the moving piece leaves its square
      jumpsFrom(b, i, v, [i], [], jumps);
      b[i] = saved;
      const [r, c] = rc(i);
      for (const [dr, dc] of dirs(v)) {
        const tr = r + dr, tc = c + dc;
        if (tr < 0 || tr > 7 || tc < 0 || tc > 7 || b[tr * 8 + tc] !== 0) continue;
        steps.push({ path: [i, tr * 8 + tc], caps: [], crown: Math.abs(v) === 1 && (v > 0 ? tr === 0 : tr === 7) });
      }
    }
    return jumps.length ? jumps : steps;
  }
  function apply(b, m) {
    const n = b.slice(), from = m.path[0], to = m.path[m.path.length - 1];
    let v = n[from]; n[from] = 0;
    m.caps.forEach(x => n[x] = 0);
    if (m.crown) v = v * 2;
    n[to] = v;
    return n;
  }

  /* ---------- AI ---------- */
  function evaluate(b) { // from red's perspective
    let s = 0;
    for (let i = 0; i < 64; i++) {
      const v = b[i]; if (!v) continue;
      const [r, c] = rc(i);
      let val = Math.abs(v) === 2 ? 175 : 100;
      if (Math.abs(v) === 1) val += (v > 0 ? 7 - r : r) * 4;
      if (c >= 2 && c <= 5 && r >= 2 && r <= 5) val += 6;
      if (Math.abs(v) === 1 && (v > 0 ? r === 7 : r === 0)) val += 10;
      s += v > 0 ? val : -val;
    }
    return s;
  }
  function search(b, side, depth, alpha, beta) {
    const ms = moves(b, side);
    if (!ms.length) return -100000 - depth;
    if (depth === 0) return side * evaluate(b);
    for (const m of ms) {
      // extend forced captures a little
      const sc = -search(apply(b, m), -side, depth - 1 + (ms.length === 1 && depth < 3 ? 1 : 0), -beta, -alpha);
      if (sc >= beta) return beta;
      if (sc > alpha) alpha = sc;
    }
    return alpha;
  }
  function best(b, side, lvl) {
    const ms = moves(b, side);
    const depth = { 1: 2, 2: 4, 3: 7 }[lvl], noise = { 1: 60, 2: 12, 3: 0 }[lvl];
    let bestM = ms[0], bestS = -Infinity;
    for (const m of ms) {
      const s = -search(apply(b, m), -side, depth - 1, -Infinity, Infinity) + (Math.random() - .5) * noise + m.caps.length * 3;
      if (s > bestS) { bestS = s; bestM = m; }
    }
    return bestM;
  }

  /* ---------- UI ---------- */
  let S = null;
  const board = $('#board');
  board.innerHTML = Array.from({ length: 64 }, (_, i) => `<div class="sq ${((i >> 3) + (i & 7)) % 2 ? 'd' : 'l'}" data-i="${i}"></div>`).join('');
  function newGame(mode) {
    S = { mode, lvl: +getDiff(), b: start(), side: 1, sel: -1, prefix: [], hist: [], last: null, over: false, busy: false, quiet: 0 };
    $('#nBot').textContent = mode === 'bot' ? 'You' : 'Red';
    $('#nTop').textContent = mode === 'bot' ? '🤖 CPU' : 'Black';
    show('game'); render(); say();
  }
  const say = t => { $('#banner').textContent = t || (S.mode === 'bot' ? (S.side === 1 ? 'Your move' : '🤖 Thinking…') : (S.side === 1 ? 'Red to move' : 'Black to move')); };
  function legalNow() { return moves(S.b, S.side); }
  function render(anim) {
    const ms = S.over || (S.mode === 'bot' && S.side === -1) ? [] : legalNow();
    const movable = new Set(ms.map(m => m.path[0]));
    const cand = S.sel >= 0 ? ms.filter(m => m.path[0] === S.sel && S.prefix.every((p, k) => m.path[k + 1] === p)) : [];
    const tg = new Set(cand.map(m => m.path[S.prefix.length + 1]).filter(x => x !== undefined));
    for (let i = 0; i < 64; i++) {
      const el = board.children[i], v = S.b[i];
      el.classList.toggle('tgt', tg.has(i));
      el.classList.toggle('from', i === S.sel);
      el.classList.toggle('last', !!S.last && S.last.includes(i));
      el.innerHTML = v ? `<div class="pc ${v > 0 ? 'r' : 'b'} ${Math.abs(v) === 2 ? 'k' : ''} ${movable.has(i) && S.sel < 0 ? 'can' : ''} ${i === S.sel ? 'sel' : ''}"></div>` : '';
    }
    if (anim) {
      const to = board.children[anim.to].querySelector('.pc'), a = board.children[anim.to].getBoundingClientRect(), f = board.children[anim.from].getBoundingClientRect();
      if (to) { to.style.setProperty('--dx', (f.left - a.left) + 'px'); to.style.setProperty('--dy', (f.top - a.top) + 'px'); to.classList.add('anim'); }
    }
    const cnt = s => S.b.filter(v => Math.sign(v) === s).length;
    $('#cBot').textContent = cnt(1); $('#cTop').textContent = cnt(-1);
    $('#pBot').classList.toggle('turn', S.side === 1 && !S.over); $('#pTop').classList.toggle('turn', S.side === -1 && !S.over);
  }

  board.addEventListener('click', e => {
    const el = e.target.closest('.sq'); if (!el || !S || S.over || S.busy) return;
    if (S.mode === 'bot' && S.side === -1) return;
    const i = +el.dataset.i, ms = legalNow();
    if (S.sel >= 0) {
      const cand = ms.filter(m => m.path[0] === S.sel && S.prefix.every((p, k) => m.path[k + 1] === p) && m.path[S.prefix.length + 1] === i);
      if (cand.length) {
        S.prefix.push(i);
        const done = cand.find(m => m.path.length === S.prefix.length + 1);
        if (done && cand.length === 1) return play(done);
        sound.play('clack'); render(); return;
      }
    }
    if (S.prefix.length) return; // mid multi-jump: must continue
    if (mine(S.b[i], S.side)) {
      if (!ms.some(m => m.path[0] === i)) { sound.play('error'); toast(ms.some(m => m.caps.length) ? 'You must capture!' : 'That piece can\'t move'); return; }
      S.sel = i; S.prefix = []; sound.play('select'); render();
    }
  });

  async function play(m) {
    S.hist.push({ b: S.b.slice(), side: S.side, last: S.last, quiet: S.quiet });
    S.busy = true;
    // animate hop by hop
    let b = S.b;
    for (let k = 1; k < m.path.length; k++) {
      const part = { path: [m.path[k - 1], m.path[k]], caps: m.caps.length ? [m.caps[k - 1]] : [], crown: m.crown && k === m.path.length - 1 };
      if (m.caps.length) { const el = board.children[m.caps[k - 1]].querySelector('.pc'); if (el) el.classList.add('die'); await sleep(120); }
      b = apply(b, part); S.b = b; S.sel = -1; S.prefix = []; S.last = [m.path[k - 1], m.path[k]];
      render({ from: m.path[k - 1], to: m.path[k] });
      sound.play(m.caps.length ? 'capture' : 'clack');
      if (k < m.path.length - 1) await sleep(260);
    }
    if (m.crown) { sound.play('coin'); toast('👑 Crowned!'); vibrate(30); }
    S.quiet = m.caps.length || m.crown ? 0 : S.quiet + 1;
    S.side = -S.side; S.busy = false;
    render();
    if (checkEnd()) return;
    say();
    if (S.mode === 'bot' && S.side === -1) botMove();
  }
  async function botMove() {
    S.busy = true; say();
    await sleep(350);
    const t = Date.now();
    const m = best(S.b, -1, S.lvl);
    await sleep(Math.max(0, 500 - (Date.now() - t)));
    if (!S || S.over) return;
    S.busy = false;
    play(m);
  }
  function checkEnd() {
    let res = null;
    if (!legalNow().length) res = -S.side;
    else if (S.quiet >= 80) res = 0;
    if (res === null) return false;
    S.over = true; render();
    const good = S.mode === 'pvp' || res === 1;
    const title = res === 0 ? 'Draw!' : S.mode === 'bot' ? (res === 1 ? 'You win!' : 'Computer wins') : (res === 1 ? 'Red wins!' : 'Black wins!');
    stats.games++; if (S.mode === 'bot' && res === 1) stats.wins[S.lvl] = (stats.wins[S.lvl] || 0) + 1;
    store.set('stats', stats); renderStats();
    say(title);
    setTimeout(() => {
      sound.play(good && res !== 0 ? 'win' : res === 0 ? 'good' : 'lose'); if (good && res !== 0) confetti();
      const md = modal(`<div class="big-emoji">${res === 0 ? '🤝' : good ? '🏆' : '🤖'}</div><h2>${title}</h2><p>${res === 0 ? '40 moves each without a capture.' : 'No pieces or moves left for the loser.'}</p><div class="actions"><button class="btn" id="ag">Play again</button><button class="btn secondary" id="mn">Menu</button></div>`, { dismissable: false });
      md.querySelector('#ag').onclick = () => { closeModal(md); newGame(S.mode); };
      md.querySelector('#mn').onclick = () => { closeModal(md); show('menu'); };
    }, 600);
    return true;
  }
  $('#btnUndo').onclick = () => {
    if (!S || S.busy || !S.hist.length) return;
    let h = S.hist.pop();
    if (S.mode === 'bot') while (h.side !== 1 && S.hist.length) h = S.hist.pop();
    Object.assign(S, { b: h.b, side: h.side, last: h.last, quiet: h.quiet, sel: -1, prefix: [], over: false });
    sound.play('whoosh'); render(); say();
  };
  $('#btnRestart').onclick = () => { if (S) newGame(S.mode); };
  $('#btnBot').onclick = () => { sound.play('pop'); newGame('bot'); };
  $('#btnPvp').onclick = () => { sound.play('pop'); newGame('pvp'); };
  $('#btnHome').onclick = () => { sound.play('tap'); if (S) S.over = true; show('menu'); };
})();
