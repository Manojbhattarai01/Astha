/* Word Guess */
(function () {
  'use strict';
  const { $, store, sound, show, modal, closeModal, toast, passScreen, confetti, sleep, vibrate, seg, setSeg, rng, shuffle, todayKey } = G;

  /* ---------- Helpers ---------- */
  function score(guess, ans) {
    const res = Array(5).fill('b'), left = {};
    for (let i = 0; i < 5; i++) { if (guess[i] === ans[i]) res[i] = 'g'; else left[ans[i]] = (left[ans[i]] || 0) + 1; }
    for (let i = 0; i < 5; i++) if (res[i] !== 'g' && left[guess[i]]) { res[i] = 'y'; left[guess[i]]--; }
    return res;
  }
  const EPOCH = Date.UTC(2025, 0, 1);
  const dayNum = () => { const d = new Date(); return Math.floor((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) - EPOCH) / 864e5); };
  const DAILY_ORDER = shuffle(ANSWERS.slice(), rng(20250101));
  const dailyWord = () => DAILY_ORDER[dayNum() % DAILY_ORDER.length];

  /* ---------- Stats ---------- */
  const stats = store.get('stats', { played: 0, wins: 0, streak: 0, max: 0, dist: [0, 0, 0, 0, 0, 0], lastDaily: -1, botWins: 0 });
  const getBot = seg($('#botSeg'), v => store.set('bot', v)); setSeg($('#botSeg'), store.get('bot', 'normal'));
  $('#hardMode').checked = store.get('hard', false);
  $('#hardMode').onchange = () => { store.set('hard', $('#hardMode').checked); sound.play('tap'); };
  function renderMenu() {
    const pct = stats.played ? Math.round(100 * stats.wins / stats.played) : 0;
    $('#stats').innerHTML = `<div class="stat"><b>${stats.played}</b><span>Played</span></div><div class="stat"><b>${pct}%</b><span>Win rate</span></div><div class="stat"><b>🔥 ${stats.streak}</b><span>Streak</span></div><div class="stat"><b>${stats.max}</b><span>Best</span></div>`;
    const dl = store.get('daily', null);
    $('#dailyMark').textContent = dl && dl.day === dayNum() && dl.done ? '✅' : '';
  }
  renderMenu();

  /* ---------- Board / keyboard ---------- */
  const KEYS = ['qwertyuiop', 'asdfghjkl', '⏎zxcvbnm⌫'];
  $('#kb').innerHTML = KEYS.map(r => `<div class="kr">${[...r].map(k => `<button class="key ${k === '⏎' || k === '⌫' ? 'wide' : ''}" data-k="${k}" aria-label="${k === '⏎' ? 'Enter' : k === '⌫' ? 'Delete' : k}">${k === '⏎' ? 'ENTER' : k}</button>`).join('')}</div>`).join('');
  $('#wboard').innerHTML = Array.from({ length: 6 }, () => `<div class="wrow">${'<div class="tile"></div>'.repeat(5)}</div>`).join('');
  const rowEl = r => $('#wboard').children[r];

  let S = null;
  function newGame(opts) {
    S = Object.assign({ answer: '', guesses: [], results: [], cur: '', over: false, busy: false, hard: $('#hardMode').checked, keys: {} }, opts);
    for (let r = 0; r < 6; r++) [...rowEl(r).children].forEach(t => { t.className = 'tile'; t.textContent = ''; });
    document.querySelectorAll('.key').forEach(k => k.classList.remove('g', 'y', 'b'));
    $('#vsRow').classList.toggle('hidden', S.mode !== 'bot');
    $('#modeLabel').textContent = { daily: '📅 Daily #' + (dayNum() + 1), endless: '♾️ Unlimited', bot: '🤖 Race the Bot', pvp: `👤 Player ${(S.guesser || 0) + 1} guessing` }[S.mode];
    $('#streakPill').textContent = S.mode === 'pvp' ? `Round ${S.round}/2` : '🔥 ' + stats.streak;
    if (S.mode === 'bot') { S.bot = botSolve(S.answer, getBot()); renderBot(); }
    // restore
    (opts.restore || []).forEach(g => { S.cur = g; commit(true); });
    show('game');
  }

  function renderRow(r) {
    const word = r === S.guesses.length ? S.cur : (S.guesses[r] || '');
    [...rowEl(r).children].forEach((t, i) => {
      t.textContent = word[i] || '';
      if (r === S.guesses.length) t.className = 'tile' + (word[i] ? ' filled' : '');
    });
  }

  function onKey(k) {
    if (!S || S.over || S.busy || !$('#game').classList.contains('active') || document.querySelector('.modal-back')) return;
    if (k === '⏎' || k === 'enter') return commit(false);
    if (k === '⌫' || k === 'backspace') { if (S.cur.length) { S.cur = S.cur.slice(0, -1); sound.play('tap'); renderRow(S.guesses.length); } return; }
    if (/^[a-z]$/.test(k) && S.cur.length < 5) { S.cur += k; sound.play('key'); renderRow(S.guesses.length); }
  }
  $('#kb').addEventListener('click', e => { const b = e.target.closest('.key'); if (b) onKey(b.dataset.k); });
  document.addEventListener('keydown', e => { if (e.ctrlKey || e.metaKey || e.altKey) return; const k = e.key.toLowerCase(); if (k === 'enter' || k === 'backspace' || /^[a-z]$/.test(k)) { onKey(k); if (k !== 'enter' || $('#game').classList.contains('active')) e.preventDefault(); } });

  function reject(msg) {
    const row = rowEl(S.guesses.length);
    row.classList.remove('shake'); void row.offsetWidth; row.classList.add('shake');
    sound.play('error'); toast(msg); vibrate(80);
  }
  function hardModeError(g) {
    for (let r = 0; r < S.guesses.length; r++) {
      const prev = S.guesses[r], res = S.results[r];
      for (let i = 0; i < 5; i++) if (res[i] === 'g' && g[i] !== prev[i]) return `Letter ${i + 1} must be ${prev[i].toUpperCase()}`;
      const need = {}; for (let i = 0; i < 5; i++) if (res[i] !== 'b') need[prev[i]] = (need[prev[i]] || 0) + 1;
      for (const ch in need) if ([...g].filter(x => x === ch).length < need[ch]) return `Guess must contain ${ch.toUpperCase()}`;
    }
    return null;
  }

  async function commit(silent) {
    const g = S.cur;
    if (g.length < 5) return reject('Not enough letters');
    if (!VALID.has(g)) return reject('Not in word list');
    if (S.hard && !silent) { const err = hardModeError(g); if (err) return reject(err); }
    S.busy = true;
    const res = score(g, S.answer), r = S.guesses.length;
    S.guesses.push(g); S.results.push(res); S.cur = '';
    const tiles = [...rowEl(r).children];
    for (let i = 0; i < 5; i++) {
      const t = tiles[i];
      t.textContent = g[i];
      if (silent) { t.className = 'tile ' + res[i]; continue; }
      t.className = 'tile filled flip';
      sound.play('reveal', i);
      await sleep(160);
      setTimeout(() => { t.classList.add(res[i]); }, 90);
      await sleep(110);
    }
    // keyboard colors
    const rank = { g: 3, y: 2, b: 1 };
    for (let i = 0; i < 5; i++) if ((rank[res[i]] || 0) > (rank[S.keys[g[i]]] || 0)) S.keys[g[i]] = res[i];
    document.querySelectorAll('.key').forEach(k => { const v = S.keys[k.dataset.k]; k.classList.remove('g', 'y', 'b'); if (v) k.classList.add(v); });
    if (S.mode === 'daily' && !silent) store.set('daily', { day: dayNum(), guesses: S.guesses, done: false });
    if (S.mode === 'bot') renderBot();
    S.busy = false;
    const won = g === S.answer;
    if (won) {
      if (!silent) { await sleep(200); tiles.forEach((t, i) => setTimeout(() => t.classList.add('win'), i * 90)); sound.play('win'); vibrate([30, 30, 60]); }
      return finish(true, silent);
    }
    if (S.guesses.length === 6) return finish(false, silent);
    if (!silent) { const greens = res.filter(x => x === 'g').length; if (greens >= 3) sound.play('good'); }
  }

  /* ---------- Bot ---------- */
  function botSolve(answer, level) {
    let cands = ANSWERS.slice();
    const rows = [];
    let guess = level === 'easy' ? ANSWERS[(Math.random() * ANSWERS.length) | 0] : (level === 'hard' ? 'slate' : ['crane', 'stare', 'tread', 'pound', 'lucky'][(Math.random() * 5) | 0]);
    for (let t = 0; t < 6; t++) {
      if (!VALID.has(guess)) guess = cands[0];
      const res = score(guess, answer);
      rows.push(res);
      if (guess === answer) break;
      const key = res.join('');
      cands = cands.filter(w => score(guess, w).join('') === key && w !== guess);
      if (!cands.length) break;
      if (level === 'hard' && cands.length > 2) {
        // choose candidate that splits remaining candidates into the most groups
        let best = cands[0], bestN = 0;
        const pool = cands.length > 120 ? shuffle(cands.slice()).slice(0, 120) : cands;
        for (const w of pool) {
          const parts = new Set(cands.map(a => score(w, a).join(''))).size;
          if (parts > bestN) { bestN = parts; best = w; }
        }
        guess = best;
      } else if (level === 'easy' && Math.random() < .35 && t < 3) {
        // easy bot sometimes wastes a guess on a random word
        guess = ANSWERS[(Math.random() * ANSWERS.length) | 0];
      } else guess = cands[(Math.random() * cands.length) | 0];
    }
    return rows;
  }
  function renderBot() {
    const shown = S.over ? S.bot.length : Math.min(S.guesses.length, S.bot.length);
    $('#botBoard').innerHTML = Array.from({ length: 6 }, (_, r) => `<div class="br">${Array.from({ length: 5 }, (_, i) => `<i class="${r < shown ? S.bot[r][i] : ''}"></i>`).join('')}</div>`).join('');
    const botDone = S.bot.length && S.bot[S.bot.length - 1].every(x => x === 'g');
    $('#vsMeName').textContent = (botDone && shown >= S.bot.length) ? `🤖 Bot solved it in ${S.bot.length}!` : '🤖 Bot';
  }

  /* ---------- End ---------- */
  function distHTML(cur) {
    const mx = Math.max(1, ...stats.dist);
    return '<div class="dist">' + stats.dist.map((n, i) => `<div class="dr">${i + 1}<span class="bar ${cur === i ? 'cur' : ''}" style="width:${Math.max(7, 100 * n / mx)}%">${n}</span></div>`).join('') + '</div>';
  }
  function shareText() {
    const head = S.mode === 'daily' ? `Word Guess #${dayNum() + 1}` : 'Word Guess';
    return `${head} ${S.guesses[S.guesses.length - 1] === S.answer ? S.guesses.length : 'X'}/6${S.hard ? '*' : ''}\n` + S.results.map(r => r.map(x => ({ g: '🟩', y: '🟨', b: '⬜' })[x]).join('')).join('\n');
  }
  async function finish(won, silent) {
    S.over = true;
    if (S.mode === 'daily') store.set('daily', { day: dayNum(), guesses: S.guesses, done: true });
    const counts = S.mode !== 'pvp' && !(S.mode === 'daily' && silent);
    if (counts) {
      stats.played++;
      if (won) { stats.wins++; stats.streak++; stats.max = Math.max(stats.max, stats.streak); stats.dist[S.guesses.length - 1]++; }
      else stats.streak = 0;
    }
    if (S.mode === 'pvp') return pvpRoundEnd(won);
    let extra = '';
    if (S.mode === 'bot') {
      renderBot();
      const bn = S.bot[S.bot.length - 1].every(x => x === 'g') ? S.bot.length : 7;
      const yn = won ? S.guesses.length : 7;
      const res = yn < bn ? 'win' : yn > bn ? 'lose' : 'tie';
      if (res === 'win') stats.botWins++;
      extra = `<p style="font-size:1.15rem"><b>${res === 'win' ? '🏆 You beat the bot!' : res === 'lose' ? '🤖 The bot wins this race.' : '🤝 Tie!'}</b><br>You: ${won ? yn : '✖'} · Bot: ${bn < 7 ? bn : '✖'}</p>`;
      if (res !== 'win') { setTimeout(() => sound.play(res === 'lose' ? 'lose' : 'good'), 300); }
    }
    store.set('stats', stats); renderMenu();
    if (!won && !silent) { sound.play('lose'); vibrate(200); }
    if (won && !silent) confetti();
    await sleep(silent ? 100 : 1300);
    const praise = ['Genius!', 'Magnificent!', 'Impressive!', 'Splendid!', 'Great!', 'Phew!'][S.guesses.length - 1];
    const m = modal(`<div class="big-emoji">${won ? '🎉' : '🙈'}</div><h2>${won ? praise : 'So close!'}</h2><p>The word was</p><div class="answer">${S.answer}</div>${extra}<p>🔥 Streak: <b>${stats.streak}</b> · Best: <b>${stats.max}</b></p>${distHTML(won ? S.guesses.length - 1 : -1)}<div class="actions">${S.mode === 'daily' ? '' : `<button class="btn" id="nx">Next word ▶</button>`}<button class="btn secondary" id="sh">📋 Share result</button><button class="btn secondary" id="mn">Menu</button></div>${S.mode === 'daily' ? '<p>A new daily word arrives at midnight. Try Unlimited mode meanwhile!</p>' : ''}`, { dismissable: false });
    const nx = m.querySelector('#nx'); if (nx) nx.onclick = () => { closeModal(m); S.mode === 'bot' ? startBot() : startEndless(); };
    m.querySelector('#sh').onclick = async () => { try { await navigator.clipboard.writeText(shareText()); toast('Copied to clipboard!'); } catch (e) { toast('Copy failed'); } };
    m.querySelector('#mn').onclick = () => { closeModal(m); show('menu'); };
  }

  /* ---------- Modes ---------- */
  function startDaily() {
    const sv = store.get('daily', null);
    newGame({ mode: 'daily', answer: dailyWord(), restore: sv && sv.day === dayNum() ? sv.guesses : [] });
  }
  function startEndless() { newGame({ mode: 'endless', answer: ANSWERS[(Math.random() * ANSWERS.length) | 0] }); }
  function startBot() { newGame({ mode: 'bot', answer: ANSWERS[(Math.random() * ANSWERS.length) | 0] }); }

  let PV = null;
  function askSecret(setter) {
    return new Promise(res => {
      const m = modal(`<h2>Player ${setter + 1}</h2><p>Type a secret 5-letter word for Player ${2 - setter} to guess.</p><input class="secret-input" id="sw" maxlength="5" autocomplete="off" autocapitalize="off" spellcheck="false" inputmode="text" type="password"><div class="actions"><button class="btn" id="ok">Lock it in 🔒</button><button class="btn secondary" id="rnd">🎲 Pick a random word</button></div>`, { dismissable: false });
      const inp = m.querySelector('#sw');
      setTimeout(() => inp.focus(), 100);
      const go = w => { closeModal(m); sound.play('success'); res(w); };
      m.querySelector('#ok').onclick = () => {
        const w = inp.value.trim().toLowerCase();
        if (!/^[a-z]{5}$/.test(w) || !VALID.has(w)) { toast('Please enter a real 5-letter word'); sound.play('error'); return; }
        go(w);
      };
      inp.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter') m.querySelector('#ok').click(); });
      m.querySelector('#rnd').onclick = () => go(ANSWERS[(Math.random() * ANSWERS.length) | 0]);
    });
  }
  async function startPvp() {
    PV = { results: [] };
    await pvpRound(1);
  }
  async function pvpRound(round) {
    const setter = round === 1 ? 0 : 1, guesser = 1 - setter;
    await passScreen(`Player ${setter + 1}`, `Choose a secret word. Player ${guesser + 1}, look away!`, `I'm Player ${setter + 1}`);
    const w = await askSecret(setter);
    await passScreen(`Player ${guesser + 1}`, `Your turn to guess Player ${setter + 1}'s word!`, `I'm Player ${guesser + 1}`);
    newGame({ mode: 'pvp', answer: w, guesser, round });
  }
  async function pvpRoundEnd(won) {
    PV.results[S.guesser] = won ? S.guesses.length : 7;
    sound.play(won ? 'win' : 'lose'); if (won) confetti();
    await sleep(1300);
    if (S.round === 1) {
      const m = modal(`<div class="big-emoji">${won ? '🎉' : '🙈'}</div><h2>${won ? `Solved in ${S.guesses.length}!` : 'Not solved'}</h2><p>The word was</p><div class="answer">${S.answer}</div><p>Now Player 2 sets a word for Player 1.</p><div class="actions"><button class="btn" id="nx">Round 2 ▶</button></div>`, { dismissable: false });
      m.querySelector('#nx').onclick = () => { closeModal(m); pvpRound(2); };
    } else {
      const [a, b] = [PV.results[0], PV.results[1]];
      const title = a === b ? "It's a tie!" : `Player ${a < b ? 1 : 2} wins!`;
      const m = modal(`<div class="big-emoji">🏆</div><h2>${title}</h2><p>The word was <b>${S.answer.toUpperCase()}</b></p><p>Player 1: <b>${a < 7 ? a + ' guesses' : '✖'}</b><br>Player 2: <b>${b < 7 ? b + ' guesses' : '✖'}</b></p><div class="actions"><button class="btn" id="ag">Play again</button><button class="btn secondary" id="mn">Menu</button></div>`, { dismissable: false });
      m.querySelector('#ag').onclick = () => { closeModal(m); startPvp(); };
      m.querySelector('#mn').onclick = () => { closeModal(m); show('menu'); };
    }
  }

  $('#btnDaily').onclick = () => {
    sound.play('pop');
    const sv = store.get('daily', null);
    startDaily();
    if (sv && sv.day === dayNum() && sv.done) setTimeout(() => toast("You've finished today's word!"), 300);
  };
  $('#btnEndless').onclick = () => { sound.play('pop'); startEndless(); };
  $('#btnBot').onclick = () => { sound.play('pop'); startBot(); };
  $('#btnPvp').onclick = () => { sound.play('pop'); startPvp(); };
  $('#btnHome').onclick = () => { sound.play('tap'); renderMenu(); show('menu'); };
})();
