/* Klondike Solitaire */
(function () {
  'use strict';
  const { $, store, sound, show, modal, closeModal, toast, confetti, vibrate, seg, setSeg, rng, shuffle, todayKey, daySeed, fmtTime } = G;
  const SUITS = ['♠', '♥', '♦', '♣'], RANKS = ['', 'A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
  const FACE = { 11: '♞', 12: '♛', 13: '♚' };
  const red = c => c.s === 1 || c.s === 2;
  const st = store.get('stats', { played: 0, won: 0, best: {}, daily: {}, streak: 0, lastDaily: '' });
  const save = () => store.set('stats', st);
  const getDraw = seg($('#drawSeg'), v => store.set('draw', v)); setSeg($('#drawSeg'), store.get('draw', '1'));
  function renderStats() {
    $('#dailyDone').textContent = st.daily[todayKey()] ? '✅' : '';
    $('#btnResume').hidden = !(S && !S.over && S.moves > 0);
    $('#stats').innerHTML = `<div class="stat"><b>${st.won}</b><span>Games won</span></div><div class="stat"><b>${st.played ? Math.round(st.won / st.played * 100) : 0}%</b><span>Win rate</span></div><div class="stat"><b>${st.best[1] ? fmtTime(st.best[1]) : '–'}</b><span>Best Draw 1</span></div><div class="stat"><b>${st.best[3] ? fmtTime(st.best[3]) : '–'}</b><span>Best Draw 3</span></div>`;
  }

  /* ---------- state ---------- */
  let S = null;
  const PILES = ['s', 'w', 'f0', 'f1', 'f2', 'f3', 't0', 't1', 't2', 't3', 't4', 't5', 't6'];
  function deal(daily) {
    const deck = []; let id = 0;
    for (let s = 0; s < 4; s++) for (let r = 1; r <= 13; r++) deck.push({ id: id++, s, r, up: false });
    shuffle(deck, daily ? rng(daySeed() * 31 + 7) : Math.random);
    const p = {}; PILES.forEach(k => p[k] = []);
    for (let i = 0; i < 7; i++) for (let j = i; j < 7; j++) { const c = deck.pop(); c.up = i === j; p['t' + j].push(c); }
    p.s = deck;
    return p;
  }
  function start(daily) {
    if (S && !S.over && S.moves > 0) { st.played++; save(); }
    const draw = daily ? 3 : +getDraw();
    S = { p: deal(daily), draw, daily, moves: 0, score: 0, hist: [], t0: 0, el: 0, over: false, counted: false };
    st.played++; save(); S.counted = true;
    board.innerHTML = ''; els.clear(); slots = null;
    show('game'); layout(); render(); tick();
    clearInterval(timer); timer = setInterval(tick, 1000);
    sound.play('whoosh');
  }
  let timer = 0;
  const elapsed = () => S.el + (S.t0 ? (Date.now() - S.t0) / 1000 : 0);
  function tick() {
    if (!S) return;
    $('#timePill').textContent = '⏱ ' + fmtTime(elapsed());
    $('#movePill').textContent = S.moves + (S.moves === 1 ? ' move' : ' moves');
    $('#scorePill').textContent = S.score + ' pts';
  }
  const top = k => S.p[k][S.p[k].length - 1];
  const snap = () => JSON.stringify({ p: S.p, score: S.score });

  /* ---------- rules ---------- */
  function canDrop(cards, k) {
    const c = cards[0], t = top(k);
    if (k[0] === 'f') return cards.length === 1 && (t ? t.s === c.s && t.r === c.r - 1 : c.r === 1);
    if (k[0] === 't') return t ? t.up && red(t) !== red(c) && t.r === c.r + 1 : c.r === 13;
    return false;
  }
  function doMove(from, idx, to, silent) {
    S.hist.push(snap());
    if (!S.t0) S.t0 = Date.now();
    const cards = S.p[from].splice(idx);
    S.p[to].push(...cards);
    if (to[0] === 'f') S.score += 10;
    if (from === 'w' && to[0] === 't') S.score += 5;
    if (from[0] === 'f' && to[0] === 't') S.score = Math.max(0, S.score - 15);
    const t = top(from);
    let flipped = null;
    if (from[0] === 't' && t && !t.up) { t.up = true; S.score += 5; flipped = t.id; }
    S.moves++;
    if (!silent) sound.play(to[0] === 'f' ? 'place' : 'flip');
    render(flipped);
    checkWin();
  }
  function stockClick() {
    if (S.over) return;
    if (!S.t0) S.t0 = Date.now();
    if (!S.p.s.length) {
      if (!S.p.w.length) return;
      S.hist.push(snap());
      S.p.s = S.p.w.reverse().map(c => (c.up = false, c)); S.p.w = [];
      S.score = Math.max(0, S.score - (S.draw === 1 ? 20 : 0));
      S.moves++; sound.play('whoosh'); render(); return;
    }
    S.hist.push(snap());
    for (let i = 0; i < S.draw && S.p.s.length; i++) { const c = S.p.s.pop(); c.up = true; S.p.w.push(c); }
    S.moves++; sound.play('flip'); render();
  }

  /* ---------- layout & render ---------- */
  const board = $('#board');
  const els = new Map();
  let slots = null, L = {};
  function layout() {
    const W = board.clientWidth || 360;
    const avail = Math.max(420, window.innerHeight - board.getBoundingClientRect().top - 74);
    board.style.height = avail + 'px';
    const pad = Math.max(6, W * .02), gap = Math.max(4, W * .014);
    let cw = Math.min(112, (W - pad * 2 - gap * 6) / 7, (avail - pad * 2) / 1.42 / 3.3);
    const ch = cw * 1.42;
    const ox = Math.max(0, (W - (cw * 7 + gap * 6)) / 2 - pad);
    L = { pad, gap, cw, ch, H: avail, ty: pad + ch + gap * 2.2 };
    board.style.setProperty('--cw', cw + 'px'); board.style.setProperty('--ch', ch + 'px');
    const x = i => ox + pad + i * (cw + gap);
    L.pos = { s: [x(0), pad], w: [x(1), pad], f0: [x(3), pad], f1: [x(4), pad], f2: [x(5), pad], f3: [x(6), pad] };
    for (let i = 0; i < 7; i++) L.pos['t' + i] = [x(i), L.ty];
    if (!slots) {
      slots = {};
      for (const k of PILES) {
        const d = document.createElement('div'); d.className = 'slot' + (k === 's' ? ' stock' : ''); d.dataset.k = k;
        d.textContent = k === 's' ? '↻' : k[0] === 'f' ? 'A' : '';
        board.appendChild(d); slots[k] = d;
      }
    }
    for (const k of PILES) { const d = slots[k]; d.style.left = L.pos[k][0] + 'px'; d.style.top = L.pos[k][1] + 'px'; d.style.width = cw + 'px'; d.style.height = ch + 'px'; }
  }
  window.addEventListener('resize', () => { if (S && document.getElementById('game').classList.contains('active')) { layout(); render(); } });
  function fan(k) {
    const pile = S.p[k], n = pile.length;
    let fd = L.ch * .12, fu = L.ch * .3;
    const downs = pile.filter(c => !c.up).length, ups = n - downs;
    const room = L.H - L.ty - L.ch - L.pad;
    const need = downs * fd + Math.max(0, ups - 1) * fu;
    if (need > room && n > 1) { const f = room / need; fd *= Math.max(.4, f); fu *= f; }
    const out = []; let y = L.ty;
    for (let i = 0; i < n; i++) { out.push(y); y += pile[i].up ? fu : fd; }
    return out;
  }
  function cardEl(c) {
    let e = els.get(c.id);
    if (!e) {
      e = document.createElement('div'); e.dataset.id = c.id;
      e.innerHTML = `<span class="tl">${RANKS[c.r]}<i>${SUITS[c.s]}</i></span>${FACE[c.r] ? `<span class="face">${FACE[c.r]}</span>` : `<span class="mid">${SUITS[c.s]}</span>`}`;
      e.style.left = L.pos.s[0] + 'px'; e.style.top = L.pos.s[1] + 'px';
      board.appendChild(e); els.set(c.id, e);
    }
    return e;
  }
  function render(flipped) {
    let z = 1;
    const place = (c, x, y, k, i) => {
      const e = cardEl(c);
      e.className = 'card' + (red(c) ? ' red' : '') + (c.up ? '' : ' down') + (c.id === flipped ? ' flipin' : '');
      e.style.left = x + 'px'; e.style.top = y + 'px'; e.style.zIndex = 10 + z++;
      e.dataset.k = k; e.dataset.i = i;
    };
    S.p.s.forEach((c, i) => place(c, L.pos.s[0], L.pos.s[1], 's', i));
    const wn = S.p.w.length;
    S.p.w.forEach((c, i) => { const off = S.draw === 3 ? Math.max(0, i - (wn - 3)) * L.cw * .26 : 0; place(c, L.pos.w[0] + off, L.pos.w[1], 'w', i); });
    for (let f = 0; f < 4; f++) S.p['f' + f].forEach((c, i) => place(c, L.pos['f' + f][0], L.pos['f' + f][1], 'f' + f, i));
    for (let t = 0; t < 7; t++) { const ys = fan('t' + t); S.p['t' + t].forEach((c, i) => place(c, L.pos['t' + t][0], ys[i], 't' + t, i)); }
    slots.s.textContent = S.p.s.length ? '' : (S.p.w.length ? '↻' : '✕');
    $('#btnUndo').disabled = !S.hist.length || S.over;
    const auto = !S.over && !S.p.s.length && !S.p.w.length && PILES.filter(k => k[0] === 't').every(k => S.p[k].every(c => c.up));
    $('#btnAuto').hidden = !auto;
    tick();
  }

  /* ---------- input ---------- */
  let drag = null;
  board.addEventListener('pointerdown', e => {
    if (!S || S.over || drag) return;
    const ce = e.target.closest('.card'), sl = e.target.closest('.slot');
    clearHints();
    if (ce && ce.dataset.k === 's' || sl && sl.dataset.k === 's') { stockClick(); return; }
    if (!ce || ce.classList.contains('down')) return;
    const k = ce.dataset.k, i = +ce.dataset.i;
    if (k === 'w' && i !== S.p.w.length - 1) return;
    if (k[0] === 'f' && i !== S.p[k].length - 1) return;
    const cards = S.p[k].slice(i);
    const ids = cards.map(c => c.id);
    drag = { k, i, ids, x0: e.clientX, y0: e.clientY, moved: false, pid: e.pointerId };
    try { board.setPointerCapture(e.pointerId); } catch (_) { }
  });
  board.addEventListener('pointermove', e => {
    if (!drag) return;
    const dx = e.clientX - drag.x0, dy = e.clientY - drag.y0;
    if (!drag.moved && Math.hypot(dx, dy) < 7) return;
    if (!drag.moved) { drag.moved = true; drag.ids.forEach((id, n) => { const el = els.get(id); el.classList.add('drag'); el.style.zIndex = 500 + n; }); sound.play('select'); }
    drag.ids.forEach(id => { els.get(id).style.transform = `translate(${dx}px, ${dy}px)`; });
  });
  const endDrag = e => {
    if (!drag) return;
    const d = drag; drag = null;
    const cards = S.p[d.k].slice(d.i);
    if (!d.moved) { autoMove(d.k, d.i); return; }
    const el = els.get(d.ids[0]); const r = el.getBoundingClientRect(), br = board.getBoundingClientRect();
    const cx = r.left - br.left + L.cw / 2, cy = r.top - br.top + L.ch / 2;
    let best = null, bd = 1e9;
    for (const k of PILES) {
      if (k === d.k || k === 's' || k === 'w') continue;
      if (!canDrop(cards, k)) continue;
      const [px, py0] = L.pos[k];
      let py = py0; if (k[0] === 't' && S.p[k].length) { const ys = fan(k); py = ys[ys.length - 1]; }
      const dist = Math.hypot(cx - (px + L.cw / 2), (cy - (py + L.ch / 2)) * (k[0] === 't' ? .5 : 1));
      if (dist < bd) { bd = dist; best = k; }
    }
    d.ids.forEach(id => { const x = els.get(id); x.classList.remove('drag'); x.style.transform = ''; });
    if (best && bd < L.cw * 1.3) doMove(d.k, d.i, best);
    else { render(); sound.play('tap'); }
  };
  board.addEventListener('pointerup', endDrag); board.addEventListener('pointercancel', endDrag);

  function autoMove(k, i) {
    const cards = S.p[k].slice(i);
    const opts = [];
    if (cards.length === 1) for (let f = 0; f < 4; f++) if (canDrop(cards, 'f' + f)) opts.push('f' + f);
    const tabs = [];
    for (let t = 0; t < 7; t++) { const kk = 't' + t; if (kk !== k && canDrop(cards, kk)) tabs.push(kk); }
    // prefer non-empty columns, don't shuffle a king from one empty-bottom column to another
    tabs.sort((a, b) => (S.p[b].length ? 1 : 0) - (S.p[a].length ? 1 : 0));
    const useful = tabs.filter(kk => !(cards[0].r === 13 && i === 0 && k[0] === 't' && !S.p[kk].length));
    opts.push(...useful);
    if (opts.length) doMove(k, i, opts[0]);
    else { sound.play('error'); cards.forEach(c => { const e = els.get(c.id); e.classList.remove('shake'); void e.offsetWidth; e.classList.add('shake'); }); }
  }
  function findHint() {
    const srcs = [];
    if (S.p.w.length) srcs.push(['w', S.p.w.length - 1]);
    for (let t = 0; t < 7; t++) { const p = S.p['t' + t]; const i = p.findIndex(c => c.up); if (i >= 0) { for (let j = i; j < p.length; j++) srcs.push(['t' + t, j]); } }
    // foundation moves first
    for (const [k, i] of srcs) { if (i !== S.p[k].length - 1) continue; for (let f = 0; f < 4; f++) if (canDrop([S.p[k][i]], 'f' + f)) return { k, i, to: 'f' + f }; }
    for (const [k, i] of srcs) {
      const cards = S.p[k].slice(i);
      for (let t = 0; t < 7; t++) {
        const kk = 't' + t; if (kk === k || !canDrop(cards, kk)) continue;
        if (k[0] === 't' && i === 0 && !S.p[kk].length) continue; // pointless king shuffle
        if (k[0] === 't' && i > 0 && S.p[k][i - 1].up && !S.p[kk].length) continue;
        if (k[0] === 't' && i > 0 && S.p[k][i - 1].up && S.p[k][i - 1].r === S.p[kk][S.p[kk].length - 1]?.r && k !== 'w') continue; // same-shape swap
        return { k, i, to: kk };
      }
    }
    if (S.p.s.length || S.p.w.length) return { stock: true };
    return null;
  }
  function clearHints() { board.querySelectorAll('.hint').forEach(e => e.classList.remove('hint')); }
  $('#btnHint').onclick = () => {
    if (!S || S.over) return; clearHints();
    const h = findHint();
    if (!h) { toast('No moves left – try Undo or a new deal'); sound.play('error'); return; }
    sound.play('reveal');
    if (h.stock) { (S.p.s.length ? els.get(top('s').id) : slots.s).classList.add('hint'); toast('Turn a card from the stock'); return; }
    S.p[h.k].slice(h.i).forEach(c => els.get(c.id).classList.add('hint'));
    const tt = top(h.to); (tt ? els.get(tt.id) : slots[h.to]).classList.add('hint');
  };
  $('#btnUndo').onclick = () => {
    if (!S || S.over || !S.hist.length) return;
    const o = JSON.parse(S.hist.pop()); S.p = o.p; S.score = o.score; S.moves++;
    sound.play('whoosh'); render();
  };
  $('#btnAuto').onclick = async () => {
    if (!S || S.over) return;
    $('#btnAuto').hidden = true;
    let moved = true;
    while (moved && !S.over) {
      moved = false;
      let best = null;
      for (let t = 0; t < 7; t++) { const c = top('t' + t); if (!c) continue; for (let f = 0; f < 4; f++) if (canDrop([c], 'f' + f) && (!best || c.r < best.c.r)) best = { c, k: 't' + t, f: 'f' + f }; }
      if (best) { doMove(best.k, S.p[best.k].length - 1, best.f, true); sound.play('tick'); moved = true; await new Promise(r => setTimeout(r, 90)); }
    }
  };
  function checkWin() {
    if (!['f0', 'f1', 'f2', 'f3'].every(k => S.p[k].length === 13)) return;
    S.over = true; clearInterval(timer); $('#btnAuto').hidden = true; $('#btnUndo').disabled = true;
    const t = Math.round(elapsed());
    st.won++;
    const rec = !S.daily && (!st.best[S.draw] || t < st.best[S.draw]); if (rec) st.best[S.draw] = t;
    if (S.daily) {
      const k = todayKey();
      if (!st.daily[k]) { const y = new Date(); y.setDate(y.getDate() - 1); const yk = y.getFullYear() + '-' + String(y.getMonth() + 1).padStart(2, '0') + '-' + String(y.getDate()).padStart(2, '0'); st.streak = st.lastDaily === yk ? (st.streak || 0) + 1 : 1; st.lastDaily = k; st.daily[k] = t; }
    }
    const bonus = Math.max(0, Math.round(700000 / Math.max(30, t)) / 100 | 0);
    S.score += bonus; save(); tick();
    // celebratory card bounce
    els.forEach((e, id) => { e.style.transition = `transform .6s ${Math.random() * .6}s cubic-bezier(.3,1.6,.5,1)`; e.style.transform = `translateY(${-20 - Math.random() * 30}px) rotate(${(Math.random() - .5) * 30}deg)`; });
    setTimeout(() => els.forEach(e => { e.style.transform = ''; }), 1300);
    setTimeout(() => {
      sound.play('win'); confetti(160);
      const m = modal(`<div class="big-emoji">🏆</div><h2>${S.daily ? 'Daily Deal solved!' : 'You won!'}</h2><p>Time <b>${fmtTime(t)}</b> · ${S.moves} moves · <b>${S.score}</b> pts${rec ? '<br>🎉 New best time!' : ''}${S.daily ? `<br>Daily streak ${st.streak} 🔥` : ''}</p><div class="actions"><button class="btn" id="ag">New game</button><button class="btn secondary" id="mn">Menu</button></div>`, { dismissable: false });
      m.querySelector('#ag').onclick = () => { closeModal(m); start(false); };
      m.querySelector('#mn').onclick = () => { closeModal(m); renderStats(); show('menu'); };
    }, 900);
  }

  $('#btnNew').onclick = () => { if (!S) return; start(S.daily); };
  $('#btnPlay').onclick = () => { sound.play('pop'); start(false); };
  $('#btnDaily').onclick = () => { sound.play('pop'); start(true); };
  $('#btnResume').onclick = () => { sound.play('pop'); show('game'); layout(); render(); if (S.t0 === 0 && S.el) S.t0 = Date.now(); clearInterval(timer); timer = setInterval(tick, 1000); };
  $('#btnHome').onclick = () => { sound.play('tap'); if (S && !S.over && S.t0) { S.el = elapsed(); S.t0 = 0; } clearInterval(timer); renderStats(); show('menu'); };
  renderStats();
})();
