/* Gomoku – freestyle five in a row */
(function () {
  'use strict';
  const { $, store, sound, show, modal, closeModal, confetti, sleep, vibrate, seg, setSeg } = G;
  const stats = store.get('stats', { wins: {}, games: 0 });
  const getDiff = seg($('#diffSeg'), v => store.set('diff', v)); setSeg($('#diffSeg'), store.get('diff', '2'));
  const getSize = seg($('#sizeSeg'), v => store.set('size', v)); setSeg($('#sizeSeg'), store.get('size', '15'));
  const LV = { 1: 'Easy', 2: 'Normal', 3: 'Hard' };
  function renderStats() { $('#stats').innerHTML = [1, 2, 3].map(l => `<div class="stat"><b>${stats.wins[l] || 0}</b><span>${LV[l]} wins</span></div>`).join(''); }
  renderStats();
  const DIRS = [[0, 1], [1, 0], [1, 1], [1, -1]];
  let S = null;

  function newGame(mode) {
    const N = +getSize();
    S = { mode, N, lvl: +getDiff(), b: new Int8Array(N * N), turn: 1, hist: [], over: false, busy: false, win: null };
    $('#n0').textContent = mode === 'bot' ? 'You' : 'Black'; $('#n1').textContent = mode === 'bot' ? '🤖 CPU' : 'White';
    build(); show('game'); render(); say();
  }
  const say = t => { $('#banner').textContent = t || (S.mode === 'bot' ? (S.turn === 1 ? 'Your move (Black)' : '🤖 Thinking…') : (S.turn === 1 ? 'Black to move' : 'White to move')); };

  /* ---------- Board SVG ---------- */
  const SP = 40, PAD = 30;
  const X = c => PAD + c * SP;
  function build() {
    const N = S.N, W = PAD * 2 + (N - 1) * SP;
    let h = `<defs><radialGradient id="sb" cx=".35" cy=".3"><stop offset="0" stop-color="#6a6a72"/><stop offset="1" stop-color="#0e0e12"/></radialGradient><radialGradient id="sw" cx=".35" cy=".3"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#cacad2"/></radialGradient><filter id="ss"><feDropShadow dx="1.5" dy="2.5" stdDeviation="1.5" flood-opacity=".4"/></filter></defs>`;
    for (let k = 0; k < N; k++) h += `<path class="grid" d="M${X(0)} ${X(k)} H${X(N - 1)} M${X(k)} ${X(0)} V${X(N - 1)}"/>`;
    const stars = N === 15 ? [3, 7, 11] : [3, 6, 9];
    stars.forEach(r => stars.forEach(c => h += `<circle class="star" cx="${X(c)}" cy="${X(r)}" r="4.5"/>`));
    h += '<g id="stones"></g>';
    for (let i = 0; i < N * N; i++) { const r = (i / N) | 0, c = i % N; h += `<g data-i="${i}"><rect class="hit" x="${X(c) - SP / 2}" y="${X(r) - SP / 2}" width="${SP}" height="${SP}"/><circle class="ghost" cx="${X(c)}" cy="${X(r)}" r="17" fill="url(#sb)"/></g>`; }
    h += '<g id="overlay"></g>';
    const svg = $('#goban'); svg.setAttribute('viewBox', `0 0 ${W} ${W}`); svg.innerHTML = h;
  }
  function render() {
    const N = S.N;
    let h = '';
    for (let i = 0; i < N * N; i++) if (S.b[i]) h += `<circle class="stone" cx="${X(i % N)}" cy="${X((i / N) | 0)}" r="17.5" fill="url(#${S.b[i] === 1 ? 'sb' : 'sw'})" filter="url(#ss)"/>`;
    $('#stones').innerHTML = h;
    let o = '';
    const last = S.hist[S.hist.length - 1];
    if (last !== undefined) o += `<circle class="lastmk" cx="${X(last % N)}" cy="${X((last / N) | 0)}" r="5"/>`;
    if (S.win) { const [a, b] = S.win; o += `<path class="winln" d="M${X(a % N)} ${X((a / N) | 0)} L${X(b % N)} ${X((b / N) | 0)}"/>`; }
    $('#overlay').innerHTML = o;
    document.querySelectorAll('#goban .ghost').forEach(g => g.setAttribute('fill', S.turn === 1 ? 'url(#sb)' : 'url(#sw)'));
    $('#moveNo').textContent = 'Move ' + (S.hist.length + 1);
    $('#p0').classList.toggle('turn', S.turn === 1 && !S.over); $('#p1').classList.toggle('turn', S.turn === 2 && !S.over);
  }

  /* ---------- Rules ---------- */
  function fiveAt(b, i) {
    const N = S.N, p = b[i], r = (i / N) | 0, c = i % N;
    for (const [dr, dc] of DIRS) {
      let a = i, z = i, n = 1;
      for (let k = 1; ; k++) { const rr = r + dr * k, cc = c + dc * k; if (rr < 0 || rr >= N || cc < 0 || cc >= N || b[rr * N + cc] !== p) break; n++; z = rr * N + cc; }
      for (let k = 1; ; k++) { const rr = r - dr * k, cc = c - dc * k; if (rr < 0 || rr >= N || cc < 0 || cc >= N || b[rr * N + cc] !== p) break; n++; a = rr * N + cc; }
      if (n >= 5) return [a, z];
    }
    return null;
  }

  /* ---------- AI: window scoring ---------- */
  const TBL = [0, 6, 60, 700, 12000, 1000000];
  function cellScore(b, i, p) {
    const N = S.N, r = (i / N) | 0, c = i % N;
    let s = 0;
    for (const [dr, dc] of DIRS) {
      for (let off = -4; off <= 0; off++) {
        let own = 0, ok = true;
        for (let k = 0; k < 5; k++) {
          const rr = r + dr * (off + k), cc = c + dc * (off + k);
          if (rr < 0 || rr >= N || cc < 0 || cc >= N) { ok = false; break; }
          const v = (off + k === 0) ? p : b[rr * N + cc];
          if (v === p) own++; else if (v !== 0) { ok = false; break; }
        }
        if (ok) s += TBL[own];
      }
    }
    return s;
  }
  function candidates(b) {
    const N = S.N, out = [];
    let any = false;
    for (let i = 0; i < N * N; i++) {
      if (b[i]) { any = true; continue; }
      const r = (i / N) | 0, c = i % N;
      let near = false;
      for (let dr = -2; dr <= 2 && !near; dr++) for (let dc = -2; dc <= 2; dc++) { const rr = r + dr, cc = c + dc; if (rr >= 0 && rr < N && cc >= 0 && cc < N && b[rr * N + cc]) { near = true; break; } }
      if (near) out.push(i);
    }
    if (!any) out.push(((N / 2) | 0) * N + ((N / 2) | 0));
    return out;
  }
  function rank(b, me) {
    const opp = 3 - me;
    const def = { 1: .55, 2: .95, 3: 1 }[S.lvl], noise = { 1: 400, 2: 30, 3: 0 }[S.lvl];
    return candidates(b).map(i => ({ i, s: cellScore(b, i, me) + cellScore(b, i, opp) * def + Math.random() * noise })).sort((a, b2) => b2.s - a.s);
  }
  function botPick() {
    const me = S.turn, b = S.b;
    let list = rank(b, me);
    if (S.lvl === 3 && list[0].s < 900000) {
      // 2-ply: penalise moves that leave the opponent a big reply
      list = list.slice(0, 10).map(x => {
        b[x.i] = me;
        const rep = rank(b, 3 - me)[0];
        b[x.i] = 0;
        return { i: x.i, s: x.s - (rep ? rep.s * .55 : 0) };
      }).sort((a, c) => c.s - a.s);
    }
    return list[0].i;
  }

  /* ---------- Flow ---------- */
  $('#goban').addEventListener('click', e => {
    const g = e.target.closest('g[data-i]'); if (!g || !S || S.over || S.busy) return;
    if (S.mode === 'bot' && S.turn === 2) return;
    const i = +g.dataset.i; if (S.b[i]) return;
    place(i);
  });
  function place(i) {
    S.b[i] = S.turn; S.hist.push(i);
    sound.play('clack'); vibrate(10);
    const w = fiveAt(S.b, i);
    if (w) { S.win = w; S.over = true; render(); return end(S.turn); }
    if (S.hist.length === S.N * S.N) { S.over = true; render(); return end(0); }
    S.turn = 3 - S.turn; render(); say();
    if (S.mode === 'bot' && S.turn === 2) bot();
  }
  async function bot() {
    S.busy = true;
    await sleep(350 + Math.random() * 300);
    if (!S || S.over) return;
    const i = botPick();
    S.busy = false; place(i);
  }
  function end(w) {
    const good = S.mode === 'pvp' || w === 1;
    const title = w === 0 ? 'Draw!' : S.mode === 'bot' ? (w === 1 ? 'You win!' : 'Computer wins') : (w === 1 ? 'Black wins!' : 'White wins!');
    stats.games++; if (S.mode === 'bot' && w === 1) stats.wins[S.lvl] = (stats.wins[S.lvl] || 0) + 1;
    store.set('stats', stats); renderStats(); say(title);
    setTimeout(() => {
      sound.play(good && w ? 'win' : 'lose'); if (good && w) confetti();
      const m = modal(`<div class="big-emoji">${good ? '🏆' : '🤖'}</div><h2>${title}</h2><p>Five in a row after ${S.hist.length} moves.</p><div class="actions"><button class="btn" id="ag">Play again</button><button class="btn secondary" data-close>View board</button><button class="btn secondary" id="mn">Menu</button></div>`);
      m.querySelector('#ag').onclick = () => { closeModal(m); newGame(S.mode); };
      m.querySelector('#mn').onclick = () => { closeModal(m); show('menu'); };
    }, 900);
  }
  $('#btnUndo').onclick = () => {
    if (!S || S.busy || !S.hist.length) return;
    const n = S.mode === 'bot' ? (S.turn === 1 ? 2 : 1) : 1;
    for (let k = 0; k < n && S.hist.length; k++) { S.b[S.hist.pop()] = 0; S.turn = 3 - S.turn; }
    if (S.mode === 'bot') S.turn = 1;
    S.over = false; S.win = null; sound.play('whoosh'); render(); say();
  };
  $('#btnRestart').onclick = () => { if (S) newGame(S.mode); };
  $('#btnBot').onclick = () => { sound.play('pop'); newGame('bot'); };
  $('#btnPvp').onclick = () => { sound.play('pop'); newGame('pvp'); };
  $('#btnHome').onclick = () => { sound.play('tap'); if (S) S.over = true; show('menu'); };
})();
