/* Water Sort Puzzle */
(function () {
  'use strict';
  const { $, store, sound, show, modal, closeModal, toast, confetti, sleep, vibrate, rng, shuffle, todayKey, daySeed } = G;
  const CAP = 4;
  const COLORS = ['#ff5d7a', '#3ec7ff', '#ffc93c', '#7be36b', '#a066ff', '#ff9a3c', '#1f6bff', '#ff7ad9', '#14b8a6', '#8b5a2b', '#9aa3b5', '#2e2a4f'];
  const P = store.get('prog', { level: 1, max: 1, stars: {}, daily: {}, streak: 0, lastDaily: '' });
  const save = () => store.set('prog', P);

  /* ---------- rules ---------- */
  const top = t => t[t.length - 1];
  function runLen(t) { let n = 0; const c = top(t); for (let i = t.length - 1; i >= 0 && t[i] === c; i--) n++; return n; }
  function canPour(a, b) { return a.length && b.length < CAP && (!b.length || top(b) === top(a)); }
  function amount(a, b) { return Math.min(runLen(a), CAP - b.length); }
  const solved = ts => ts.every(t => !t.length || (t.length === CAP && t.every(c => c === t[0])));
  const doneTube = t => t.length === CAP && t.every(c => c === t[0]);

  function solvable(start) {
    const seen = new Set(); let nodes = 0;
    const key = ts => ts.map(t => t.join(',')).sort().join('|');
    function dfs(ts) {
      if (solved(ts)) return true;
      if (++nodes > 40000) return false;
      const k = key(ts); if (seen.has(k)) return false; seen.add(k);
      for (let i = 0; i < ts.length; i++) {
        const a = ts[i]; if (!a.length || doneTube(a)) continue;
        const uni = a.every(c => c === a[0]);
        for (let j = 0; j < ts.length; j++) {
          if (i === j) continue; const b = ts[j];
          if (!canPour(a, b)) continue;
          if (uni && !b.length) continue;
          const n = amount(a, b);
          const nt = ts.map(t => t.slice());
          for (let k = 0; k < n; k++) nt[j].push(nt[i].pop());
          if (dfs(nt)) return true;
          if (!b.length) break; // all empty tubes are equivalent
        }
      }
      return false;
    }
    return dfs(start);
  }
  function colorsFor(level) { return Math.min(12, 3 + Math.floor((level + 1) / 3)); }
  function generate(seed, nc) {
    for (let attempt = 0; attempt < 60; attempt++) {
      const r = rng(seed + attempt * 101);
      const balls = []; for (let c = 0; c < nc; c++) for (let k = 0; k < CAP; k++) balls.push(c);
      shuffle(balls, r);
      const ts = []; for (let i = 0; i < nc; i++) ts.push(balls.slice(i * CAP, i * CAP + CAP));
      if (ts.some(t => t.every(c => c === t[0]))) continue;
      ts.push([], []);
      if (solvable(ts.map(t => t.slice()))) return ts;
    }
    const ts = []; for (let i = 0; i < nc; i++) ts.push([]); // fallback (should not happen)
    for (let c = 0; c < nc; c++) for (let k = 0; k < CAP; k++) ts[(c + k) % nc].push(c);
    ts.push([], []); return ts;
  }

  /* ---------- state / UI ---------- */
  let S = null;
  const wrap = $('#tubes');
  function renderMenu() {
    $('#lvlNo').textContent = P.level;
    $('#dailyDone').textContent = P.daily[todayKey()] ? '✅' : '';
    const totalStars = Object.values(P.stars).reduce((a, b) => a + b, 0);
    $('#stats').innerHTML = `<div class="stat"><b>${P.max - 1}</b><span>Levels cleared</span></div><div class="stat"><b>${totalStars}</b><span>Stars ⭐</span></div><div class="stat"><b>${P.streak || 0}</b><span>Daily streak 🔥</span></div>`;
  }
  renderMenu();

  function start(kind, level) {
    const daily = kind === 'daily';
    const lv = daily ? 0 : level;
    const nc = daily ? 9 : colorsFor(lv);
    const ts = generate(daily ? daySeed() : lv * 7919 + 13, nc);
    S = { daily, level: lv, init: ts.map(t => t.slice()), ts, sel: -1, moves: 0, hist: [], undos: 5, undosUsed: 0, extra: false, busy: false, over: false };
    $('#lvlPill').textContent = daily ? '📅 Daily' : 'Level ' + lv;
    show('game'); render(); say('Tap a tube, then tap where to pour');
  }
  const say = t => { $('#banner').textContent = t; };
  function render() {
    wrap.classList.toggle('many', S.ts.length > 9);
    wrap.innerHTML = S.ts.map((t, i) => `<div class="tube${i === S.sel ? ' sel' : ''}${doneTube(t) ? ' done' : ''}" data-i="${i}"><div class="glass">${t.map((c, k) => `<div class="layer${k === t.length - 1 ? ' top' : ''}" style="background:${COLORS[c]}"></div>`).join('')}</div></div>`).join('');
    $('#movesPill').textContent = S.moves + (S.moves === 1 ? ' move' : ' moves');
    $('#undoLeft').textContent = `(${S.undos})`;
    $('#btnUndo').disabled = !S.hist.length || !S.undos;
    $('#btnAdd').disabled = S.extra;
  }
  wrap.addEventListener('click', e => {
    const el = e.target.closest('.tube'); if (!el || !S || S.busy || S.over) return;
    const i = +el.dataset.i;
    if (S.sel < 0) {
      if (!S.ts[i].length) { sound.play('error'); return; }
      if (doneTube(S.ts[i])) { sound.play('tap'); toast('This tube is already complete'); return; }
      S.sel = i; sound.play('select'); render(); return;
    }
    if (S.sel === i) { S.sel = -1; sound.play('tap'); render(); return; }
    const a = S.ts[S.sel], b = S.ts[i];
    if (!canPour(a, b)) {
      sound.play('error'); vibrate(30);
      const t = wrap.children[i]; t.classList.add('shake'); setTimeout(() => t.classList.remove('shake'), 400);
      if (b.length && b.length < CAP) { S.sel = i; render(); sound.play('select'); }
      return;
    }
    pour(S.sel, i);
  });

  async function pour(from, to) {
    S.busy = true;
    const n = amount(S.ts[from], S.ts[to]);
    const color = COLORS[top(S.ts[from])];
    const src = wrap.children[from], dst = wrap.children[to];
    const sr = src.getBoundingClientRect(), dr = dst.getBoundingClientRect();
    const left = dr.left < sr.left;
    const dx = (dr.left + dr.width / 2) - (sr.left + sr.width / 2) + (left ? sr.height * .42 : -sr.height * .42);
    const dy = dr.top - sr.top - sr.height * .42;
    src.classList.add('pour'); src.classList.remove('sel');
    src.style.transform = `translate(${dx}px, ${dy}px) rotate(${left ? -72 : 72}deg)`;
    await sleep(320);
    const wr = wrap.getBoundingClientRect();
    const st = document.createElement('div'); st.className = 'stream'; st.style.background = color;
    st.style.left = (dr.left - wr.left + dr.width / 2 - 3.5) + 'px'; st.style.top = (dr.top - wr.top - 14) + 'px';
    st.style.height = (dr.height * (1 - S.ts[to].length * .22) - 10) + 'px';
    wrap.style.position = 'relative'; wrap.appendChild(st);
    sound.play('splash');
    S.hist.push(S.ts.map(t => t.slice()));
    // fill target progressively
    const dGlass = dst.querySelector('.glass');
    for (let k = 0; k < n; k++) {
      S.ts[to].push(S.ts[from].pop());
      const L = document.createElement('div'); L.className = 'layer'; L.style.background = color; L.style.height = '0';
      dGlass.querySelectorAll('.top').forEach(x => x.classList.remove('top')); L.classList.add('top');
      dGlass.appendChild(L); requestAnimationFrame(() => { L.style.height = '22%'; });
      const sGlass = src.querySelector('.glass'); if (sGlass.lastElementChild) sGlass.lastElementChild.remove();
      await sleep(170);
    }
    st.remove();
    src.style.transform = ''; await sleep(260);
    src.classList.remove('pour');
    S.moves++; S.sel = -1; S.busy = false;
    render();
    if (doneTube(S.ts[to])) { sound.play('good'); vibrate(20); }
    else sound.play('pop');
    if (solved(S.ts)) return win();
    if (!anyMove()) say('No useful moves left – undo or add a tube'); else say(S.moves < 3 ? 'Keep going – one color per tube' : '');
  }
  function anyMove() {
    for (let i = 0; i < S.ts.length; i++) for (let j = 0; j < S.ts.length; j++) {
      if (i === j) continue; const a = S.ts[i], b = S.ts[j];
      if (canPour(a, b) && !(doneTube(a)) && !(!b.length && a.every(c => c === a[0]))) return true;
    }
    return false;
  }

  function win() {
    S.over = true;
    let stars = 3; if (S.extra) stars--; if (S.undosUsed > 2) stars--; stars = Math.max(1, stars);
    let msg = '';
    if (S.daily) {
      const k = todayKey();
      if (!P.daily[k]) {
        const y = new Date(); y.setDate(y.getDate() - 1);
        const yk = y.getFullYear() + '-' + String(y.getMonth() + 1).padStart(2, '0') + '-' + String(y.getDate()).padStart(2, '0');
        P.streak = P.lastDaily === yk ? (P.streak || 0) + 1 : 1; P.lastDaily = k; P.daily[k] = stars;
      }
      msg = `Daily streak: ${P.streak} 🔥`;
    } else {
      P.stars[S.level] = Math.max(P.stars[S.level] || 0, stars);
      if (S.level >= P.max) P.max = S.level + 1;
      P.level = S.level + 1;
      msg = S.level + 1 > 0 && colorsFor(S.level + 1) > colorsFor(S.level) ? 'Next level adds a new color! 🎨' : '';
    }
    save(); renderMenu();
    say('Sorted! 🎉');
    setTimeout(() => {
      sound.play('win'); confetti();
      const m = modal(`<div class="big-emoji">🧪</div><h2>${S.daily ? 'Daily puzzle solved!' : 'Level ' + S.level + ' complete!'}</h2><div class="stars">${'⭐'.repeat(stars)}${'<span style="opacity:.25">⭐</span>'.repeat(3 - stars)}</div><p>${S.moves} moves${msg ? ' · ' + msg : ''}</p><div class="actions">${S.daily ? '' : '<button class="btn" id="nx">Next level ▶</button>'}<button class="btn secondary" id="rp">Replay</button><button class="btn secondary" id="mn">Menu</button></div>`, { dismissable: false });
      const nx = m.querySelector('#nx'); if (nx) nx.onclick = () => { closeModal(m); start('level', S.level + 1); };
      m.querySelector('#rp').onclick = () => { closeModal(m); S.daily ? start('daily') : start('level', S.level); };
      m.querySelector('#mn').onclick = () => { closeModal(m); show('menu'); };
    }, 500);
  }

  $('#btnUndo').onclick = () => {
    if (!S || S.busy || S.over || !S.hist.length || !S.undos) return;
    S.ts = S.hist.pop(); if (S.extra && S.ts.length < S.init.length + 1) S.ts.push([]);
    S.undos--; S.undosUsed++; S.moves = Math.max(0, S.moves - 1); S.sel = -1;
    sound.play('whoosh'); render(); say('');
  };
  $('#btnAdd').onclick = () => {
    if (!S || S.busy || S.over || S.extra) return;
    S.extra = true; S.ts.push([]); S.sel = -1; sound.play('coin'); render(); say('Extra tube added (max 2 stars)');
  };
  $('#btnRestart').onclick = () => { if (!S || S.busy) return; sound.play('whoosh'); S.daily ? start('daily') : start('level', S.level); };
  $('#btnPlay').onclick = () => { sound.play('pop'); start('level', P.level); };
  $('#btnDaily').onclick = () => { sound.play('pop'); start('daily'); };
  $('#btnLevels').onclick = () => {
    sound.play('tap');
    const n = Math.max(30, Math.ceil((P.max + 5) / 5) * 5);
    let h = '';
    for (let l = 1; l <= n; l++) h += `<button data-l="${l}" ${l > P.max ? 'disabled' : ''} class="${l === P.level ? 'cur' : ''}">${l > P.max ? '🔒' : l}<small>${'⭐'.repeat(P.stars[l] || 0)}</small></button>`;
    const m = modal(`<h2>Choose level</h2><div class="lv-grid">${h}</div><div class="actions"><button class="btn secondary" data-close>Close</button></div>`);
    m.querySelector('.lv-grid').onclick = e => { const b = e.target.closest('button[data-l]'); if (!b || b.disabled) return; closeModal(m); start('level', +b.dataset.l); };
  };
  $('#btnHome').onclick = () => { sound.play('tap'); if (S) S.over = true; renderMenu(); show('menu'); };
})();
