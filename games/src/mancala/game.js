/* Mancala – Kalah (6 pits) */
(function () {
  'use strict';
  const { $, store, sound, show, modal, closeModal, toast, confetti, sleep, vibrate, seg, setSeg } = G;
  const stats = store.get('stats', { wins: {}, games: 0 });
  const getDiff = seg($('#diffSeg'), v => store.set('diff', v)); setSeg($('#diffSeg'), store.get('diff', '2'));
  const getSeeds = seg($('#seedSeg'), v => store.set('seeds', v)); setSeg($('#seedSeg'), store.get('seeds', '4'));
  const LV = { 1: 'Easy', 2: 'Normal', 3: 'Hard' };
  function renderStats() { $('#stats').innerHTML = [1, 2, 3].map(l => `<div class="stat"><b>${stats.wins[l] || 0}</b><span>${LV[l]} wins</span></div>`).join(''); }
  renderStats();
  const SA = 6, SB = 13;
  const COLORS = ['#4fc1b0', '#ff6b8b', '#ffd23f', '#4c8dff', '#9b6bff', '#ff9b3d', '#e8eef2'];

  /* ---------- Rules (pure) ---------- */
  const ownPits = p => p === 0 ? [0, 1, 2, 3, 4, 5] : [7, 8, 9, 10, 11, 12];
  const storeOf = p => p === 0 ? SA : SB;
  function sow(b, p, pit, trace) {
    const n = b.slice(); let s = n[pit]; n[pit] = 0; let i = pit;
    while (s > 0) { i = (i + 1) % 14; if (i === storeOf(1 - p)) continue; n[i]++; s--; if (trace) trace.push(i); }
    let again = i === storeOf(p), cap = null;
    if (!again && ownPits(p).includes(i) && n[i] === 1 && n[12 - i] > 0) { cap = { at: i, opp: 12 - i, n: n[12 - i] + 1 }; n[storeOf(p)] += n[12 - i] + 1; n[i] = 0; n[12 - i] = 0; }
    let over = false;
    if (ownPits(0).every(x => !n[x]) || ownPits(1).every(x => !n[x])) {
      over = true;
      for (const q of [0, 1]) ownPits(q).forEach(x => { n[storeOf(q)] += n[x]; n[x] = 0; });
    }
    return { b: n, again: again && !over, cap, over };
  }

  /* ---------- AI ---------- */
  function minimax(b, p, me, depth, alpha, beta) {
    const moves = ownPits(p).filter(x => b[x]);
    if (depth === 0 || !moves.length) return b[storeOf(me)] - b[storeOf(1 - me)];
    let best = p === me ? -1e9 : 1e9;
    for (const m of moves) {
      const r = sow(b, p, m);
      const next = r.over ? -1 : (r.again ? p : 1 - p);
      const v = r.over ? (r.b[storeOf(me)] - r.b[storeOf(1 - me)]) * 100 : minimax(r.b, next, me, depth - 1, alpha, beta);
      if (p === me) { best = Math.max(best, v); alpha = Math.max(alpha, v); } else { best = Math.min(best, v); beta = Math.min(beta, v); }
      if (beta <= alpha) break;
    }
    return best;
  }
  function botPick(b, p, lvl) {
    const depth = { 1: 1, 2: 4, 3: 9 }[lvl], noise = { 1: 6, 2: 1, 3: 0 }[lvl];
    let best = -1, bs = -1e9;
    for (const m of ownPits(p).filter(x => b[x])) {
      const r = sow(b, p, m);
      const v = (r.over ? (r.b[storeOf(p)] - r.b[storeOf(1 - p)]) * 100 : minimax(r.b, r.again ? p : 1 - p, p, depth - 1, -1e9, 1e9)) + (Math.random() - .5) * noise;
      if (v > bs) { bs = v; best = m; }
    }
    return best;
  }

  /* ---------- UI ---------- */
  let S = null;
  const mb = $('#mboard');
  const horiz = () => matchMedia('(min-width: 700px)').matches;
  function place(el, i) {
    let r, c, rs = 1, cs = 1;
    if (horiz()) {
      if (i === SB) { c = 1; r = 1; rs = 2; } else if (i === SA) { c = 8; r = 1; rs = 2; }
      else if (i < 6) { r = 2; c = i + 2; } else { r = 1; c = 14 - i; }
    } else {
      if (i === SB) { r = 1; c = 1; cs = 2; } else if (i === SA) { r = 8; c = 1; cs = 2; }
      else if (i < 6) { c = 1; r = i + 2; } else { c = 2; r = 14 - i; }
    }
    el.style.gridRow = `${r} / span ${rs}`; el.style.gridColumn = `${c} / span ${cs}`;
  }
  function build() {
    mb.innerHTML = Array.from({ length: 14 }, (_, i) => `<div class="${i === SA || i === SB ? 'store ' + (i === SA ? 'sA' : 'sB') : 'pit ' + (i < 6 ? 'pa' : 'pb')}" data-i="${i}"></div>`).join('');
    [...mb.children].forEach((el, i) => place(el, i));
  }
  window.addEventListener('resize', () => { if (S) [...mb.children].forEach((el, i) => place(el, i)); });
  function rnd(i, k) { const x = Math.sin(i * 91.7 + k * 37.3) * 43758.5; return x - Math.floor(x); }
  function drawPit(i) {
    const el = mb.children[i], n = S.b[i], isStore = i === SA || i === SB;
    let h = '';
    const shown = Math.min(n, isStore ? 40 : 18);
    for (let k = 0; k < shown; k++) {
      const a = rnd(i, k) * Math.PI * 2, rad = Math.sqrt(rnd(k, i + 3)) * (isStore ? 30 : 26);
      const x = 50 + Math.cos(a) * rad * (isStore && !horiz() ? 1.3 : 1), y = 50 + Math.sin(a) * rad * (isStore && horiz() ? 1.4 : 1);
      h += `<span class="seed" style="left:calc(${x}% - var(--sd, 14px) / 2);top:calc(${y}% - var(--sd, 14px) / 2);background:radial-gradient(circle at 35% 30%, #fff8, ${COLORS[(i * 3 + k) % COLORS.length]} 45%)"></span>`;
    }
    h += `<span class="cnt">${n}</span>`;
    el.innerHTML = h;
  }
  function render() {
    for (let i = 0; i < 14; i++) drawPit(i);
    const human = !S.over && !S.busy && !(S.mode === 'bot' && S.turn === 1);
    for (let i = 0; i < 14; i++) {
      const el = mb.children[i];
      if (i === SA || i === SB) continue;
      const mine = ownPits(S.turn).includes(i);
      el.classList.toggle('mine', mine && human);
      el.classList.toggle('can', mine && human && S.b[i] > 0);
    }
    $('#sA').textContent = S.b[SA]; $('#sB').textContent = S.b[SB];
    $('#pA').classList.toggle('turn', S.turn === 0 && !S.over); $('#pB').classList.toggle('turn', S.turn === 1 && !S.over);
  }
  const say = t => { $('#banner').textContent = t; };
  function turnMsg() {
    if (S.mode === 'bot') return S.turn === 0 ? 'Your turn – tap a glowing pit' : '🤖 CPU is thinking…';
    return `Player ${S.turn + 1}'s turn (${S.turn === 0 ? 'blue' : 'pink'} store)`;
  }
  function newGame(mode) {
    const n = +getSeeds();
    S = { mode, lvl: +getDiff(), b: [n, n, n, n, n, n, 0, n, n, n, n, n, n, 0], turn: 0, over: false, busy: false };
    $('#nA').textContent = mode === 'bot' ? 'You' : 'P1'; $('#nB').textContent = mode === 'bot' ? '🤖 CPU' : 'P2';
    show('game'); build(); render(); say(turnMsg());
  }

  mb.addEventListener('click', e => {
    const el = e.target.closest('.pit'); if (!el || !S || S.over || S.busy) return;
    if (S.mode === 'bot' && S.turn === 1) return;
    const i = +el.dataset.i;
    if (!ownPits(S.turn).includes(i)) { sound.play('error'); toast(S.mode === 'bot' ? 'Tap a pit on your side (left/bottom row)' : 'That pit belongs to the other player'); return; }
    if (!S.b[i]) { sound.play('error'); return; }
    move(i);
  });

  async function move(pit) {
    S.busy = true; render();
    const p = S.turn, trace = [];
    const res = sow(S.b, p, pit, trace);
    // animate sowing
    const b = S.b.slice(); let s = b[pit]; b[pit] = 0;
    S.b = b; drawPit(pit);
    for (const i of trace) {
      await sleep(trace.length > 12 ? 70 : 130);
      b[i]++; drawPit(i);
      const el = mb.children[i]; el.classList.remove('flash'); void el.offsetWidth; el.classList.add('flash');
      sound.play('tick'); s--;
    }
    await sleep(200);
    if (res.cap) { sound.play('capture'); vibrate(40); toast(`💥 Captured ${res.cap.n} stones!`); }
    else if (res.again) { sound.play('good'); toast('✨ Extra turn!'); }
    else sound.play('clack');
    S.b = res.b;
    if (res.over) { S.over = true; render(); return end(); }
    if (!res.again) S.turn = 1 - p;
    S.busy = false; render(); say(turnMsg());
    if (S.mode === 'bot' && S.turn === 1) bot();
  }
  async function bot() {
    S.busy = true; render();
    await sleep(600);
    if (!S || S.over) return;
    const m = botPick(S.b, 1, S.lvl);
    S.busy = false;
    move(m);
  }
  function end() {
    const a = S.b[SA], b = S.b[SB];
    const w = a === b ? -1 : a > b ? 0 : 1;
    const good = S.mode === 'pvp' || w === 0;
    const title = w < 0 ? "It's a tie!" : S.mode === 'bot' ? (w === 0 ? 'You win!' : 'CPU wins!') : `Player ${w + 1} wins!`;
    stats.games++; if (S.mode === 'bot' && w === 0) stats.wins[S.lvl] = (stats.wins[S.lvl] || 0) + 1;
    store.set('stats', stats); renderStats(); say(title);
    setTimeout(() => {
      sound.play(good && w >= 0 ? 'win' : w < 0 ? 'good' : 'lose'); if (good && w >= 0) confetti();
      const m = modal(`<div class="big-emoji">${w < 0 ? '🤝' : good ? '🏆' : '🤖'}</div><h2>${title}</h2><p><b style="color:var(--p1)">${S.mode === 'bot' ? 'You' : 'P1'}: ${a}</b> · <b style="color:var(--p2)">${S.mode === 'bot' ? 'CPU' : 'P2'}: ${b}</b></p><div class="actions"><button class="btn" id="ag">Play again</button><button class="btn secondary" id="mn">Menu</button></div>`, { dismissable: false });
      m.querySelector('#ag').onclick = () => { closeModal(m); newGame(S.mode); };
      m.querySelector('#mn').onclick = () => { closeModal(m); show('menu'); };
    }, 700);
  }
  $('#btnRestart').onclick = () => { if (S && !S.busy) newGame(S.mode); };
  $('#btnBot').onclick = () => { sound.play('pop'); newGame('bot'); };
  $('#btnPvp').onclick = () => { sound.play('pop'); newGame('pvp'); };
  $('#btnHome').onclick = () => { sound.play('tap'); if (S) S.over = true; show('menu'); };
})();
