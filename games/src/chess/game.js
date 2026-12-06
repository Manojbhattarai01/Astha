/* Chess UI */
(function () {
  'use strict';
  const { $, store, sound, show, modal, closeModal, toast, confetti, sleep, vibrate, seg, setSeg } = G;
  const E = ChessEngine();
  const GLYPH = { k: '♚', q: '♛', r: '♜', b: '♝', n: '♞', p: '♟' };
  const VS = '︎';
  const LEVELS = { 1: { depth: 1, time: 300, noise: 350, random: .25, name: 'Beginner' }, 2: { depth: 2, time: 500, noise: 90, random: .05, name: 'Easy' }, 3: { depth: 3, time: 1000, noise: 15, name: 'Medium' }, 4: { depth: 6, time: 2200, noise: 0, name: 'Hard' } };

  const stats = store.get('stats', { wins: {}, games: 0, draws: 0 });
  const getLvl = seg($('#lvlSeg'), v => store.set('lvl', v)); setSeg($('#lvlSeg'), store.get('lvl', '2'));
  const getColor = seg($('#colorSeg'), v => store.set('color', v)); setSeg($('#colorSeg'), store.get('color', 'w'));
  $('#autoFlip').checked = store.get('autoFlip', true);
  $('#autoFlip').onchange = () => store.set('autoFlip', $('#autoFlip').checked);
  function renderStats() {
    const w = stats.wins;
    $('#stats').innerHTML = [1, 2, 3, 4].map(l => `<div class="stat"><b>${w[l] || 0}</b><span>${LEVELS[l].name} wins</span></div>`).join('');
  }
  renderStats();

  /* ---------- Worker (falls back to main thread) ---------- */
  let worker = null;
  try {
    const src = ChessEngine.toString() + '\nconst E=ChessEngine();self.onmessage=function(e){self.postMessage(E.search(e.data.pos,e.data.opts));};';
    worker = new Worker(URL.createObjectURL(new Blob([src], { type: 'text/javascript' })));
    worker.onerror = () => { worker = null; };
  } catch (e) { worker = null; }
  function think(pos, opts) {
    return new Promise(res => {
      if (worker) {
        let done = false;
        const to = setTimeout(() => { if (!done) { done = true; worker = null; res(E.search(E.clonePos(pos), opts)); } }, opts.time + 4000);
        worker.onmessage = e => { if (!done) { done = true; clearTimeout(to); res(e.data); } };
        try { worker.postMessage({ pos, opts }); } catch (e) { done = true; clearTimeout(to); worker = null; res(E.search(E.clonePos(pos), opts)); }
      } else setTimeout(() => res(E.search(E.clonePos(pos), opts)), 30);
    });
  }

  /* ---------- State ---------- */
  let S = null;
  function newGame(mode) {
    const pos = E.startPosition();
    let human = 'w';
    if (mode === 'bot') { const c = getColor(); human = c === 'r' ? (Math.random() < .5 ? 'w' : 'b') : c; }
    S = { mode, pos, human, lvl: +getLvl(), history: [], sans: [], keys: [E.key(pos)], sel: -1, targets: [], last: null, over: false, thinking: false, flipped: mode === 'bot' && human === 'b', hint: null, token: 0 };
    $('#nameBottom').textContent = mode === 'bot' ? 'You' : (S.flipped ? 'Black' : 'White');
    $('#nameTop').textContent = mode === 'bot' ? `🤖 Computer · ${LEVELS[S.lvl].name}` : 'Black';
    $('#btnHint').disabled = false;
    show('game');
    buildBoard(); render();
    sound.play('whoosh');
    if (mode === 'bot' && human === 'b') botMove();
  }

  /* ---------- Board ---------- */
  const board = $('#board');
  function buildBoard() {
    let h = '';
    for (let k = 0; k < 64; k++) h += `<div class="sq" data-k="${k}"></div>`;
    board.innerHTML = h;
  }
  const sqAt = k => S.flipped ? 63 - k : k; // display index -> board square
  const elFor = sq => board.children[S.flipped ? 63 - sq : sq];

  function render(anim) {
    const pos = S.pos;
    const kingInCheck = E.inCheck(pos, pos.turn) ? pos.board.indexOf(pos.turn === 'w' ? 'K' : 'k') : -1;
    const tset = new Map(S.targets.map(m => [m.to, m]));
    for (let k = 0; k < 64; k++) {
      const sq = sqAt(k), el = board.children[k];
      const r = sq >> 3, c = sq & 7;
      let cls = 'sq ' + ((r + c) % 2 ? 'd' : 'l');
      if (S.last && (S.last.from === sq || S.last.to === sq)) cls += ' last';
      if (sq === S.sel) cls += ' sel';
      if (sq === kingInCheck) cls += ' check';
      if (S.hint && (S.hint.from === sq || S.hint.to === sq)) cls += ' hint';
      if (tset.has(sq)) cls += ' move' + (pos.board[sq] || tset.get(sq).flag === 'ep' ? ' cap' : '');
      el.className = cls;
      const p = pos.board[sq];
      let h = p ? `<span class="pc ${E.colorOf(p)}">${GLYPH[E.type(p)]}${VS}</span>` : '';
      const dr = (k >> 3), dc = k & 7;
      if (dc === 0) h += `<span class="coord r">${8 - r}</span>`;
      if (dr === 7) h += `<span class="coord f">${'abcdefgh'[c]}</span>`;
      el.innerHTML = h;
    }
    if (anim) {
      const toEl = elFor(anim.to), fromEl = elFor(anim.from);
      const a = toEl.getBoundingClientRect(), b = fromEl.getBoundingClientRect();
      const pc = toEl.querySelector('.pc');
      if (pc) { pc.style.setProperty('--dx', (b.left - a.left) + 'px'); pc.style.setProperty('--dy', (b.top - a.top) + 'px'); pc.classList.add('anim'); }
    }
    // players & captures
    const bottomColor = S.flipped ? 'b' : 'w', topColor = bottomColor === 'w' ? 'b' : 'w';
    $('#barBottom').classList.toggle('turn', pos.turn === bottomColor && !S.over);
    $('#barTop').classList.toggle('turn', pos.turn === topColor && !S.over);
    if (S.mode === 'pvp') { $('#nameBottom').textContent = bottomColor === 'w' ? 'White' : 'Black'; $('#nameTop').textContent = topColor === 'w' ? 'White' : 'Black'; }
    const caps = capturedBy();
    const diff = materialDiff();
    $('#capsBottom').innerHTML = caps[bottomColor] + (diff * (bottomColor === 'w' ? 1 : -1) > 0 ? `<b>+${Math.abs(diff)}</b>` : '');
    $('#capsTop').innerHTML = caps[topColor] + (diff * (topColor === 'w' ? 1 : -1) > 0 ? `<b>+${Math.abs(diff)}</b>` : '');
    // moves
    let mh = '';
    for (let i = 0; i < S.sans.length; i += 2) mh += `<li class="n">${i / 2 + 1}.</li><li class="${i === S.sans.length - 1 ? 'cur' : ''}">${S.sans[i]}</li><li class="${i + 1 === S.sans.length - 1 ? 'cur' : ''}">${S.sans[i + 1] || ''}</li>`;
    $('#moves').innerHTML = mh; $('#moves').scrollTop = 1e6;
    status();
  }
  const PV = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };
  function capturedBy() {
    const start = { p: 8, n: 2, b: 2, r: 2, q: 1 };
    const out = { w: '', b: '' };
    for (const col of ['w', 'b']) {
      const opp = col === 'w' ? 'b' : 'w';
      for (const t of ['q', 'r', 'b', 'n', 'p']) {
        const have = S.pos.board.filter(p => p && E.colorOf(p) === opp && E.type(p) === t).length;
        const missing = Math.max(0, start[t] - have);
        out[col] += `<span>${GLYPH[t]}${VS}</span>`.repeat(missing);
      }
    }
    return out;
  }
  function materialDiff() { let d = 0; S.pos.board.forEach(p => { if (p) d += (E.colorOf(p) === 'w' ? 1 : -1) * PV[E.type(p)]; }); return d; }
  function status(msg, alert) {
    const st = $('#status');
    st.classList.toggle('alert', !!alert);
    st.classList.remove('thinking');
    if (msg) { st.textContent = msg; return; }
    if (S.over) return;
    const side = S.pos.turn === 'w' ? 'White' : 'Black';
    const chk = E.inCheck(S.pos, S.pos.turn);
    if (S.mode === 'bot') {
      if (S.thinking) { st.textContent = '🤖 Thinking'; st.classList.add('thinking'); }
      else st.textContent = chk ? '⚠️ Check! Your move' : 'Your move';
    } else st.textContent = `${side} to move${chk ? ' – check!' : ''}`;
    st.classList.toggle('alert', chk);
  }

  /* ---------- Input ---------- */
  board.addEventListener('click', e => {
    const el = e.target.closest('.sq'); if (!el || !S || S.over || S.thinking) return;
    if (S.mode === 'bot' && S.pos.turn !== S.human) return;
    const sq = sqAt(+el.dataset.k);
    const p = S.pos.board[sq];
    const target = S.targets.filter(m => m.to === sq);
    if (target.length) {
      if (target.length > 1) return choosePromo(target);
      return playMove(target[0]);
    }
    if (p && E.colorOf(p) === S.pos.turn) {
      S.sel = sq; S.targets = E.legal(S.pos).filter(m => m.from === sq);
      sound.play('select');
      if (!S.targets.length) toast('That piece has no legal moves');
    } else { S.sel = -1; S.targets = []; }
    render();
  });

  function choosePromo(moves) {
    const col = S.pos.turn;
    const m = modal(`<h2>Promote to…</h2><div class="promo">${['q', 'r', 'b', 'n'].map(t => `<button data-t="${t}"><span class="pc ${col}">${GLYPH[t]}${VS}</span></button>`).join('')}</div>`);
    m.querySelectorAll('[data-t]').forEach(b => b.onclick = () => {
      closeModal(m);
      const mv = moves.find(x => x.promo.toLowerCase() === b.dataset.t);
      playMove(mv);
    });
  }

  function playMove(m) {
    const san = E.san(S.pos, m);
    S.history.push({ pos: E.clonePos(S.pos), last: S.last, key: S.keys.slice() });
    E.make(S.pos, m);
    S.sans.push(san); S.keys.push(E.key(S.pos));
    S.last = { from: m.from, to: m.to }; S.sel = -1; S.targets = []; S.hint = null;
    if (san.includes('#')) sound.play('check');
    else if (san.includes('+')) { sound.play('check'); vibrate(40); }
    else if (m.flag.startsWith('castle')) { sound.play('clack'); setTimeout(() => sound.play('clack'), 120); }
    else if (m.promo) sound.play('coin');
    else if (m.captured) sound.play('capture');
    else sound.play('clack');
    if (S.mode === 'pvp' && $('#autoFlip').checked) {
      render(); // show move first in current orientation
      if (!checkEnd()) setTimeout(() => { if (S && !S.over) { S.flipped = S.pos.turn === 'b'; render(); } }, 450);
      return;
    }
    render(m);
    if (checkEnd()) return;
    if (S.mode === 'bot' && S.pos.turn !== S.human) botMove();
  }

  async function botMove() {
    S.thinking = true; status();
    const token = ++S.token;
    const L = LEVELS[S.lvl];
    const started = Date.now();
    let mv;
    const legal = E.legal(S.pos);
    if (L.random && Math.random() < L.random) mv = legal[(Math.random() * legal.length) | 0];
    else {
      const r = await think(E.clonePos(S.pos), { depth: L.depth, time: L.time, noise: L.noise });
      if (r) mv = legal.find(m => m.from === r.from && m.to === r.to && (m.promo || '') === (r.promo || ''));
      if (!mv) mv = legal[0];
    }
    const wait = 450 - (Date.now() - started);
    if (wait > 0) await sleep(wait);
    if (!S || token !== S.token || S.over) return;
    S.thinking = false;
    playMove(mv);
  }

  function checkEnd() {
    const pos = S.pos;
    const moves = E.legal(pos);
    let result = null, reason = '';
    if (!moves.length) {
      if (E.inCheck(pos, pos.turn)) { result = pos.turn === 'w' ? 'b' : 'w'; reason = 'Checkmate'; }
      else { result = 'draw'; reason = 'Stalemate'; }
    } else if (pos.half >= 100) { result = 'draw'; reason = '50-move rule'; }
    else if (S.keys.filter(k => k === S.keys[S.keys.length - 1]).length >= 3) { result = 'draw'; reason = 'Threefold repetition'; }
    else if (E.insufficient(pos)) { result = 'draw'; reason = 'Insufficient material'; }
    if (!result) return false;
    endGame(result, reason);
    return true;
  }

  function endGame(result, reason) {
    S.over = true; S.thinking = false; render();
    let title, emoji, good = true;
    if (result === 'draw') { title = 'Draw'; emoji = '🤝'; stats.draws++; }
    else if (S.mode === 'bot') {
      good = result === S.human;
      title = good ? 'You win!' : 'Computer wins';
      emoji = good ? '🏆' : '🤖';
      if (good) stats.wins[S.lvl] = (stats.wins[S.lvl] || 0) + 1;
    } else { title = (result === 'w' ? 'White' : 'Black') + ' wins!'; emoji = '🏆'; }
    stats.games++; store.set('stats', stats); renderStats();
    status(`${title} · ${reason}`, !good);
    setTimeout(() => {
      sound.play(good ? (result === 'draw' ? 'good' : 'win') : 'lose');
      if (good && result !== 'draw') confetti();
      const m = modal(`<div class="big-emoji">${emoji}</div><h2>${title}</h2><p>${reason} after ${Math.ceil(S.sans.length / 2)} moves.</p><div class="actions"><button class="btn" id="ag">New game</button><button class="btn secondary" data-close>Review board</button><button class="btn secondary" id="mn">Menu</button></div>`);
      m.querySelector('#ag').onclick = () => { closeModal(m); newGame(S.mode); };
      m.querySelector('#mn').onclick = () => { closeModal(m); show('menu'); };
    }, 700);
  }

  /* ---------- Controls ---------- */
  $('#btnUndo').onclick = () => {
    if (!S || !S.history.length) { toast('Nothing to undo'); return; }
    S.token++; S.thinking = false;
    let n = 1;
    if (S.mode === 'bot') { n = S.pos.turn === S.human ? 2 : 1; if (S.history.length < n) n = S.history.length; }
    for (let i = 0; i < n; i++) {
      const h = S.history.pop();
      S.pos = h.pos; S.last = h.last; S.keys = h.key; S.sans.pop();
    }
    S.over = false; S.sel = -1; S.targets = []; S.hint = null;
    if (S.mode === 'pvp' && $('#autoFlip').checked) S.flipped = S.pos.turn === 'b';
    sound.play('whoosh'); render();
    if (S.mode === 'bot' && S.pos.turn !== S.human) botMove();
  };
  $('#btnFlip').onclick = () => { if (!S) return; S.flipped = !S.flipped; sound.play('whoosh'); render(); };
  $('#btnHint').onclick = async () => {
    if (!S || S.over || S.thinking) return;
    if (S.mode === 'bot' && S.pos.turn !== S.human) return;
    $('#status').textContent = '💡 Finding a good move'; $('#status').classList.add('thinking');
    const r = await think(E.clonePos(S.pos), { depth: 4, time: 900 });
    if (!r) return;
    S.hint = r; sound.play('coin');
    S.sel = r.from; S.targets = E.legal(S.pos).filter(m => m.from === r.from);
    render();
    status('💡 Try ' + E.sqName(r.from) + ' → ' + E.sqName(r.to));
  };
  $('#btnResign').onclick = () => {
    if (!S || S.over) return;
    const loser = S.mode === 'bot' ? S.human : S.pos.turn;
    const m = modal(`<h2>Resign?</h2><p>${S.mode === 'bot' ? 'The computer will win this game.' : (loser === 'w' ? 'White' : 'Black') + ' resigns.'}</p><div class="actions"><button class="btn" id="rs">Resign</button><button class="btn secondary" data-close>Keep playing</button></div>`);
    m.querySelector('#rs').onclick = () => { closeModal(m); S.token++; endGame(loser === 'w' ? 'b' : 'w', (loser === 'w' ? 'White' : 'Black') + ' resigned'); };
  };

  $('#btnBot').onclick = () => { sound.play('pop'); newGame('bot'); };
  $('#btnPvp').onclick = () => { sound.play('pop'); newGame('pvp'); };
  $('#btnHome').onclick = () => {
    sound.play('tap');
    if (S && !S.over && S.sans.length && $('#game').classList.contains('active')) {
      const m = modal('<h2>Leave game?</h2><p>This game will be lost.</p><div class="actions"><button class="btn" id="lv">Leave</button><button class="btn secondary" data-close>Keep playing</button></div>');
      m.querySelector('#lv').onclick = () => { closeModal(m); S.token++; S.over = true; show('menu'); };
    } else { if (S) S.token++; show('menu'); }
  };
})();
