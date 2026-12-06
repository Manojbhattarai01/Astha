/* Dominoes – Draw game, double-six */
(function () {
  'use strict';
  const { $, store, sound, show, modal, closeModal, toast, passScreen, confetti, sleep, vibrate, seg, setSeg, shuffle } = G;

  /* ---------- Tile drawing ---------- */
  const PIPC = ['#000', '#e5484d', '#e57a1f', '#c99a06', '#2f9e5b', '#2b7bd6', '#7b4bd6'];
  const P = { TL: [.27, .27], TR: [.73, .27], ML: [.27, .5], MR: [.73, .5], BL: [.27, .73], BR: [.73, .73], C: [.5, .5] };
  const LAYOUT = [[], ['C'], ['TL', 'BR'], ['TL', 'C', 'BR'], ['TL', 'TR', 'BL', 'BR'], ['TL', 'TR', 'C', 'BL', 'BR'], ['TL', 'TR', 'ML', 'MR', 'BL', 'BR']];
  function half(n, ox, oy, horiz) {
    return LAYOUT[n].map(k => {
      let [x, y] = P[k]; if (horiz) [x, y] = [y, 1 - x];
      return `<circle cx="${ox + x * 50}" cy="${oy + y * 50}" r="6" fill="${PIPC[n]}"/>`;
    }).join('');
  }
  // vertical: a on top, b bottom. horizontal: a left, b right
  function domSVG(a, b, vertical, s, cls) {
    const w = vertical ? s : 2 * s, h = vertical ? 2 * s : s;
    const vb = vertical ? '0 0 50 100' : '0 0 100 50';
    const line = vertical ? '<path d="M7 50 H43" stroke="#c9c2ad" stroke-width="2.2"/>' : '<path d="M50 7 V43" stroke="#c9c2ad" stroke-width="2.2"/>';
    const pips = vertical ? half(a, 0, 0, false) + half(b, 0, 50, false) : half(a, 0, 0, true) + half(b, 50, 0, true);
    return `<svg class="dom ${cls || ''}" width="${w}" height="${h}" viewBox="${vb}"><rect x="1.5" y="1.5" width="${vertical ? 47 : 97}" height="${vertical ? 97 : 47}" rx="8" fill="#fffdf6" stroke="#2b2b33" stroke-width="2.5"/>${line}<circle cx="${vertical ? 25 : 50}" cy="${vertical ? 50 : 25}" r="2.6" fill="#b8ae90"/>${pips}</svg>`;
  }

  /* ---------- State ---------- */
  const stats = store.get('stats', { matches: 0, wins: 0 });
  const getTarget = seg($('#targetSeg'), v => store.set('target', v));
  setSeg($('#targetSeg'), store.get('target', '100'));
  const getDiff = seg($('#diffSeg'), v => store.set('diff', v));
  setSeg($('#diffSeg'), store.get('diff', 'normal'));
  function renderStats() { $('#stats').innerHTML = `<div class="stat"><b>${stats.wins}</b><span>Matches won</span></div><div class="stat"><b>${stats.matches}</b><span>Played</span></div>`; }
  renderStats();

  let S = null;
  const pips = t => t[0] + t[1];
  const handPips = h => h.reduce((s, t) => s + pips(t), 0);
  const isBot = p => S.mode === 'bot' && p === 1;
  const name = p => S.mode === 'bot' ? (p === 0 ? 'You' : 'Bot') : 'Player ' + (p + 1);
  const viewer = () => S.mode === 'bot' ? 0 : S.turn;

  function newMatch(mode) {
    S = { mode, diff: getDiff(), target: +getTarget(), scores: [0, 0], round: 0, leader: -1 };
    $('#nm0').textContent = mode === 'bot' ? 'You' : 'P1';
    $('#nm1').textContent = mode === 'bot' ? '🤖 Bot' : 'P2';
    $('#targetPill').textContent = '🎯 ' + S.target;
    show('game');
    newRound();
  }

  async function newRound() {
    const all = [];
    for (let i = 0; i <= 6; i++) for (let j = i; j <= 6; j++) all.push([i, j]);
    shuffle(all);
    Object.assign(S, { hands: [all.splice(0, 7), all.splice(0, 7)], bone: all, chain: [], passes: 0, over: false, busy: false, sel: -1, lastNew: -1, forced: null });
    S.round++;
    // who starts
    if (S.leader < 0) {
      let best = null;
      for (let p = 0; p < 2; p++) S.hands[p].forEach(t => {
        const score = (t[0] === t[1] ? 100 : 0) + pips(t);
        if (!best || score > best.score) best = { p, t, score };
      });
      S.turn = best.p; S.forced = best.t;
    } else { S.turn = S.leader; S.forced = null; }
    $('#hand').innerHTML = '';
    render();
    if (S.mode === 'pvp') await passScreen(`Round ${S.round}`, `${name(S.turn)} leads${S.forced ? ' with the ' + S.forced.join('|') : ''}. Hand the device to ${name(S.turn)}.`, `I'm ${name(S.turn)}`);
    else toast(`Round ${S.round}: ${S.turn === 0 ? 'you lead' : 'Bot leads'}${S.forced ? ' with ' + S.forced.join('|') : ''}`);
    render();
    startTurn();
  }

  /* ---------- Rules ---------- */
  const ends = () => S.chain.length ? [S.chain[0][0], S.chain[S.chain.length - 1][1]] : null;
  function sides(t) {
    if (S.forced) return (t[0] === S.forced[0] && t[1] === S.forced[1]) ? ['L'] : [];
    const e = ends(); if (!e) return ['L'];
    const r = [];
    if (t[0] === e[0] || t[1] === e[0]) r.push('L');
    if (t[0] === e[1] || t[1] === e[1]) r.push('R');
    if (r.length === 2 && e[0] === e[1]) return ['R'];
    return r;
  }
  const playable = p => S.hands[p].map((t, i) => ({ i, s: sides(t) })).filter(x => x.s.length);

  function doPlay(p, idx, side) {
    const t = S.hands[p].splice(idx, 1)[0];
    S.forced = null;
    if (!S.chain.length) S.chain.push([t[0], t[1]]);
    else if (side === 'L') { const e = S.chain[0][0]; S.chain.unshift(t[1] === e ? [t[0], t[1]] : [t[1], t[0]]); S.lastNew = 0; }
    else { const e = S.chain[S.chain.length - 1][1]; S.chain.push(t[0] === e ? [t[0], t[1]] : [t[1], t[0]]); S.lastNew = S.chain.length - 1; }
    if (S.chain.length === 1) S.lastNew = 0;
    S.passes = 0; S.sel = -1;
    sound.play('clack'); vibrate(15);
    render();
    if (!S.hands[p].length) return endRound(p, false);
    nextTurn();
  }

  async function nextTurn() {
    S.turn = 1 - S.turn;
    if (S.mode === 'pvp') {
      render(true);
      await sleep(500);
      await passScreen(`${name(S.turn)}'s turn`, `Hand the device to ${name(S.turn)}.`, `I'm ${name(S.turn)}`);
    }
    render();
    startTurn();
  }

  function startTurn() {
    if (S.over) return;
    if (isBot(S.turn)) return botTurn();
    S.busy = false;
    render();
  }

  /* ---------- Rendering ---------- */
  function render(hideHand) {
    $('#pt0').textContent = S.scores[0]; $('#pt1').textContent = S.scores[1];
    $('#sc0').classList.toggle('turn', S.turn === 0 && !S.over);
    $('#sc1').classList.toggle('turn', S.turn === 1 && !S.over);
    $('#boneCount').textContent = S.bone.length;
    renderChain();
    const me = viewer(), op = 1 - me;
    $('#oppHand').innerHTML = S.hands[op].map(() => '<div class="back"></div>').join('');
    const myTurn = S.turn === me && !S.busy && !S.over;
    const pl = myTurn ? playable(me) : [];
    const plSet = new Set(pl.map(x => x.i));
    if (hideHand) { $('#hand').innerHTML = ''; }
    else {
      const prev = $('#hand').children.length;
      $('#hand').innerHTML = S.hands[me].map((t, i) => `<button class="tile ${plSet.has(i) ? 'playable' : (myTurn ? 'dim' : '')} ${S.sel === i ? 'sel' : ''} ${S.justDrew === i ? 'new' : ''}" data-i="${i}" aria-label="${t[0]} and ${t[1]}">${domSVG(t[0], t[1], true, handSize())}</button>`).join('');
      void prev;
    }
    S.justDrew = -1;
    const canDraw = myTurn && !pl.length && S.bone.length > 0;
    const mustPass = myTurn && !pl.length && !S.bone.length;
    $('#btnDraw').classList.toggle('hidden', mustPass);
    $('#btnDraw').classList.toggle('glow', canDraw);
    $('#btnDraw').disabled = !canDraw;
    $('#btnPass').classList.toggle('hidden', !mustPass);
    $('#btnPass').classList.toggle('glow', mustPass);
    $('#endChoice').classList.toggle('hidden', S.sel < 0);
    let b;
    if (S.over) b = 'Round over';
    else if (isBot(S.turn)) b = '🤖 Bot is thinking…';
    else if (S.forced) b = `${S.mode === 'pvp' ? name(S.turn) + ': l' : 'L'}ead with the double ${S.forced[0]}|${S.forced[1]}`;
    else if (canDraw) b = 'No match – draw a tile!';
    else if (mustPass) b = 'No moves and the boneyard is empty – pass.';
    else b = S.mode === 'pvp' ? `${name(S.turn)}: your turn` : 'Your turn – tap a glowing tile';
    $('#banner').textContent = b;
  }
  function handSize() {
    const n = S.hands[viewer()].length;
    const w = Math.min($('#game').clientWidth || 360, 560);
    return Math.max(22, Math.min(34, Math.floor((w - 12) / Math.min(n, 10) - 8)));
  }
  function renderChain() {
    const el = $('#chain');
    if (!S.chain.length) { el.innerHTML = '<div class="crow center" style="color:#fff9;font-weight:600">Lay the first tile</div>'; return; }
    const W = $('#table').clientWidth - 30;
    const s = Math.max(16, Math.min(34, Math.floor(W / 12.5)));
    const rows = []; let cur = [], used = 0;
    S.chain.forEach((t, i) => {
      const dbl = t[0] === t[1];
      const w = (dbl ? s : 2 * s) + 2;
      if (used + w > W && cur.length) { rows.push(cur); cur = []; used = 0; }
      cur.push({ t, i, dbl }); used += w;
    });
    rows.push(cur);
    el.innerHTML = rows.map((r, ri) => {
      const rev = ri % 2 === 1;
      const cls = rows.length === 1 ? 'crow center' : 'crow' + (rev ? ' rev' : '');
      return `<div class="${cls}" style="gap:2px">` + r.map(({ t, i, dbl }) => {
        const nw = i === S.lastNew ? 'new' : '';
        if (dbl) return domSVG(t[0], t[1], true, s, nw);
        return rev ? domSVG(t[1], t[0], false, s, nw) : domSVG(t[0], t[1], false, s, nw);
      }).join('') + '</div>';
    }).join('');
    S.lastNew = -1;
  }

  /* ---------- Human input ---------- */
  $('#hand').addEventListener('click', e => {
    const b = e.target.closest('.tile'); if (!b || !S || S.busy || S.over || isBot(S.turn)) return;
    const i = +b.dataset.i, me = viewer();
    if (S.turn !== me) return;
    const sd = sides(S.hands[me][i]);
    if (!sd.length) { sound.play('error'); toast(S.forced ? `Start with the ${S.forced.join('|')}` : "That tile doesn't match either end"); b.animate([{ transform: 'translateX(-5px)' }, { transform: 'translateX(5px)' }, { transform: 'none' }], 250); return; }
    if (sd.length === 1) return doPlay(me, i, sd[0]);
    S.sel = S.sel === i ? -1 : i; sound.play('select');
    const e2 = ends();
    $('#playLeft').textContent = `⬅ Left (${e2[0]})`; $('#playRight').textContent = `Right (${e2[1]}) ➡`;
    render();
  });
  $('#playLeft').onclick = () => { if (S.sel >= 0) doPlay(viewer(), S.sel, 'L'); };
  $('#playRight').onclick = () => { if (S.sel >= 0) doPlay(viewer(), S.sel, 'R'); };
  $('#btnDraw').onclick = () => {
    const me = viewer();
    if (!S || S.busy || S.over || S.turn !== me || playable(me).length || !S.bone.length) return;
    S.hands[me].push(S.bone.pop()); S.justDrew = S.hands[me].length - 1;
    sound.play('flip'); render();
    if (playable(me).length) sound.play('good');
  };
  $('#btnPass').onclick = () => {
    if (!S || S.busy || S.over) return;
    sound.play('whoosh'); toast(`${name(S.turn)} passed`);
    pass();
  };
  function pass() {
    S.passes++;
    if (S.passes >= 2) return endRound(-1, true);
    nextTurn();
  }

  /* ---------- Bot ---------- */
  async function botTurn() {
    S.busy = true; render();
    await sleep(800);
    while (!playable(1).length && S.bone.length) {
      S.hands[1].push(S.bone.pop()); sound.play('flip'); render();
      await sleep(450);
    }
    const opts = playable(1);
    if (!opts.length) { toast('🤖 Bot passes'); sound.play('whoosh'); await sleep(500); S.busy = false; return pass(); }
    let pickO, side;
    const hand = S.hands[1];
    if (S.diff === 'easy') { pickO = opts[Math.floor(Math.random() * opts.length)]; side = pickO.s[Math.floor(Math.random() * pickO.s.length)]; }
    else {
      let best = -1e9;
      const e = ends();
      opts.forEach(o => o.s.forEach(sd => {
        const t = hand[o.i];
        let sc = pips(t) + (t[0] === t[1] ? 6 : 0);
        if (S.diff === 'hard' && e) {
          // new open end value after playing
          const end = sd === 'L' ? e[0] : e[1];
          const newEnd = t[0] === end ? t[1] : t[0];
          const other = sd === 'L' ? e[1] : e[0];
          const rest = hand.filter((_, k) => k !== o.i);
          sc += rest.filter(x => x.includes(newEnd) || x.includes(other)).length * 4;
          // try to block the player: count tiles already visible with that number
          const seen = S.chain.flat().filter(v => v === newEnd).length + rest.flat().filter(v => v === newEnd).length;
          sc += seen * 1.5;
        }
        sc += Math.random() * 2;
        if (sc > best) { best = sc; pickO = o; side = sd; }
      }));
    }
    S.busy = false;
    doPlay(1, pickO.i, side);
  }

  /* ---------- Round / match end ---------- */
  function endRound(winner, blocked) {
    S.over = true; S.busy = true;
    const p0 = handPips(S.hands[0]), p1 = handPips(S.hands[1]);
    let msg;
    if (blocked) {
      if (p0 === p1) winner = -1; else winner = p0 < p1 ? 0 : 1;
      msg = winner < 0 ? 'Blocked! Hands are equal – no points.' : `Blocked! ${name(winner)} ${S.mode === 'bot' && winner === 0 ? 'have' : 'has'} the lighter hand.`;
    } else msg = `${name(winner)} ${S.mode === 'bot' && winner === 0 ? 'played' : 'played'} the last tile — Domino!`;
    let pts = 0;
    if (winner >= 0) { pts = winner === 0 ? p1 : p0; S.scores[winner] += pts; S.leader = winner; }
    render();
    const matchOver = S.scores[0] >= S.target || S.scores[1] >= S.target;
    const good = winner === 0 || (S.mode === 'pvp' && winner >= 0);
    sound.play(matchOver ? (S.mode === 'pvp' || S.scores[0] > S.scores[1] ? 'win' : 'lose') : (good ? 'success' : 'lose'));
    const showHand = h => `<div class="mini-hand">${h.length ? h.map(t => domSVG(t[0], t[1], true, 16)).join('') : '<i>empty</i>'}</div>`;
    setTimeout(() => {
      if (matchOver) {
        const w = S.scores[0] >= S.target && S.scores[0] >= S.scores[1] ? 0 : 1;
        stats.matches++; if (S.mode === 'bot' && w === 0) stats.wins++;
        store.set('stats', stats); renderStats();
        if (S.mode === 'pvp' || w === 0) confetti();
        const m = modal(`<div class="big-emoji">${S.mode === 'bot' && w === 1 ? '🤖' : '🏆'}</div><h2>${S.mode === 'bot' ? (w === 0 ? 'You win the match!' : 'Bot wins the match') : name(w) + ' wins!'}</h2><p>${msg} ${pts ? '+' + pts : ''}</p><p><b style="color:var(--p1)">${S.scores[0]}</b> – <b style="color:var(--p2)">${S.scores[1]}</b></p><div class="actions"><button class="btn" id="ag">New match</button><button class="btn secondary" id="mn">Menu</button></div>`, { dismissable: false });
        m.querySelector('#ag').onclick = () => { closeModal(m); newMatch(S.mode); };
        m.querySelector('#mn').onclick = () => { closeModal(m); show('menu'); };
      } else {
        const m = modal(`<div class="big-emoji">${winner < 0 ? '🤝' : good ? '🎉' : '😮'}</div><h2>${winner < 0 ? 'Draw round' : name(winner) + (S.mode === 'bot' && winner === 0 ? ' win' : ' wins') + ' the round'}</h2><p>${msg}</p>${pts ? `<p><b>+${pts} points</b></p>` : ''}<table class="round-tbl"><tr><td><b>${name(0)}</b> (${p0})</td><td>${showHand(S.hands[0])}</td></tr><tr><td><b>${name(1)}</b> (${p1})</td><td>${showHand(S.hands[1])}</td></tr></table><p>Score: <b style="color:var(--p1)">${S.scores[0]}</b> – <b style="color:var(--p2)">${S.scores[1]}</b> (to ${S.target})</p><div class="actions"><button class="btn" id="nx">Next round</button></div>`, { dismissable: false });
        m.querySelector('#nx').onclick = () => { closeModal(m); newRound(); };
      }
    }, 900);
  }

  $('#btnBot').onclick = () => { sound.play('pop'); newMatch('bot'); };
  $('#btnPvp').onclick = () => { sound.play('pop'); newMatch('pvp'); };
  $('#btnHome').onclick = () => {
    sound.play('tap');
    if (S && $('#game').classList.contains('active')) {
      const m = modal('<h2>Leave match?</h2><p>Progress in this match will be lost.</p><div class="actions"><button class="btn" id="lv">Leave</button><button class="btn secondary" data-close>Keep playing</button></div>');
      m.querySelector('#lv').onclick = () => { closeModal(m); S.over = true; show('menu'); };
    } else show('menu');
  };
  window.addEventListener('resize', () => { if (S && S.hands) render(); });
})();
