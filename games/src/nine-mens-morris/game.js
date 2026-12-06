/* Nine Men's Morris */
(function () {
  'use strict';
  const { $, store, sound, show, modal, closeModal, toast, confetti, sleep, vibrate, seg, setSeg } = G;
  const stats = store.get('stats', { wins: {}, games: 0 });
  const getDiff = seg($('#diffSeg'), v => store.set('diff', v)); setSeg($('#diffSeg'), store.get('diff', '2'));
  const LV = { 1: 'Easy', 2: 'Normal', 3: 'Hard' };
  function renderStats() { $('#stats').innerHTML = [1, 2, 3].map(l => `<div class="stat"><b>${stats.wins[l] || 0}</b><span>${LV[l]} wins</span></div>`).join(''); }
  renderStats();

  const P = [[0, 0], [3, 0], [6, 0], [1, 1], [3, 1], [5, 1], [2, 2], [3, 2], [4, 2], [0, 3], [1, 3], [2, 3], [4, 3], [5, 3], [6, 3], [2, 4], [3, 4], [4, 4], [1, 5], [3, 5], [5, 5], [0, 6], [3, 6], [6, 6]];
  const MILLS = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [9, 10, 11], [12, 13, 14], [15, 16, 17], [18, 19, 20], [21, 22, 23], [0, 9, 21], [3, 10, 18], [6, 11, 15], [1, 4, 7], [16, 19, 22], [8, 12, 17], [5, 13, 20], [2, 14, 23]];
  const ADJ = P.map(() => []);
  MILLS.forEach(m => { ADJ[m[0]].push(m[1]); ADJ[m[1]].push(m[0], m[2]); ADJ[m[2]].push(m[1]); });
  const MILLS_OF = P.map((_, i) => MILLS.filter(m => m.includes(i)));
  const XY = i => [P[i][0] * 100, P[i][1] * 100];

  /* ---------- Rules. state: {b:[24] 0/1/2, hand:[a,b], turn:1|2} ---------- */
  const count = (s, p) => s.b.filter(v => v === p).length + s.hand[p - 1];
  const inMill = (b, i) => b[i] && MILLS_OF[i].some(m => m.every(x => b[x] === b[i]));
  function removable(b, opp) {
    const all = []; for (let i = 0; i < 24; i++) if (b[i] === opp) all.push(i);
    const free = all.filter(i => !inMill(b, i));
    return free.length ? free : all;
  }
  function steps(s) { // list of {from,to}
    const p = s.turn, out = [];
    if (s.hand[p - 1] > 0) { for (let i = 0; i < 24; i++) if (!s.b[i]) out.push({ from: -1, to: i }); return out; }
    const fly = count(s, p) === 3;
    for (let f = 0; f < 24; f++) {
      if (s.b[f] !== p) continue;
      const dests = fly ? [...Array(24).keys()].filter(t => !s.b[t]) : ADJ[f].filter(t => !s.b[t]);
      dests.forEach(t => out.push({ from: f, to: t }));
    }
    return out;
  }
  function makesMill(b, st, p) { const nb = b.slice(); if (st.from >= 0) nb[st.from] = 0; nb[st.to] = p; return MILLS_OF[st.to].some(m => m.every(x => nb[x] === p)); }
  function fullMoves(s) {
    const out = [];
    for (const st of steps(s)) {
      if (makesMill(s.b, st, s.turn)) {
        const nb = s.b.slice(); if (st.from >= 0) nb[st.from] = 0; nb[st.to] = s.turn;
        removable(nb, 3 - s.turn).forEach(r => out.push({ from: st.from, to: st.to, rm: r }));
      } else out.push({ from: st.from, to: st.to, rm: -1 });
    }
    return out;
  }
  function apply(s, m) {
    const b = s.b.slice(), hand = s.hand.slice(), p = s.turn;
    if (m.from >= 0) b[m.from] = 0; else hand[p - 1]--;
    b[m.to] = p;
    if (m.rm >= 0) b[m.rm] = 0;
    return { b, hand, turn: 3 - p };
  }
  function lost(s) { return count(s, s.turn) < 3 || !steps(s).length; }

  /* ---------- AI ---------- */
  function evalFor(s, me) {
    const opp = 3 - me;
    let v = (count(s, me) - count(s, opp)) * 120;
    let two = 0;
    for (const m of MILLS) {
      const a = m.filter(x => s.b[x] === me).length, o = m.filter(x => s.b[x] === opp).length, e = 3 - a - o;
      if (a === 3) v += 25; if (o === 3) v -= 25;
      if (a === 2 && e === 1) two++; if (o === 2 && e === 1) two--;
    }
    v += two * 14;
    const t = s.turn; s.turn = me; const mm = steps(s).length; s.turn = opp; const om = steps(s).length; s.turn = t;
    v += (mm - om) * 3;
    if (count(s, opp) - 0 < 3 || (s.hand[opp - 1] === 0 && om === 0)) v += 5000;
    return v;
  }
  let deadline = 0;
  function ab(s, depth, alpha, beta, me) {
    if (Date.now() > deadline) depth = 0;
    if (lost(s)) return s.turn === me ? -10000 - depth : 10000 + depth;
    if (depth === 0) return evalFor(s, me);
    const ms = fullMoves(s);
    ms.sort((a, b) => (b.rm >= 0) - (a.rm >= 0));
    if (s.turn === me) { let v = -1e9; for (const m of ms) { v = Math.max(v, ab(apply(s, m), depth - 1, alpha, beta, me)); alpha = Math.max(alpha, v); if (alpha >= beta) break; } return v; }
    let v = 1e9; for (const m of ms) { v = Math.min(v, ab(apply(s, m), depth - 1, alpha, beta, me)); beta = Math.min(beta, v); if (alpha >= beta) break; } return v;
  }
  function botPick(s, lvl) {
    const depth = { 1: 1, 2: 3, 3: 4 }[lvl], noise = { 1: 90, 2: 10, 3: 0 }[lvl];
    let best = null, bs = -1e9;
    const ms = fullMoves(s);
    deadline = Date.now() + { 1: 300, 2: 1200, 3: 2500 }[lvl];
    for (const m of ms) {
      const v = (ab(apply(s, m), depth - 1, -1e9, 1e9, s.turn)) + (Math.random() - .5) * noise;
      if (v > bs) { bs = v; best = m; }
    }
    return best;
  }

  /* ---------- UI ---------- */
  let S = null;
  const svg = $('#board');
  function newGame(mode) {
    S = { mode, lvl: +getDiff(), st: { b: new Array(24).fill(0), hand: [9, 9], turn: 1 }, sel: -1, pending: null, hist: [], over: false, busy: false, quiet: 0, lastTo: -1 };
    $('#nA').textContent = mode === 'bot' ? 'You' : 'White'; $('#nB').textContent = mode === 'bot' ? '🤖 CPU' : 'Blue';
    show('game'); render();
  }
  function render() {
    const s = S.st;
    let h = '<rect x="0" y="0" width="600" height="600" class="ln"/><rect x="100" y="100" width="400" height="400" class="ln"/><rect x="200" y="200" width="200" height="200" class="ln"/><path class="ln" d="M300 0V200M300 400V600M0 300H200M400 300H600"/>';
    h += `<defs><radialGradient id="ga" cx=".35" cy=".3"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#c3c9dc"/></radialGradient><radialGradient id="gb" cx=".35" cy=".3"><stop offset="0" stop-color="#8a9cf0"/><stop offset="1" stop-color="#25378a"/></radialGradient><filter id="sh"><feDropShadow dx="0" dy="5" stdDeviation="4" flood-opacity=".35"/></filter></defs>`;
    // highlight mills
    MILLS.forEach(m => { if (s.b[m[0]] && m.every(x => s.b[x] === s.b[m[0]])) { const [a, b2] = [XY(m[0]), XY(m[2])]; h += `<path class="mill" d="M${a[0]} ${a[1]} L${b2[0]} ${b2[1]}"/>`; } });
    P.forEach((_, i) => { const [x, y] = XY(i); h += `<circle class="pt" cx="${x}" cy="${y}" r="13"/>`; });
    const human = !S.over && !S.busy && !(S.mode === 'bot' && s.turn === 2);
    const st = human && !S.pending ? steps(s) : [];
    const tg = new Set(S.sel >= 0 ? st.filter(m => m.from === S.sel).map(m => m.to) : []);
    tg.forEach(i => { const [x, y] = XY(i); h += `<circle class="tgt" cx="${x}" cy="${y}" r="16"/>`; });
    const movable = new Set(st.map(m => m.from));
    const rmSet = new Set(S.pending ? removable(S.pending.b, 3 - S.pending.p) : []);
    const board = S.pending ? S.pending.b : s.b;
    board.forEach((v, i) => {
      if (!v) return;
      const [x, y] = XY(i);
      const cls = ['pc', i === S.sel ? 'sel' : '', rmSet.has(i) ? 'rm' : '', movable.has(i) && S.sel < 0 && s.hand[s.turn - 1] === 0 ? 'can' : '', i === S.lastTo ? 'new' : ''].join(' ');
      h += `<g class="${cls}" filter="url(#sh)"><circle cx="${x}" cy="${y}" r="38" fill="url(#${v === 1 ? 'ga' : 'gb'})" stroke="${v === 1 ? '#9aa1b8' : '#1a2668'}" stroke-width="2"/><circle cx="${x}" cy="${y}" r="24" fill="none" stroke="${v === 1 ? '#d8dcea' : '#4a5cc0'}" stroke-width="3"/></g>`;
    });
    P.forEach((_, i) => { const [x, y] = XY(i); h += `<circle class="hit" data-i="${i}" cx="${x}" cy="${y}" r="48"/>`; });
    svg.innerHTML = h;
    S.lastTo = -1;
    $('#handA').className = 'hand a'; $('#handB').className = 'hand top b';
    $('#handA').innerHTML = '<i></i>'.repeat(s.hand[0]); $('#handB').innerHTML = '<i></i>'.repeat(s.hand[1]);
    $('#cA').textContent = count(s, 1); $('#cB').textContent = count(s, 2);
    $('#pA').classList.toggle('turn', s.turn === 1 && !S.over); $('#pB').classList.toggle('turn', s.turn === 2 && !S.over);
    const p = s.turn;
    $('#phase').textContent = s.hand[p - 1] > 0 ? 'Placing' : count(s, p) === 3 ? 'Flying ✈️' : 'Moving';
    if (!S.over) {
      const who = S.mode === 'bot' ? (p === 1 ? 'You' : '🤖 CPU') : (p === 1 ? 'White' : 'Blue');
      $('#banner').textContent = S.pending ? `Mill! ${S.mode === 'bot' && p === 1 ? 'Remove' : who + ': remove'} a glowing piece` :
        S.mode === 'bot' && p === 2 ? '🤖 CPU is thinking…' : s.hand[p - 1] > 0 ? `${who}: place a piece` : S.sel >= 0 ? 'Tap a glowing point' : `${who}: move a piece`;
    }
  }

  svg.addEventListener('click', e => {
    const hit = e.target.closest('.hit'); if (!hit || !S || S.over || S.busy) return;
    const s = S.st; if (S.mode === 'bot' && s.turn === 2) return;
    const i = +hit.dataset.i;
    if (S.pending) {
      if (!removable(S.pending.b, 3 - S.pending.p).includes(i)) { sound.play('error'); toast(S.pending.b[i] === 3 - S.pending.p ? 'Pieces in a mill are protected' : 'Pick a glowing enemy piece'); return; }
      return commit({ from: S.pending.from, to: S.pending.to, rm: i });
    }
    const st = steps(s);
    if (s.hand[s.turn - 1] > 0) { if (!s.b[i]) return stepTo({ from: -1, to: i }); sound.play('error'); return; }
    if (s.b[i] === s.turn) { if (!st.some(m => m.from === i)) { sound.play('error'); toast('That piece is blocked'); return; } S.sel = i; sound.play('select'); render(); return; }
    if (S.sel >= 0 && st.some(m => m.from === S.sel && m.to === i)) return stepTo({ from: S.sel, to: i });
  });
  function stepTo(st) {
    const s = S.st;
    S.sel = -1;
    if (makesMill(s.b, st, s.turn)) {
      const nb = s.b.slice(); if (st.from >= 0) nb[st.from] = 0; nb[st.to] = s.turn;
      S.pending = { b: nb, p: s.turn, from: st.from, to: st.to };
      sound.play('success'); vibrate(30); S.lastTo = st.to; render(); return;
    }
    commit({ from: st.from, to: st.to, rm: -1 });
  }
  function commit(m) {
    S.hist.push({ st: S.st, quiet: S.quiet });
    S.pending = null;
    S.st = apply(S.st, m);
    S.quiet = m.rm >= 0 ? 0 : S.quiet + 1;
    S.lastTo = m.to;
    sound.play(m.rm >= 0 ? 'capture' : 'clack');
    render();
    if (lost(S.st)) return end(3 - S.st.turn);
    if (S.quiet >= 100) return end(0);
    if (S.mode === 'bot' && S.st.turn === 2) bot();
  }
  async function bot() {
    S.busy = true; render();
    await sleep(400);
    const t = Date.now();
    const m = botPick(S.st, S.lvl);
    await sleep(Math.max(0, 450 - (Date.now() - t)));
    if (!S || S.over) return;
    if (m.rm >= 0) { // show the mill first
      const nb = S.st.b.slice(); if (m.from >= 0) nb[m.from] = 0; nb[m.to] = 2;
      S.pending = { b: nb, p: 2, from: m.from, to: m.to }; S.lastTo = m.to; render(); sound.play('success');
      await sleep(700);
    }
    S.busy = false; commit(m);
  }
  function end(w) {
    S.over = true; render();
    const good = S.mode === 'pvp' || w === 1;
    const title = w === 0 ? 'Draw!' : S.mode === 'bot' ? (w === 1 ? 'You win!' : 'Computer wins') : (w === 1 ? 'White wins!' : 'Blue wins!');
    $('#banner').textContent = title;
    stats.games++; if (S.mode === 'bot' && w === 1) stats.wins[S.lvl] = (stats.wins[S.lvl] || 0) + 1;
    store.set('stats', stats); renderStats();
    setTimeout(() => {
      sound.play(good && w ? 'win' : 'lose'); if (good && w) confetti();
      const md = modal(`<div class="big-emoji">${w === 0 ? '🤝' : good ? '🏆' : '🤖'}</div><h2>${title}</h2><p>${w === 0 ? '100 moves without a mill.' : 'The loser was left with two pieces or no moves.'}</p><div class="actions"><button class="btn" id="ag">Play again</button><button class="btn secondary" id="mn">Menu</button></div>`, { dismissable: false });
      md.querySelector('#ag').onclick = () => { closeModal(md); newGame(S.mode); };
      md.querySelector('#mn').onclick = () => { closeModal(md); show('menu'); };
    }, 700);
  }
  $('#btnUndo').onclick = () => {
    if (!S || S.busy) return;
    if (S.pending) { S.pending = null; render(); return; }
    if (!S.hist.length) return;
    let h = S.hist.pop();
    if (S.mode === 'bot') while (h.st.turn !== 1 && S.hist.length) h = S.hist.pop();
    S.st = h.st; S.quiet = h.quiet; S.over = false; S.sel = -1; sound.play('whoosh'); render();
  };
  $('#btnRestart').onclick = () => { if (S && !S.busy) newGame(S.mode); };
  $('#btnBot').onclick = () => { sound.play('pop'); newGame('bot'); };
  $('#btnPvp').onclick = () => { sound.play('pop'); newGame('pvp'); };
  $('#btnHome').onclick = () => { sound.play('tap'); if (S) S.over = true; show('menu'); };
})();
