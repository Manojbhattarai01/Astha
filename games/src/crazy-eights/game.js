/* Crazy Eights */
(function () {
  'use strict';
  const { $, store, sound, show, modal, closeModal, toast, confetti, sleep, vibrate, seg, setSeg, shuffle, passScreen } = G;
  const SUITS = ['♠', '♥', '♦', '♣'], SN = ['Spades', 'Hearts', 'Diamonds', 'Clubs'], RANKS = ['', 'A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
  const isRed = s => s === 1 || s === 2;
  const pts = c => c.r === 8 ? 50 : c.r >= 11 ? 10 : c.r;
  const stats = store.get('stats', { wins: {}, games: 0 });
  const LV = { 1: 'Easy', 2: 'Normal', 3: 'Hard' };
  const getNum = seg($('#numSeg'), v => store.set('num', v)); setSeg($('#numSeg'), store.get('num', '2'));
  const getRule = seg($('#ruleSeg'), v => store.set('rule', v)); setSeg($('#ruleSeg'), store.get('rule', 'classic'));
  const getLen = seg($('#lenSeg'), v => store.set('len', v)); setSeg($('#lenSeg'), store.get('len', '1'));
  const getDiff = seg($('#diffSeg'), v => store.set('diff', v)); setSeg($('#diffSeg'), store.get('diff', '2'));
  function renderStats() { $('#stats').innerHTML = [1, 2, 3].map(l => `<div class="stat"><b>${stats.wins[l] || 0}</b><span>${LV[l]} wins</span></div>`).join('') + `<div class="stat"><b>${stats.games}</b><span>Rounds played</span></div>`; }
  renderStats();
  const BOTS = [['🦊', 'Foxy'], ['🐼', 'Panda'], ['🦉', 'Owl']];

  let S = null;
  function newMatch(mode) {
    const n = +getNum();
    const players = [];
    for (let i = 0; i < n; i++) players.push(mode === 'bot' ? (i === 0 ? { name: 'You', emoji: '😀', bot: false } : { name: BOTS[i - 1][1], emoji: BOTS[i - 1][0], bot: true }) : { name: 'Player ' + (i + 1), emoji: ['😀', '😎', '🤠', '🥳'][i], bot: false });
    players.forEach(p => p.score = 0);
    S = { mode, players, lvl: +getDiff(), action: getRule() === 'action', target: +getLen(), round: 0, dealer: -1 };
    newRound();
  }
  function newRound() {
    S.round++; S.dealer = (S.dealer + 1) % S.players.length;
    const deck = []; for (let s = 0; s < 4; s++) for (let r = 1; r <= 13; r++) deck.push({ s, r, id: s * 13 + r });
    shuffle(deck);
    const k = S.players.length === 2 ? 7 : 5;
    S.players.forEach(p => { p.hand = deck.splice(0, k); p.voids = new Set(); });
    let i = deck.findIndex(c => c.r !== 8); const first = deck.splice(i, 1)[0];
    Object.assign(S, { draw: deck, disc: [first], suit: first.s, dir: 1, turn: (S.dealer + 1) % S.players.length, over: false, busy: false, hasDrawn: false, passes: 0, viewer: S.mode === 'bot' ? 0 : -1 });
    show('game'); render(); sound.play('whoosh');
    beginTurn();
  }
  const top = () => S.disc[S.disc.length - 1];
  const canPlay = c => c.r === 8 || c.s === S.suit || c.r === top().r;
  const nextIdx = (from, steps = 1) => { const n = S.players.length; return ((from + S.dir * steps) % n + n) % n; };
  const say = t => { $('#banner').textContent = t; };

  /* ---------- rendering ---------- */
  const cardHtml = (c, extra = '') => `<div class="card${isRed(c.s) ? ' red' : ''}${c.r === 8 ? ' eight' : ''}${extra}" data-id="${c.id}"><span class="tl">${RANKS[c.r]}<i>${SUITS[c.s]}</i></span><span class="mid">${c.r === 8 ? '8' : SUITS[c.s]}</span></div>`;
  function render() {
    const v = S.viewer;
    const order = []; const n = S.players.length;
    const base = v >= 0 ? v : S.turn;
    for (let k = 1; k < n; k++) order.push((base + k) % n);
    $('#opps').innerHTML = order.map(i => {
      const p = S.players[i], m = Math.min(p.hand.length, 8);
      return `<div class="opp${i === S.turn && !S.over ? ' turn' : ''}" data-p="${i}"><div class="nm">${p.emoji} ${p.name}</div>${S.target > 1 ? `<div class="sc">${p.score} pts</div>` : ''}<div class="mini">${'<i></i>'.repeat(m)}</div><div class="cnt${p.hand.length === 1 ? ' last' : ''}">${p.hand.length}</div></div>`;
    }).join('');
    $('#deckN').textContent = S.draw.length;
    $('#discard').innerHTML = cardHtml(top());
    const b = $('#suitBadge');
    b.textContent = top().r === 8 || S.suit !== top().s ? SUITS[S.suit] : ''; b.className = 'suit-badge' + (isRed(S.suit) ? ' red' : '');
    $('#dir').classList.toggle('rev', S.dir < 0); $('#dir').style.visibility = n > 2 && S.action ? 'visible' : 'hidden';
    const me = v >= 0 ? S.players[v] : null;
    $('#meName').textContent = me ? `${me.emoji} ${me.name}` : '';
    $('#meName').classList.toggle('turn', !!me && S.turn === v && !S.over);
    $('#meScore').textContent = me && S.target > 1 ? me.score + ' pts' : ''; $('#meScore').style.visibility = me && S.target > 1 ? 'visible' : 'hidden';
    renderHand();
  }
  function renderHand(newId) {
    const v = S.viewer, hand = $('#hand');
    if (v < 0) { hand.innerHTML = ''; return; }
    const p = S.players[v];
    p.hand.sort((a, b) => (a.r === 8) - (b.r === 8) || a.s - b.s || a.r - b.r);
    const myTurn = S.turn === v && !S.over && !S.busy;
    hand.innerHTML = p.hand.map(c => {
      const ok = myTurn && canPlay(c) && (!S.hasDrawn || c.id === S.drawnId);
      return cardHtml(c, (ok ? ' ok' : myTurn ? ' dim' : '') + (c.id === newId ? ' new' : ''));
    }).join('');
    const cw = hand.firstElementChild ? hand.firstElementChild.offsetWidth : 62;
    const avail = hand.clientWidth - 16, nC = p.hand.length;
    const gap = nC > 1 ? Math.min(4, (avail - nC * cw) / (nC - 1)) : 0;
    [...hand.children].forEach((e, i) => { if (i) e.style.marginLeft = gap + 'px'; });
    const any = myTurn && p.hand.some(canPlay);
    $('#deck').classList.toggle('can', myTurn && !any && !S.hasDrawn);
  }
  function rectOf(el) { return el.getBoundingClientRect(); }
  async function fly(html, from, to, ms = 380) {
    const f = document.createElement('div'); f.className = 'fly'; f.innerHTML = html;
    const a = rectOf(from), b = rectOf(to);
    const c = f.firstElementChild; c.style.width = a.width + 'px'; c.style.height = a.height + 'px'; c.style.setProperty('--cw', a.width + 'px');
    f.style.left = a.left + 'px'; f.style.top = a.top + 'px';
    document.body.appendChild(f);
    await sleep(16);
    const sx = b.width / a.width;
    f.style.transformOrigin = '0 0';
    f.style.transform = `translate(${b.left - a.left}px, ${b.top - a.top}px) scale(${sx || 1})`;
    await sleep(ms); f.remove();
  }
  const seatEl = i => i === S.viewer ? $('#hand') : document.querySelector(`.opp[data-p="${i}"]`) || $('#opps');

  /* ---------- turn flow ---------- */
  async function beginTurn() {
    if (S.over) return;
    const p = S.players[S.turn];
    S.hasDrawn = false; S.drawnId = -1;
    if (p.bot) { S.busy = true; render(); say(`${p.emoji} ${p.name} is thinking…`); await sleep(700 + Math.random() * 500); if (S.over) return; return botTurn(); }
    if (S.mode === 'pvp') {
      S.viewer = -1; render(); say('');
      await passScreen(`${p.emoji} ${p.name}'s turn`, 'Pass the device – others look away!', 'Show my cards');
      if (S.over) return;
      S.viewer = S.turn;
    }
    S.busy = false; render();
    const any = p.hand.some(canPlay);
    say(any ? `Your turn – match ${SUITS[S.suit]} or ${RANKS[top().r]}` : 'No match – draw a card');
  }
  function advance(steps = 1) { S.turn = nextIdx(S.turn, steps); }

  async function playCard(pi, card, suit) {
    const p = S.players[pi];
    const srcEl = pi === S.viewer ? ($('#hand').querySelector(`[data-id="${card.id}"]`) || $('#hand')) : seatEl(pi);
    p.hand.splice(p.hand.indexOf(card), 1);
    p.voids.delete(card.s);
    S.busy = true; renderHand();
    if (pi !== S.viewer) { const o = document.querySelector(`.opp[data-p="${pi}"] .cnt`); if (o) o.textContent = p.hand.length; }
    await fly(cardHtml(card), srcEl, $('#discard'));
    S.disc.push(card); S.suit = card.r === 8 ? suit : card.s; S.passes = 0;
    sound.play(card.r === 8 ? 'success' : 'place'); vibrate(15);
    if (card.r === 8) toast(`🎱 Crazy Eight! Suit is now ${SUITS[S.suit]} ${SN[S.suit]}`);
    if (!p.hand.length) { render(); return roundEnd(pi); }
    if (p.hand.length === 1) { sound.play('check'); toast(`${p.emoji} ${p.name}: Last card!`); }
    let steps = 1;
    if (S.action) {
      const n = S.players.length;
      if (card.r === 2) {
        const v = nextIdx(pi); const vp = S.players[v];
        for (let k = 0; k < 2; k++) await drawOne(v, true);
        toast(`${vp.emoji} ${vp.name} draws 2 and is skipped!`); sound.play('boom'); steps = 2;
      } else if (card.r === 12) { const v = S.players[nextIdx(pi)]; toast(`⛔ ${v.name} is skipped!`); sound.play('whoosh'); steps = 2; }
      else if (card.r === 1) { if (n === 2) { steps = 2; toast('🔁 Reverse – play again!'); } else { S.dir *= -1; toast('🔁 Direction reversed!'); } sound.play('whoosh'); }
    }
    S.busy = false;
    advance(steps); render(); beginTurn();
  }
  function refill() {
    if (S.draw.length || S.disc.length < 2) return;
    const t = S.disc.pop(); S.draw = shuffle(S.disc); S.disc = [t]; toast('🔄 Discards shuffled into a new draw pile'); sound.play('whoosh');
  }
  async function drawOne(pi, quick) {
    refill();
    if (!S.draw.length) return null;
    const c = S.draw.pop();
    await fly('<div class="card back"></div>', $('#deck'), seatEl(pi), quick ? 260 : 340);
    S.players[pi].hand.push(c); sound.play('flip');
    if (pi === S.viewer) renderHand(c.id); else render();
    return c;
  }

  /* ---------- human ---------- */
  $('#hand').addEventListener('click', async e => {
    const el = e.target.closest('.card'); if (!el || !S || S.over || S.busy || S.turn !== S.viewer) return;
    const p = S.players[S.viewer], c = p.hand.find(x => x.id === +el.dataset.id);
    if (!c) return;
    if (!canPlay(c) || (S.hasDrawn && c.id !== S.drawnId)) { sound.play('error'); el.classList.remove('shake'); toast(`Match ${SUITS[S.suit]} or ${RANKS[top().r]} – or play an 8`); return; }
    let suit = c.s;
    if (c.r === 8) { if (p.hand.length === 1) suit = c.s; else suit = await chooseSuit(p); }
    $('#btnPass').hidden = true;
    playCard(S.viewer, c, suit);
  });
  function chooseSuit(p) {
    return new Promise(res => {
      const cnt = [0, 1, 2, 3].map(s => p.hand.filter(c => c.s === s && c.r !== 8).length);
      sound.play('reveal');
      const m = modal(`<h2>Choose a suit</h2><div class="suits">${[0, 1, 2, 3].map(s => `<button data-s="${s}" class="${isRed(s) ? 'r' : ''}">${SUITS[s]}<small>${SN[s]} · ${cnt[s]} in hand</small></button>`).join('')}</div>`, { dismissable: false });
      m.querySelector('.suits').onclick = e => { const b = e.target.closest('button'); if (!b) return; closeModal(m); res(+b.dataset.s); };
    });
  }
  $('#deck').addEventListener('click', async () => {
    if (!S || S.over || S.busy || S.turn !== S.viewer) return;
    const p = S.players[S.viewer];
    if (S.hasDrawn) { toast('Play the drawn card or tap “Keep & pass”'); return; }
    if (p.hand.some(canPlay)) { sound.play('error'); toast('You have a card you can play!'); return; }
    S.busy = true;
    p.voids.add(S.suit);
    const c = await drawOne(S.viewer);
    S.busy = false;
    if (!c) { S.passes++; say('Draw pile is empty – you pass'); await sleep(700); return passTurn(); }
    if (canPlay(c)) { S.hasDrawn = true; S.drawnId = c.id; renderHand(); $('#btnPass').hidden = false; say('You can play the card you drew – or keep it'); }
    else { renderHand(); say('No luck – turn passes'); await sleep(800); passTurn(); }
  });
  $('#btnPass').onclick = () => { if (!S || S.busy || S.turn !== S.viewer) return; sound.play('tap'); passTurn(); };
  function passTurn() {
    $('#btnPass').hidden = true; S.hasDrawn = false;
    if (S.passes >= S.players.length * 2) return roundEnd(blockedWinner());
    advance(); render(); beginTurn();
  }
  function blockedWinner() { let b = 0, bv = 1e9; S.players.forEach((p, i) => { const v = p.hand.reduce((a, c) => a + pts(c), 0); if (v < bv) { bv = v; b = i; } }); toast('Nobody can play – lowest hand wins'); return b; }

  /* ---------- bot ---------- */
  function bestSuit(p, ex) {
    const cnt = [0, 1, 2, 3].map(s => p.hand.filter(c => c.s === s && c !== ex && c.r !== 8).reduce((a, c) => a + 1 + pts(c) / 40, 0));
    if (S.lvl === 3) { const nx = S.players[nextIdx(S.turn)]; nx.voids.forEach(s => cnt[s] += 1.5); }
    if (S.lvl === 1) return (Math.random() * 4) | 0;
    return cnt.indexOf(Math.max(...cnt));
  }
  function botChoose(p) {
    const ok = p.hand.filter(canPlay);
    if (!ok.length) return null;
    if (S.lvl === 1) return ok[(Math.random() * ok.length) | 0];
    const nx = S.players[nextIdx(S.turn)];
    let best = null, bs = -1e9;
    for (const c of ok) {
      const rs = c.r === 8 ? bestSuit(p, c) : c.s;
      let s = pts(c) * .3 + p.hand.filter(x => x !== c && x.s === rs && x.r !== 8).length * 3;
      if (c.r === 8) s -= p.hand.length <= 2 ? 0 : 25;
      if (S.action && nx.hand.length <= 2 && (c.r === 2 || c.r === 12)) s += 20;
      if (S.action && (c.r === 2 || c.r === 12)) s += 3;
      if (S.lvl === 3) { if (nx.voids.has(rs)) s += 6; if (nx.hand.length <= 2 && c.r !== 8 && c.s !== S.suit) s += 2; }
      s += Math.random() * (S.lvl === 2 ? 2 : .5);
      if (s > bs) { bs = s; best = c; }
    }
    return best;
  }
  async function botTurn() {
    const p = S.players[S.turn];
    let c = botChoose(p);
    if (!c) {
      p.voids.add(S.suit);
      const d = await drawOne(S.turn);
      if (!d) { S.passes++; say(`${p.name} passes`); await sleep(500); return passTurn(); }
      if (canPlay(d)) { await sleep(450); c = d; } else { say(`${p.emoji} ${p.name} drew a card`); await sleep(500); return passTurn(); }
    }
    playCard(S.turn, c, c.r === 8 ? bestSuit(p, c) : c.s);
  }

  /* ---------- end ---------- */
  function roundEnd(w) {
    S.over = true; S.busy = false; $('#btnPass').hidden = true;
    const wp = S.players[w];
    let gained = 0; const rows = [];
    S.players.forEach((p, i) => { const v = p.hand.reduce((a, c) => a + pts(c), 0); if (i !== w) gained += v; rows.push([p, v]); });
    wp.score += gained;
    stats.games++;
    const humanWon = !wp.bot;
    const matchOver = S.target === 1 || S.players.some(p => p.score >= S.target);
    let champ = wp;
    if (matchOver && S.target > 1) champ = S.players.reduce((a, b) => b.score > a.score ? b : a);
    if (matchOver && S.mode === 'bot' && !champ.bot) stats.wins[S.lvl] = (stats.wins[S.lvl] || 0) + 1;
    store.set('stats', stats); renderStats();
    if (S.mode === 'pvp') S.viewer = -1;
    render(); say(`${wp.emoji} ${wp.name} ${wp.name === 'You' ? 'win' : 'wins'} the round!`);
    setTimeout(() => {
      const good = S.mode === 'pvp' || !(matchOver ? champ : wp).bot;
      sound.play(good ? 'win' : 'lose'); if (good) confetti();
      const tbl = `<table class="score-tbl">${S.players.map(p => `<tr><td>${p.emoji} ${p.name}</td><td>${p === wp ? '+' + gained : p.hand.length + ' cards'}</td>${S.target > 1 ? `<td>${p.score}</td>` : ''}</tr>`).join('')}</table>`;
      const title = matchOver ? (S.target > 1 ? `${champ.emoji} ${champ.name} ${champ.name === 'You' ? 'win' : 'wins'} the match!` : (humanWon ? (S.mode === 'bot' ? 'You win!' : `${wp.name} wins!`) : `${wp.name} wins!`)) : `Round ${S.round}: ${wp.name} +${gained}`;
      const m = modal(`<div class="big-emoji">${good ? '🏆' : wp.emoji}</div><h2>${title}</h2>${tbl}<div class="actions">${matchOver ? '<button class="btn" id="ag">Play again</button>' : '<button class="btn" id="nr">Next round ▶</button>'}<button class="btn secondary" id="mn">Menu</button></div>`, { dismissable: false });
      const ag = m.querySelector('#ag'); if (ag) ag.onclick = () => { closeModal(m); newMatch(S.mode); };
      const nr = m.querySelector('#nr'); if (nr) nr.onclick = () => { closeModal(m); newRound(); };
      m.querySelector('#mn').onclick = () => { closeModal(m); show('menu'); };
    }, 700);
  }
  window.addEventListener('resize', () => { if (S && !S.over) renderHand(); });
  $('#btnBot').onclick = () => { sound.play('pop'); newMatch('bot'); };
  $('#btnPvp').onclick = () => { sound.play('pop'); newMatch('pvp'); };
  $('#btnHome').onclick = () => { sound.play('tap'); if (S) S.over = true; document.querySelectorAll('.pass-screen').forEach(e => e.remove()); show('menu'); };
})();
