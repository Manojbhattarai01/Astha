/* Hangman */
(function () {
  'use strict';
  const { $, store, sound, show, modal, closeModal, toast, confetti, sleep, vibrate, seg, setSeg, passScreen, shuffle } = G;
  const W = window.HM_WORDS, CATS = Object.keys(W);
  const MAX = 6;
  const st = store.get('stats', { wins: 0, losses: 0, streak: 0, best: 0, coins: 6, recent: [] });
  const save = () => store.set('stats', st);
  const getLen = seg($('#diffSeg'), v => store.set('len', v)); setSeg($('#diffSeg'), store.get('len', '2'));
  const catSel = $('#catSel');
  catSel.innerHTML = '<option value="*">🎲 Mixed – all categories</option>' + CATS.map(c => `<option>${c}</option>`).join('');
  catSel.value = store.get('cat', '*'); catSel.onchange = () => { store.set('cat', catSel.value); sound.play('tap'); };
  function renderStats() {
    $('#stats').innerHTML = `<div class="stat"><b>${st.wins}</b><span>Words solved</span></div><div class="stat"><b>${st.streak}</b><span>Streak 🔥</span></div><div class="stat"><b>${st.best}</b><span>Best streak</span></div><div class="stat"><b>${st.coins}</b><span>Coins 🪙</span></div>`;
  }
  renderStats();

  /* ---------- drawing ---------- */
  const svg = $('#drawing');
  const PARTS = [
    '<circle class="part figure" cx="140" cy="62" r="17" fill="#ffe1bd"/>',
    '<path class="part figure" d="M140 79v46"/>',
    '<path class="part figure" d="M140 92l-22 18"/>',
    '<path class="part figure" d="M140 92l22 18"/>',
    '<path class="part figure" d="M140 125l-18 30"/>',
    '<path class="part figure" d="M140 125l18 30"/>'
  ];
  function face(mood) {
    if (mood === 'dead') return '<g class="figure" stroke="#333" stroke-width="2.6" stroke-linecap="round"><path d="M131 55l7 7M138 55l-7 7M142 55l7 7M149 55l-7 7"/><path d="M133 72q7-5 14 0" fill="none"/></g>';
    const mouth = mood === 'happy' ? '<path d="M132 67q8 8 16 0" fill="none"/>' : mood === 'worried' ? '<path d="M133 71q7-5 14 0" fill="none"/>' : '<path d="M134 68q6 4 12 0" fill="none"/>';
    return `<g class="figure" stroke="#333" stroke-width="2.6" stroke-linecap="round"><circle cx="134" cy="58" r="2.2" fill="#333" stroke="none"/><circle cx="146" cy="58" r="2.2" fill="#333" stroke="none"/>${mouth}${mood === 'worried' ? '<path d="M129 51l6-2M151 51l-6-2"/>' : ''}</g>`;
  }
  function draw(newPart, mood) {
    const n = S.miss.length;
    let h = '<path class="gal" d="M20 178h96M48 178V14h92v22"/><path class="gal" d="M48 44l28-30" style="stroke-width:5"/><path d="M140 30v16" stroke="#c9a46b" stroke-width="4"/>';
    if (mood === 'happy') h = '<path class="gal" d="M20 178h96M48 178V14h92v14"/><path class="gal" d="M48 44l28-30" style="stroke-width:5"/>';
    const g = [];
    for (let i = 0; i < n; i++) g.push(PARTS[i].replace('class="part', `class="part${newPart && i === n - 1 ? (i === 0 ? ' pop' : ' new') : ''}`));
    if (mood === 'happy') {
      g.length = 0;
      g.push('<circle class="part" cx="140" cy="72" r="17" fill="#ffe1bd"/>', '<path class="part" d="M140 89v42M140 100l-22-16M140 100l22-16M140 131l-16 34M140 131l16 34"/>');
      h += `<g class="figure">${g.join('')}${face('happy').replace(/cy="58"/g, 'cy="68"').replace('M132 67q8 8 16 0', 'M132 77q8 8 16 0')}</g>`;
    } else {
      h += g.join('');
      if (n) h += face(mood || (n >= 4 ? 'worried' : 'calm'));
    }
    svg.innerHTML = h; svg.classList.toggle('saved', mood === 'happy');
  }

  /* ---------- game ---------- */
  let S = null;
  const P2 = { on: false, score: [0, 0], round: 1, setter: 0 };
  const letters = w => [...new Set(w.replace(/[^A-Z]/g, ''))];
  function pickWord() {
    const cat = catSel.value === '*' ? CATS[(Math.random() * CATS.length) | 0] : catSel.value;
    const len = getLen();
    let list = W[cat].split(' ');
    const f = list.filter(w => len === '1' ? w.length <= 5 : len === '3' ? w.length >= 8 : true);
    if (f.length >= 4) list = f;
    const fresh = list.filter(w => !st.recent.includes(w));
    const word = shuffle((fresh.length ? fresh : list).slice())[0];
    st.recent.push(word); if (st.recent.length > 60) st.recent.shift(); save();
    return { word, cat };
  }
  function start(word, cat, mode) {
    S = { word, cat, mode, hit: new Set(), miss: [], over: false, used: 0 };
    $('#catPill').textContent = cat;
    $('#coinPill').style.display = mode === 'solo' ? '' : 'none';
    $('#btnHint').style.display = mode === 'solo' ? '' : 'none';
    $('#btnSkip').textContent = mode === 'solo' ? '⏭ New word' : '🏳 Give up';
    show('game'); buildKb(); draw(); render();
    say(mode === 'solo' ? 'Pick a letter' : `Player ${2 - P2.setter}, guess the word!`);
  }
  const say = t => { $('#banner').textContent = t; };
  function buildKb() {
    $('#kb').innerHTML = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('').map(c => `<button data-c="${c}">${c}</button>`).join('');
  }
  function render(revealAll) {
    $('#word').innerHTML = S.word.split(' ').map(w => `<div class="w">${w.split('').map(c => {
      if (!/[A-Z]/.test(c)) return `<div class="l sym">${c}</div>`;
      const shown = S.hit.has(c);
      return `<div class="l${shown ? ' shown' : ''}${!shown && revealAll ? ' miss' : ''}" data-c="${c}">${shown || revealAll ? c : ''}</div>`;
    }).join('')}</div>`).join('');
    $('#leftPill').textContent = '❤️ ' + (MAX - S.miss.length);
    $('#coinPill').textContent = '🪙 ' + st.coins;
    $('#wrong').innerHTML = S.miss.map(c => `<span>${c}</span>`).join('');
    $('#btnHint').disabled = st.coins < 3 || S.over;
    $('#scoreBox').innerHTML = P2.on ? `Round ${P2.round}<br><b style="color:var(--p1)">P1 ${P2.score[0]}</b> · <b style="color:var(--p2)">P2 ${P2.score[1]}</b>` : (st.streak ? `🔥 Streak <b>${st.streak}</b>` : '');
  }
  function guess(c) {
    if (!S || S.over || S.hit.has(c) || S.miss.includes(c)) return;
    const btn = $('#kb').querySelector(`[data-c="${c}"]`);
    if (S.word.includes(c)) {
      S.hit.add(c); if (btn) { btn.classList.add('ok'); btn.disabled = true; }
      const n = S.word.split('').filter(x => x === c).length;
      sound.play(n > 1 ? 'success' : 'good'); render();
      if (letters(S.word).every(x => S.hit.has(x))) return finish(true);
      say(n > 1 ? `Nice – ${n} ${c}'s!` : 'Yes!');
    } else {
      S.miss.push(c); if (btn) { btn.classList.add('bad'); btn.disabled = true; }
      sound.play('error'); vibrate(40);
      const app = document.querySelector('.app'); app.classList.remove('shake'); void app.offsetWidth; app.classList.add('shake');
      draw(true); render();
      if (S.miss.length >= MAX) return finish(false);
      say(MAX - S.miss.length === 1 ? '⚠️ Last chance!' : `No ${c}. ${MAX - S.miss.length} tries left`);
    }
  }
  $('#kb').addEventListener('click', e => { const b = e.target.closest('button'); if (b && !b.disabled) guess(b.dataset.c); });
  document.addEventListener('keydown', e => {
    if (!document.getElementById('game').classList.contains('active') || e.ctrlKey || e.metaKey || e.altKey || document.querySelector('.modal-back')) return;
    const k = e.key.toUpperCase(); if (/^[A-Z]$/.test(k)) guess(k);
  });

  function finish(won) {
    S.over = true;
    if (won) draw(false, 'happy'); else { draw(false, 'dead'); render(true); }
    $('#kb').querySelectorAll('button').forEach(b => b.disabled = true);
    if (S.mode === 'solo') {
      let gain = 0;
      if (won) { st.wins++; st.streak++; st.best = Math.max(st.best, st.streak); gain = 2 + (S.miss.length === 0 ? 1 : 0) + (st.streak % 5 === 0 ? 3 : 0); st.coins += gain; }
      else { st.losses++; st.streak = 0; }
      save(); renderStats(); render(!won);
      say(won ? '🎉 Solved!' : 'The word was ' + S.word);
      setTimeout(() => {
        sound.play(won ? 'win' : 'lose'); if (won) confetti(60);
        const m = modal(`<div class="big-emoji">${won ? (S.miss.length ? '🎉' : '🌟') : '😵'}</div><h2>${won ? (S.miss.length ? 'You got it!' : 'Perfect – no mistakes!') : 'Out of tries'}</h2><p>The word was <b>${S.word}</b>${won ? `<br>+${gain} 🪙 · streak ${st.streak} 🔥` : ''}</p><div class="actions"><button class="btn" id="nx">Next word ▶</button><button class="btn secondary" id="mn">Menu</button></div>`, { dismissable: false });
        m.querySelector('#nx').onclick = () => { closeModal(m); soloNext(); };
        m.querySelector('#mn').onclick = () => { closeModal(m); show('menu'); };
      }, 650);
    } else {
      const guesser = 1 - P2.setter;
      const pts = won ? MAX - S.miss.length : 0;
      P2.score[guesser] += pts; render(!won);
      say(won ? `Player ${guesser + 1} solved it!` : `Player ${P2.setter + 1}'s word survived!`);
      setTimeout(() => {
        sound.play(won ? 'win' : 'lose'); if (won) confetti(40);
        const lastRound = P2.setter === 1;
        const m = modal(`<div class="big-emoji">${won ? '🎉' : '🛡️'}</div><h2>${won ? `Player ${guesser + 1} +${pts}` : 'Not guessed!'}</h2><p>The word was <b>${S.word}</b><br><b style="color:var(--p1)">P1 ${P2.score[0]}</b> · <b style="color:var(--p2)">P2 ${P2.score[1]}</b></p><div class="actions"><button class="btn" id="nx">${lastRound ? 'Next round ▶' : 'Swap roles ▶'}</button><button class="btn secondary" id="mn">Finish</button></div>`, { dismissable: false });
        m.querySelector('#nx').onclick = () => { closeModal(m); if (lastRound) P2.round++; P2.setter = 1 - P2.setter; setup(); };
        m.querySelector('#mn').onclick = () => { closeModal(m); finalScore(); };
      }, 650);
    }
  }
  function finalScore() {
    const [a, b] = P2.score;
    const t = a === b ? "It's a tie!" : `Player ${a > b ? 1 : 2} wins!`;
    sound.play('win'); if (a !== b) confetti();
    const m = modal(`<div class="big-emoji">${a === b ? '🤝' : '🏆'}</div><h2>${t}</h2><p><b style="color:var(--p1)">P1 ${a}</b> · <b style="color:var(--p2)">P2 ${b}</b></p><div class="actions"><button class="btn" id="ag">New match</button><button class="btn secondary" id="mn">Menu</button></div>`, { dismissable: false });
    m.querySelector('#ag').onclick = () => { closeModal(m); startPvp(); };
    m.querySelector('#mn').onclick = () => { closeModal(m); P2.on = false; show('menu'); };
  }
  function soloNext() { P2.on = false; const { word, cat } = pickWord(); start(word, cat, 'solo'); }

  /* ---------- 2 players ---------- */
  function startPvp() { P2.on = true; P2.score = [0, 0]; P2.round = 1; P2.setter = 0; setup(); }
  function setup() {
    $('#setupTitle').textContent = `Player ${P2.setter + 1}, type a secret word`;
    $('#secretIn').value = ''; $('#clueIn').value = ''; $('#showSecret').checked = false; $('#secretIn').type = 'password';
    show('setup'); setTimeout(() => $('#secretIn').focus(), 100);
  }
  $('#showSecret').onchange = e => { $('#secretIn').type = e.target.checked ? 'text' : 'password'; };
  $('#secretIn').addEventListener('input', e => { const v = e.target.value.toUpperCase().replace(/[^A-Z \-]/g, '').replace(/\s+/g, ' '); if (v !== e.target.value) e.target.value = v; });
  $('#secretIn').addEventListener('keydown', e => { if (e.key === 'Enter') $('#btnSetGo').click(); });
  $('#btnSetGo').onclick = async () => {
    const w = $('#secretIn').value.trim().toUpperCase();
    if (letters(w).length < 2 || w.replace(/[^A-Z]/g, '').length < 3) { sound.play('error'); toast('Use at least 3 letters'); return; }
    const clue = $('#clueIn').value.trim() || 'Secret word';
    $('#secretIn').value = '';
    await passScreen(`Pass to Player ${2 - P2.setter}`, 'Player ' + (P2.setter + 1) + ' has chosen a word. No peeking!', 'Start guessing');
    start(w, clue.slice(0, 40), 'pvp');
  };

  $('#btnHint').onclick = () => {
    if (!S || S.over || S.mode !== 'solo' || st.coins < 3) return;
    const left = letters(S.word).filter(c => !S.hit.has(c));
    if (left.length <= 1) { toast('Only one letter left – you can do it!'); return; }
    st.coins -= 3; save(); renderStats(); sound.play('coin');
    guess(left[(Math.random() * left.length) | 0]);
  };
  $('#btnSkip').onclick = () => {
    if (!S || S.over) return;
    if (S.mode === 'solo') { if (S.hit.size || S.miss.length) { st.streak = 0; save(); renderStats(); } sound.play('whoosh'); soloNext(); }
    else { S.miss.length = MAX - 1; S.miss.push('–'); draw(true); finish(false); }
  };
  $('#btnSolo').onclick = () => { sound.play('pop'); soloNext(); };
  $('#btnPvp').onclick = () => { sound.play('pop'); startPvp(); };
  $('#btnHome').onclick = () => { sound.play('tap'); if (S) S.over = true; renderStats(); show('menu'); };
})();
