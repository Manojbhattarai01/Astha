/* Sudoku + Sudoku Duel */
(function () {
  'use strict';
  const { $, store, sound, show, modal, closeModal, toast, confetti, sleep, vibrate, fmtTime, seg, setSeg, rng, shuffle, daySeed, todayKey } = G;

  /* ---------- Solver / generator ---------- */
  const ROW = i => (i / 9) | 0, COL = i => i % 9, BOX = i => ((ROW(i) / 3) | 0) * 3 + ((COL(i) / 3) | 0);
  const PEERS = [];
  for (let i = 0; i < 81; i++) {
    const s = new Set();
    for (let j = 0; j < 81; j++) if (j !== i && (ROW(j) === ROW(i) || COL(j) === COL(i) || BOX(j) === BOX(i))) s.add(j);
    PEERS.push([...s]);
  }
  const UNITS = [];
  for (let k = 0; k < 9; k++) {
    UNITS.push([...Array(9)].map((_, j) => k * 9 + j));
    UNITS.push([...Array(9)].map((_, j) => j * 9 + k));
    const br = ((k / 3) | 0) * 3, bc = (k % 3) * 3;
    UNITS.push([...Array(9)].map((_, j) => (br + ((j / 3) | 0)) * 9 + bc + (j % 3)));
  }
  const UNITS_OF = [...Array(81)].map((_, i) => UNITS.filter(u => u.includes(i)));
  const popc = m => { let c = 0; while (m) { m &= m - 1; c++; } return c; };

  function solve(grid, limit, rand) {
    const g = grid.slice();
    const r = new Array(9).fill(0), c = new Array(9).fill(0), b = new Array(9).fill(0);
    for (let i = 0; i < 81; i++) if (g[i]) { const bit = 1 << g[i]; r[ROW(i)] |= bit; c[COL(i)] |= bit; b[BOX(i)] |= bit; }
    let count = 0, first = null;
    (function rec() {
      if (count >= limit) return;
      let best = -1, bestMask = 0, bestN = 10;
      for (let i = 0; i < 81; i++) {
        if (g[i]) continue;
        const m = ~(r[ROW(i)] | c[COL(i)] | b[BOX(i)]) & 0x3FE;
        const n = popc(m);
        if (n < bestN) { bestN = n; best = i; bestMask = m; if (n <= 1) break; }
      }
      if (best < 0) { count++; if (!first) first = g.slice(); return; }
      if (bestN === 0) return;
      let digits = []; for (let d = 1; d <= 9; d++) if (bestMask & (1 << d)) digits.push(d);
      if (rand) shuffle(digits, rand);
      for (const d of digits) {
        const bit = 1 << d, R = ROW(best), C = COL(best), B = BOX(best);
        g[best] = d; r[R] |= bit; c[C] |= bit; b[B] |= bit;
        rec();
        g[best] = 0; r[R] &= ~bit; c[C] &= ~bit; b[B] &= ~bit;
        if (count >= limit) return;
      }
    })();
    return { count, solution: first };
  }

  const TARGET = { easy: 40, medium: 33, hard: 28, expert: 24 };
  function generate(diff, seed) {
    const rand = rng(seed);
    const solution = solve(new Array(81).fill(0), 1, rand).solution;
    const puzzle = solution.slice();
    const order = shuffle([...Array(41).keys()], rand); // symmetric pairs
    let clues = 81;
    for (const i of order) {
      if (clues <= TARGET[diff]) break;
      const j = 80 - i;
      const a = puzzle[i], bb = puzzle[j];
      puzzle[i] = 0; puzzle[j] = 0;
      if (solve(puzzle, 2).count !== 1) { puzzle[i] = a; puzzle[j] = bb; }
      else clues -= (i === j ? 1 : 2);
    }
    // second pass for single cells on hard levels
    if (clues > TARGET[diff]) {
      for (const i of shuffle([...Array(81).keys()], rand)) {
        if (clues <= TARGET[diff]) break;
        if (!puzzle[i]) continue;
        const a = puzzle[i]; puzzle[i] = 0;
        if (solve(puzzle, 2).count !== 1) puzzle[i] = a; else clues--;
      }
    }
    return { puzzle, solution };
  }

  /* ---------- State ---------- */
  const DIFF_NAMES = { easy: 'Easy', medium: 'Medium', hard: 'Hard', expert: 'Expert' };
  const stats = store.get('stats', { solved: 0, best: {}, daily: {}, duelWins: 0 });
  const getDiff = seg($('#diffSeg'), v => store.set('diff', v));
  setSeg($('#diffSeg'), store.get('diff', 'easy'));
  const getBot = seg($('#botSeg'), v => store.set('bot', v));
  setSeg($('#botSeg'), store.get('bot', 'normal'));
  let S = null, timer = null;

  function renderMenu() {
    const b = stats.best;
    $('#stats').innerHTML = `<div class="stat"><b>${stats.solved}</b><span>Solved</span></div><div class="stat"><b>${b.easy ? fmtTime(b.easy) : '–'}</b><span>Best easy</span></div><div class="stat"><b>${b.hard ? fmtTime(b.hard) : '–'}</b><span>Best hard</span></div><div class="stat"><b>${stats.duelWins}</b><span>Duel wins</span></div>`;
    $('#dailyMark').textContent = stats.daily[todayKey()] ? '✅' : '';
    $('#btnResume').classList.toggle('hidden', !store.get('save', null));
  }
  renderMenu();

  function newState(mode, diff, gen, extra) {
    return Object.assign({
      mode, diff, puzzle: gen.puzzle, solution: gen.solution, vals: gen.puzzle.slice(),
      given: gen.puzzle.map(v => !!v), notes: new Array(81).fill(0), owner: new Array(81).fill(-1),
      sel: -1, notesOn: false, mistakes: 0, hints: 3, time: 0, undo: [], over: false
    }, extra || {});
  }

  function startClassic(diff, daily) {
    const seed = daily ? daySeed() * 13 + 5 : (Math.random() * 1e9) | 0;
    toast('Generating puzzle…', 700);
    setTimeout(() => {
      S = newState('classic', daily ? 'medium' : diff, generate(daily ? 'medium' : diff, seed), { daily: !!daily });
      enterGame();
    }, 30);
  }
  function startDuel(bot) {
    S = newState('duel', 'medium', generate('medium', (Math.random() * 1e9) | 0), { bot, botLevel: getBot(), turn: 0, scores: [0, 0] });
    enterGame();
    if (bot) toast('You go first! Place one digit per turn.');
    else toast('Player 1 starts – one digit per turn.');
  }

  function enterGame() {
    const duel = S.mode === 'duel';
    $('#soloHud').classList.toggle('hidden', duel);
    $('#duelHud').classList.toggle('hidden', !duel);
    $('#tNotes').disabled = duel; $('#tHint').disabled = duel; $('#tUndo').disabled = duel;
    $('#diffLabel').textContent = S.daily ? '📅 Daily' : DIFF_NAMES[S.diff];
    if (duel) { $('#nm0').textContent = S.bot ? 'You' : 'P1'; $('#nm1').textContent = S.bot ? '🤖 Bot' : 'P2'; }
    buildBoard(); buildPad(); render();
    show('game');
    clearInterval(timer);
    timer = setInterval(() => {
      if (S && !S.over && S.mode === 'classic' && document.visibilityState === 'visible' && $('#game').classList.contains('active') && !document.querySelector('.modal-back')) {
        S.time++; $('#timer').textContent = fmtTime(S.time);
        if (S.time % 5 === 0) persist();
      }
    }, 1000);
  }

  function persist() {
    if (!S || S.mode !== 'classic' || S.over) return;
    store.set('save', { diff: S.diff, daily: S.daily, puzzle: S.puzzle, solution: S.solution, vals: S.vals, notes: S.notes, mistakes: S.mistakes, hints: S.hints, time: S.time, day: S.daily ? todayKey() : '' });
  }

  /* ---------- Rendering ---------- */
  const board = $('#board');
  function buildBoard() {
    let h = '';
    for (let i = 0; i < 81; i++) {
      const c = COL(i), r = ROW(i);
      h += `<div class="sc ${c === 2 || c === 5 ? 'br' : ''} ${r === 2 || r === 5 ? 'bb' : ''}" data-i="${i}" role="gridcell"></div>`;
    }
    board.innerHTML = h;
  }
  function buildPad() {
    $('#pad').innerHTML = [1, 2, 3, 4, 5, 6, 7, 8, 9].map(d => `<button data-d="${d}">${d}<small></small></button>`).join('');
  }
  function render() {
    const selV = S.sel >= 0 ? S.vals[S.sel] : 0;
    const counts = new Array(10).fill(0);
    for (let i = 0; i < 81; i++) if (S.vals[i] && S.vals[i] === S.solution[i]) counts[S.vals[i]]++;
    for (let i = 0; i < 81; i++) {
      const el = board.children[i], v = S.vals[i];
      const wrong = v && v !== S.solution[i];
      let cls = 'sc' + (COL(i) === 2 || COL(i) === 5 ? ' br' : '') + (ROW(i) === 2 || ROW(i) === 5 ? ' bb' : '');
      if (S.given[i]) cls += ' given';
      else if (S.owner[i] >= 0) cls += ' p' + S.owner[i];
      if (wrong) cls += ' err';
      if (i === S.sel) cls += ' sel';
      else if (selV && v === selV) cls += ' same';
      else if (S.sel >= 0 && PEERS[S.sel].includes(i)) cls += ' peer';
      const anim = ['pop', 'flash'].filter(a => el.classList.contains(a)).join(' ');
      const full = cls + (anim ? ' ' + anim : '');
      if (el.className !== full) el.className = full;
      if (v) { if (el.textContent !== String(v) || el.firstChild && el.firstChild.nodeType !== 3) el.textContent = v; }
      else if (S.notes[i]) {
        let n = '<div class="notes">';
        for (let d = 1; d <= 9; d++) n += `<span class="${d === selV ? 'hl' : ''}">${S.notes[i] & (1 << d) ? d : ''}</span>`;
        el.innerHTML = n + '</div>';
      } else el.textContent = '';
    }
    $('#pad').classList.toggle('notes-on', S.notesOn);
    [...$('#pad').children].forEach((b, k) => { const left = 9 - counts[k + 1]; b.classList.toggle('done', left <= 0); b.querySelector('small').textContent = left; });
    $('#tNotes').classList.toggle('on', S.notesOn);
    $('#notesState').textContent = S.notesOn ? 'on' : 'off';
    $('#hintsLeft').textContent = S.hints;
    $('#mistakes').textContent = `❌ ${S.mistakes}/3`;
    $('#timer').textContent = fmtTime(S.time);
    if (S.mode === 'duel') {
      $('#pt0').textContent = S.scores[0]; $('#pt1').textContent = S.scores[1];
      $('#sc0').classList.toggle('turn', S.turn === 0 && !S.over);
      $('#sc1').classList.toggle('turn', S.turn === 1 && !S.over);
      $('#duelLeft').textContent = S.vals.filter((v, i) => !v || v !== S.solution[i]).length + ' left';
    }
  }
  function popCell(i, cls) { const el = board.children[i]; el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); setTimeout(() => el.classList.remove(cls), 800); }
  function floatText(i, txt, color) {
    const r = board.children[i].getBoundingClientRect();
    const d = document.createElement('div'); d.className = 'float-score'; d.textContent = txt; d.style.color = color;
    d.style.left = (r.left + r.width / 2 - 14) + 'px'; d.style.top = (r.top - 4) + 'px';
    document.body.appendChild(d); setTimeout(() => d.remove(), 1000);
  }

  /* ---------- Input ---------- */
  board.addEventListener('click', e => {
    const c = e.target.closest('.sc'); if (!c || !S || S.over) return;
    S.sel = +c.dataset.i; sound.play('tap'); render();
  });
  $('#pad').addEventListener('click', e => { const b = e.target.closest('button'); if (b) input(+b.dataset.d); });
  $('#tErase').onclick = () => erase();
  $('#tNotes').onclick = () => { if (!S || S.mode === 'duel') return; S.notesOn = !S.notesOn; sound.play('tap'); render(); };
  $('#tUndo').onclick = () => {
    if (!S || S.over || S.mode === 'duel') return;
    const u = S.undo.pop(); if (!u) { toast('Nothing to undo'); return; }
    S.vals = u.vals; S.notes = u.notes; sound.play('whoosh'); render(); persist();
  };
  $('#tHint').onclick = () => {
    if (!S || S.over || S.mode === 'duel') return;
    if (S.hints <= 0) { toast('No hints left'); sound.play('error'); return; }
    let target = S.sel >= 0 && S.vals[S.sel] !== S.solution[S.sel] ? S.sel : -1;
    if (target < 0) {
      // choose the empty cell with the fewest candidates
      let best = 99;
      for (let i = 0; i < 81; i++) {
        if (S.vals[i] === S.solution[i]) continue;
        let m = 0x3FE; PEERS[i].forEach(p => { if (S.vals[p] && S.vals[p] === S.solution[p]) m &= ~(1 << S.vals[p]); });
        const n = popc(m); if (n < best) { best = n; target = i; }
      }
    }
    if (target < 0) return;
    S.hints--; S.sel = target;
    place(target, S.solution[target], true);
    sound.play('coin');
  };
  document.addEventListener('keydown', e => {
    if (!S || S.over || !$('#game').classList.contains('active') || document.querySelector('.modal-back')) return;
    if (/^[1-9]$/.test(e.key)) { input(+e.key); e.preventDefault(); }
    else if (e.key === 'Backspace' || e.key === 'Delete' || e.key === '0') erase();
    else if (e.key === 'n' || e.key === 'N') $('#tNotes').click();
    else if (e.key.startsWith('Arrow')) {
      if (S.sel < 0) S.sel = 40;
      else {
        let r = ROW(S.sel), c = COL(S.sel);
        if (e.key === 'ArrowUp') r = (r + 8) % 9; if (e.key === 'ArrowDown') r = (r + 1) % 9;
        if (e.key === 'ArrowLeft') c = (c + 8) % 9; if (e.key === 'ArrowRight') c = (c + 1) % 9;
        S.sel = r * 9 + c;
      }
      e.preventDefault(); render();
    }
  });

  function snapshot() { S.undo.push({ vals: S.vals.slice(), notes: S.notes.slice() }); if (S.undo.length > 300) S.undo.shift(); }

  function erase() {
    if (!S || S.over || S.sel < 0 || S.given[S.sel]) return;
    const i = S.sel;
    if (S.mode === 'duel' || (S.vals[i] && S.vals[i] === S.solution[i])) { sound.play('error'); return; }
    if (!S.vals[i] && !S.notes[i]) return;
    snapshot(); S.vals[i] = 0; S.notes[i] = 0; sound.play('erase'); render(); persist();
  }

  function input(d) {
    if (!S || S.over) return;
    if (S.sel < 0) { toast('Tap a cell first'); return; }
    const i = S.sel;
    if (S.given[i] || (S.vals[i] && S.vals[i] === S.solution[i])) {
      // just highlight that digit
      sound.play('tap'); return;
    }
    if (S.mode === 'duel') {
      if (S.bot && S.turn === 1) return;
      duelMove(i, d); return;
    }
    if (S.notesOn) {
      snapshot();
      if (S.vals[i]) S.vals[i] = 0;
      S.notes[i] ^= (1 << d); sound.play('mark'); render(); persist(); return;
    }
    place(i, d, false);
  }

  function completedUnits(i) { return UNITS_OF[i].filter(u => u.every(j => S.vals[j] && S.vals[j] === S.solution[j])); }

  function place(i, d, isHint) {
    snapshot();
    S.vals[i] = d; S.notes[i] = 0;
    if (d === S.solution[i]) {
      PEERS[i].forEach(p => { S.notes[p] &= ~(1 << d); });
      popCell(i, 'pop');
      const done = completedUnits(i);
      if (done.length) { done.forEach(u => u.forEach((j, k) => setTimeout(() => popCell(j, 'flash'), k * 35))); sound.play('success'); }
      else if (!isHint) sound.play('place');
      vibrate(10);
      render();
      if (S.vals.every((v, k) => v === S.solution[k])) return classicWin();
    } else {
      S.mistakes++; sound.play('error'); vibrate(120);
      render();
      if (S.mistakes >= 3) return classicLose();
      toast(S.mistakes === 2 ? 'Careful – one mistake left!' : 'That number doesn\'t fit');
    }
    persist();
  }

  function classicWin() {
    S.over = true; clearInterval(timer);
    store.set('save', null);
    stats.solved++;
    const key = S.daily ? null : S.diff;
    let rec = '';
    if (key && (!stats.best[key] || S.time < stats.best[key])) { stats.best[key] = S.time; rec = '<p>🏅 New best time!</p>'; }
    if (S.daily) stats.daily[todayKey()] = S.time;
    store.set('stats', stats); renderMenu();
    sound.play('win'); confetti();
    setTimeout(() => {
      const m = modal(`<div class="big-emoji">🎉</div><h2>Solved!</h2><p>${S.daily ? 'Daily challenge' : DIFF_NAMES[S.diff]} in <b>${fmtTime(S.time)}</b> with ${S.mistakes} mistake${S.mistakes === 1 ? '' : 's'}.</p>${rec}<div class="actions"><button class="btn" id="nx">New ${DIFF_NAMES[S.diff]} game</button><button class="btn secondary" id="mn">Menu</button></div>`, { dismissable: false });
      m.querySelector('#nx').onclick = () => { closeModal(m); startClassic(S.diff); };
      m.querySelector('#mn').onclick = () => { closeModal(m); show('menu'); };
    }, 700);
  }
  function classicLose() {
    S.over = true; clearInterval(timer);
    store.set('save', null); renderMenu();
    sound.play('lose');
    const keep = { puzzle: S.puzzle, solution: S.solution, diff: S.diff, daily: S.daily };
    setTimeout(() => {
      const m = modal(`<div class="big-emoji">😬</div><h2>Game over</h2><p>Three mistakes! Want another go at this puzzle?</p><div class="actions"><button class="btn" id="rt">Retry puzzle</button><button class="btn secondary" id="nw">New puzzle</button><button class="btn secondary" id="mn">Menu</button></div>`, { dismissable: false });
      m.querySelector('#rt').onclick = () => { closeModal(m); S = newState('classic', keep.diff, keep, { daily: keep.daily }); enterGame(); };
      m.querySelector('#nw').onclick = () => { closeModal(m); startClassic(keep.diff); };
      m.querySelector('#mn').onclick = () => { closeModal(m); show('menu'); };
    }, 600);
  }

  /* ---------- Duel ---------- */
  async function duelMove(i, d) {
    const p = S.turn;
    if (d === S.solution[i]) {
      S.vals[i] = d; S.owner[i] = p;
      const done = completedUnits(i);
      const pts = 1 + done.length * 2;
      S.scores[p] += pts;
      popCell(i, 'pop');
      done.forEach(u => u.forEach((j, k) => setTimeout(() => popCell(j, 'flash'), k * 35)));
      floatText(i, '+' + pts, p ? 'var(--p2)' : 'var(--p1)');
      sound.play(done.length ? 'success' : 'place');
    } else {
      S.vals[i] = d; S.owner[i] = p; render();
      S.scores[p] -= 1;
      floatText(i, '−1', 'var(--bad)');
      sound.play('error'); vibrate(100);
      await sleep(650);
      S.vals[i] = 0; S.owner[i] = -1;
    }
    S.sel = -1;
    if (S.vals.every((v, k) => v === S.solution[k])) { render(); return duelEnd(); }
    S.turn = 1 - S.turn;
    render();
    if (S.bot && S.turn === 1) botMove();
    else if (!S.bot) toast(`Player ${S.turn + 1}'s turn`, 900);
  }

  async function botMove() {
    await sleep(700 + Math.random() * 700);
    if (!S || S.over || S.mode !== 'duel') return;
    const acc = { easy: .62, normal: .82, hard: .96 }[S.botLevel];
    // candidates from correct digits only
    const cand = [];
    for (let i = 0; i < 81; i++) {
      if (S.vals[i]) continue;
      let m = 0x3FE; PEERS[i].forEach(p => { if (S.vals[p]) m &= ~(1 << S.vals[p]); });
      // potential bonus if correct
      const bonus = UNITS_OF[i].filter(u => u.every(j => j === i || S.vals[j])).length;
      cand.push({ i, n: popc(m), m, bonus });
    }
    let choice;
    if (S.botLevel === 'hard') cand.sort((a, b) => b.bonus - a.bonus || a.n - b.n);
    else if (S.botLevel === 'normal') cand.sort((a, b) => a.n - b.n || b.bonus - a.bonus);
    else shuffle(cand);
    choice = S.botLevel === 'normal' ? cand[Math.floor(Math.random() * Math.min(3, cand.length))] : cand[0];
    let d = S.solution[choice.i];
    if (Math.random() > acc) {
      const wrong = []; for (let k = 1; k <= 9; k++) if (k !== d && (choice.m & (1 << k))) wrong.push(k);
      if (wrong.length) d = wrong[Math.floor(Math.random() * wrong.length)];
    }
    S.sel = choice.i; render(); sound.play('select');
    await sleep(350);
    duelMove(choice.i, d);
  }

  function duelEnd() {
    S.over = true;
    const [a, b] = S.scores;
    let title, emoji, youWin = true;
    if (a === b) { title = "It's a tie!"; emoji = '🤝'; }
    else if (S.bot) { youWin = a > b; title = youWin ? 'You win the duel!' : 'The bot wins!'; emoji = youWin ? '🏆' : '🤖'; if (youWin) { stats.duelWins++; store.set('stats', stats); renderMenu(); } }
    else { title = `Player ${a > b ? 1 : 2} wins!`; emoji = '🏆'; }
    sound.play(youWin ? 'win' : 'lose'); if (youWin) confetti();
    setTimeout(() => {
      const m = modal(`<div class="big-emoji">${emoji}</div><h2>${title}</h2><p><b style="color:var(--p1)">${S.bot ? 'You' : 'P1'}: ${a}</b> &nbsp;·&nbsp; <b style="color:var(--p2)">${S.bot ? 'Bot' : 'P2'}: ${b}</b></p><div class="actions"><button class="btn" id="ag">Rematch</button><button class="btn secondary" id="mn">Menu</button></div>`, { dismissable: false });
      m.querySelector('#ag').onclick = () => { closeModal(m); startDuel(S.bot); };
      m.querySelector('#mn').onclick = () => { closeModal(m); show('menu'); };
    }, 700);
  }

  /* ---------- Menu ---------- */
  $('#btnNew').onclick = () => { sound.play('pop'); startClassic(getDiff()); };
  $('#btnDaily').onclick = () => { sound.play('pop'); startClassic('medium', true); };
  $('#btnResume').onclick = () => {
    const sv = store.get('save', null); if (!sv) return;
    sound.play('pop');
    S = newState('classic', sv.diff, { puzzle: sv.puzzle, solution: sv.solution }, { daily: sv.daily });
    Object.assign(S, { vals: sv.vals, notes: sv.notes, mistakes: sv.mistakes, hints: sv.hints, time: sv.time });
    enterGame();
  };
  $('#btnDuelBot').onclick = () => { sound.play('pop'); startDuel(true); };
  $('#btnDuel2p').onclick = () => { sound.play('pop'); startDuel(false); };
  $('#btnHome').onclick = () => { sound.play('tap'); persist(); renderMenu(); show('menu'); };
  window.addEventListener('pagehide', persist);
})();
