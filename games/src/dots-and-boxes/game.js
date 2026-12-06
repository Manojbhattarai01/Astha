/* Dots and Boxes */
(function () {
  'use strict';
  const { $, store, sound, show, modal, closeModal, toast, confetti, sleep, vibrate, seg, setSeg, shuffle } = G;
  const stats = store.get('stats', { wins: 0, games: 0 });
  const getSize = seg($('#sizeSeg'), v => store.set('size', v)); setSeg($('#sizeSeg'), store.get('size', '4'));
  const getDiff = seg($('#diffSeg'), v => store.set('diff', v)); setSeg($('#diffSeg'), store.get('diff', 'normal'));
  function renderStats() { $('#stats').innerHTML = `<div class="stat"><b>${stats.wins}</b><span>Wins vs CPU</span></div><div class="stat"><b>${stats.games}</b><span>Games</span></div>`; }
  renderStats();

  /* ---------- Geometry ---------- */
  let S = null;
  function geo(R, C) {
    const NH = (R + 1) * C, NV = R * (C + 1), N = NH + NV;
    const lineBoxes = [], boxLines = [];
    for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) boxLines.push([r * C + c, (r + 1) * C + c, NH + r * (C + 1) + c, NH + r * (C + 1) + c + 1]);
    for (let l = 0; l < N; l++) lineBoxes.push([]);
    boxLines.forEach((ls, b) => ls.forEach(l => lineBoxes[l].push(b)));
    return { R, C, NH, NV, N, lineBoxes, boxLines };
  }
  const sides = (drawn, g, b) => g.boxLines[b].reduce((a, l) => a + (drawn[l] >= 0 ? 1 : 0), 0);

  function newGame(mode) {
    const n = +getSize();
    const g = geo(n, n);
    S = { mode, diff: getDiff(), g, drawn: new Int8Array(g.N).fill(-1), owner: new Int8Array(n * n).fill(-1), turn: 0, scores: [0, 0], over: false, busy: false, hist: [], last: -1 };
    $('#n0').textContent = mode === 'bot' ? 'You' : 'P1';
    $('#n1').textContent = mode === 'bot' ? '🤖 CPU' : 'P2';
    build(); show('game'); render();
    say(mode === 'bot' ? 'Your turn – draw a line' : "Player 1's turn");
  }

  /* ---------- SVG ---------- */
  const SP = 100, PAD = 40;
  function lineXY(l) {
    const { C, NH } = S.g;
    if (l < NH) { const r = Math.floor(l / C), c = l % C; return [PAD + c * SP, PAD + r * SP, PAD + (c + 1) * SP, PAD + r * SP]; }
    const k = l - NH, r = Math.floor(k / (C + 1)), c = k % (C + 1);
    return [PAD + c * SP, PAD + r * SP, PAD + c * SP, PAD + (r + 1) * SP];
  }
  function build() {
    const { R, C, N } = S.g;
    const W = PAD * 2 + C * SP, H = PAD * 2 + R * SP;
    const svg = $('#dots');
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    let h = '<g id="boxes"></g>';
    for (let l = 0; l < N; l++) {
      const [x1, y1, x2, y2] = lineXY(l);
      h += `<g data-l="${l}"><line class="hit" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke-width="44"/><line class="ln" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke-width="10" stroke-dasharray="2 16"/></g>`;
    }
    for (let r = 0; r <= R; r++) for (let c = 0; c <= C; c++) h += `<circle class="dot" cx="${PAD + c * SP}" cy="${PAD + r * SP}" r="10"/>`;
    svg.innerHTML = h;
  }
  function render(newBoxes) {
    const svg = $('#dots');
    svg.querySelectorAll('g[data-l]').forEach(gEl => {
      const l = +gEl.dataset.l, ln = gEl.children[1], d = S.drawn[l];
      if (d >= 0) {
        if (!ln.classList.contains('p' + d)) { ln.setAttribute('class', 'ln drawn p' + d); ln.setAttribute('stroke-dasharray', ''); gEl.children[0].style.pointerEvents = 'none'; }
        ln.classList.toggle('lastl', l === S.last);
      } else { ln.setAttribute('class', 'ln'); ln.setAttribute('stroke-dasharray', '2 16'); gEl.children[0].style.pointerEvents = ''; }
    });
    const { C } = S.g;
    const lbl = p => S.mode === 'bot' ? (p === 0 ? '★' : '🤖') : (p === 0 ? 'A' : 'B');
    let bh = '';
    S.owner.forEach((o, b) => {
      if (o < 0) return;
      const r = Math.floor(b / C), c = b % C;
      bh += `<rect class="box p${o}" x="${PAD + c * SP + 8}" y="${PAD + r * SP + 8}" width="${SP - 16}" height="${SP - 16}" rx="12"/><text class="boxlbl p${o}" x="${PAD + c * SP + SP / 2}" y="${PAD + r * SP + SP / 2 + 2}" font-size="40">${lbl(o)}</text>`;
    });
    $('#boxes').innerHTML = bh;
    $('#b0').textContent = S.scores[0]; $('#b1').textContent = S.scores[1];
    $('#s0').classList.toggle('turn', S.turn === 0 && !S.over);
    $('#s1').classList.toggle('turn', S.turn === 1 && !S.over);
    $('#leftPill').textContent = (S.owner.length - S.scores[0] - S.scores[1]) + ' left';
    $('#dots').classList.toggle('locked', S.busy || S.over || (S.mode === 'bot' && S.turn === 1));
  }
  const say = t => { $('#banner').textContent = t; };

  /* ---------- Moves ---------- */
  function apply(state, l, p) { // returns boxes completed
    state.drawn[l] = p;
    let got = 0;
    S.g.lineBoxes[l].forEach(b => { if (state.owner[b] < 0 && sides(state.drawn, S.g, b) === 4) { state.owner[b] = p; got++; } });
    return got;
  }
  function move(l) {
    const p = S.turn;
    S.hist.push({ drawn: S.drawn.slice(), owner: S.owner.slice(), turn: S.turn, scores: S.scores.slice(), last: S.last });
    const got = apply(S, l, p);
    S.last = l;
    S.scores[p] += got;
    if (got) { sound.play(got > 1 ? 'success' : 'good'); vibrate(25); }
    else { sound.play('pop'); S.turn = 1 - p; }
    render();
    const total = S.scores[0] + S.scores[1];
    if (total === S.owner.length) return end();
    if (S.mode === 'bot') say(S.turn === 0 ? (got ? 'Box! Go again ✨' : 'Your turn – draw a line') : '🤖 CPU is thinking…');
    else say(`${got ? 'Box! ' : ''}Player ${S.turn + 1}'s turn`);
    if (S.mode === 'bot' && S.turn === 1) botTurn();
  }

  $('#dots').addEventListener('click', e => {
    const gEl = e.target.closest('g[data-l]'); if (!gEl || !S || S.over || S.busy) return;
    if (S.mode === 'bot' && S.turn === 1) return;
    const l = +gEl.dataset.l;
    if (S.drawn[l] >= 0) return;
    move(l);
  });
  $('#dots').addEventListener('pointerover', e => { const gEl = e.target.closest('g[data-l]'); if (gEl) gEl.children[1].classList.add('hover'); });
  $('#dots').addEventListener('pointerout', e => { const gEl = e.target.closest('g[data-l]'); if (gEl) gEl.children[1].classList.remove('hover'); });

  /* ---------- AI ---------- */
  const free = st => { const out = []; for (let l = 0; l < S.g.N; l++) if (st.drawn[l] < 0) out.push(l); return out; };
  const capturing = st => free(st).filter(l => S.g.lineBoxes[l].some(b => st.owner[b] < 0 && sides(st.drawn, S.g, b) === 3));
  const safe = st => free(st).filter(l => S.g.lineBoxes[l].every(b => sides(st.drawn, S.g, b) < 2));
  function greedyCount(st) { // how many boxes can be captured in a row
    const s = { drawn: st.drawn.slice(), owner: st.owner.slice() };
    let n = 0;
    for (; ;) { const c = capturing(s); if (!c.length) return n; n += apply(s, c[0], 9); }
  }
  function giveaway(l) { const s = { drawn: S.drawn.slice(), owner: S.owner.slice() }; apply(s, l, 9); return greedyCount(s); }

  function chooseMove() {
    const st = { drawn: S.drawn, owner: S.owner };
    const caps = capturing(st);
    const sf = safe(st);
    const all = free(st);
    const rnd = arr => arr[(Math.random() * arr.length) | 0];
    if (S.diff === 'easy') {
      if (caps.length && Math.random() < .7) return rnd(caps);
      if (sf.length && Math.random() < .6) return rnd(sf);
      return rnd(all);
    }
    if (caps.length) {
      if (S.diff === 'hard' && !sf.length) {
        // endgame: consider double-dealing on the current chain
        const k = greedyCount(st);
        const unowned = S.owner.reduce((a, o) => a + (o < 0 ? 1 : 0), 0);
        if (k >= 2 && unowned - k >= 3) {
          // find a capture inside a chain whose remaining length after it is exactly 2
          // Strategy: if exactly 2 remain capturable in this sequence, play the double-dealing line instead.
          if (k === 2) {
            const dd = doubleDeal(st);
            if (dd >= 0) return dd;
          }
        }
      }
      return caps[0];
    }
    if (sf.length) {
      // prefer safe moves that keep future safe moves (light lookahead on hard)
      return rnd(sf);
    }
    // must give something away: minimise boxes handed over
    let best = [], bestN = 1e9;
    for (const l of all) { const n = giveaway(l); if (n < bestN) { bestN = n; best = [l]; } else if (n === bestN) best.push(l); }
    return rnd(best);
  }
  function doubleDeal(st) {
    // a 3-sided box X adjacent to a 2-sided box Y (sharing X's missing side). Draw Y's other missing side instead.
    const g = S.g;
    for (let x = 0; x < st.owner.length; x++) {
      if (st.owner[x] >= 0 || sides(st.drawn, g, x) !== 3) continue;
      const miss = g.boxLines[x].find(l => st.drawn[l] < 0);
      const y = g.lineBoxes[miss].find(b => b !== x);
      if (y === undefined || st.owner[y] >= 0 || sides(st.drawn, g, y) !== 2) continue;
      const other = g.boxLines[y].find(l => l !== miss && st.drawn[l] < 0);
      if (other === undefined) continue;
      // make sure drawing 'other' doesn't complete a box or touch a third box badly
      const nb = g.lineBoxes[other].filter(b => b !== y);
      if (nb.some(b => st.owner[b] < 0 && sides(st.drawn, g, b) >= 2)) continue;
      return other;
    }
    return -1;
  }
  async function botTurn() {
    S.busy = true; render();
    await sleep(450 + Math.random() * 400);
    if (!S || S.over || S.mode !== 'bot' || S.turn !== 1) return;
    S.busy = false;
    move(chooseMove());
  }

  function end() {
    S.over = true; render();
    const [a, b] = S.scores;
    let title, emoji, good = true;
    if (a === b) { title = "It's a tie!"; emoji = '🤝'; }
    else if (S.mode === 'bot') { good = a > b; title = good ? 'You win!' : 'CPU wins!'; emoji = good ? '🏆' : '🤖'; }
    else { title = `Player ${a > b ? 1 : 2} wins!`; emoji = '🏆'; }
    stats.games++; if (S.mode === 'bot' && a > b) stats.wins++;
    store.set('stats', stats); renderStats();
    say(title);
    setTimeout(() => {
      sound.play(good ? 'win' : 'lose'); if (good && a !== b) confetti();
      const m = modal(`<div class="big-emoji">${emoji}</div><h2>${title}</h2><p><b style="color:var(--p1)">${S.mode === 'bot' ? 'You' : 'P1'}: ${a}</b> · <b style="color:var(--p2)">${S.mode === 'bot' ? 'CPU' : 'P2'}: ${b}</b></p><div class="actions"><button class="btn" id="ag">Play again</button><button class="btn secondary" id="mn">Menu</button></div>`, { dismissable: false });
      m.querySelector('#ag').onclick = () => { closeModal(m); newGame(S.mode); };
      m.querySelector('#mn').onclick = () => { closeModal(m); show('menu'); };
    }, 700);
  }

  $('#btnUndo').onclick = () => {
    if (!S || !S.hist.length || S.busy) return;
    let h = S.hist.pop();
    if (S.mode === 'bot') { while (h.turn !== 0 && S.hist.length) h = S.hist.pop(); if (h.turn !== 0) return; }
    Object.assign(S, { drawn: h.drawn, owner: h.owner, turn: h.turn, scores: h.scores, last: h.last, over: false });
    build(); render(); sound.play('whoosh');
    say(S.mode === 'bot' ? 'Your turn – draw a line' : `Player ${S.turn + 1}'s turn`);
  };
  $('#btnRestart').onclick = () => { if (S) { sound.play('whoosh'); newGame(S.mode); } };
  $('#btnBot').onclick = () => { sound.play('pop'); newGame('bot'); };
  $('#btnPvp').onclick = () => { sound.play('pop'); newGame('pvp'); };
  $('#btnHome').onclick = () => { sound.play('tap'); if (S) S.over = true; show('menu'); };
})();
