/* Battleship */
(function () {
  'use strict';
  const { $, store, sound, show, modal, closeModal, toast, passScreen, confetti, sleep, vibrate, seg, setSeg, shuffle } = G;
  const N = 10;
  const FLEET = [['Carrier', 5], ['Battleship', 4], ['Cruiser', 3], ['Submarine', 3], ['Destroyer', 2]];
  const rc = i => [(i / N) | 0, i % N];

  const stats = store.get('stats', { wins: 0, games: 0, bestShots: 0 });
  const getRule = seg($('#ruleSeg'), v => store.set('rule', v)); setSeg($('#ruleSeg'), store.get('rule', 'classic'));
  const getDiff = seg($('#diffSeg'), v => store.set('diff', v)); setSeg($('#diffSeg'), store.get('diff', 'normal'));
  function renderStats() { $('#stats').innerHTML = `<div class="stat"><b>${stats.wins}</b><span>Wins</span></div><div class="stat"><b>${stats.games}</b><span>Battles</span></div><div class="stat"><b>${stats.bestShots || '–'}</b><span>Fewest shots</span></div>`; }
  renderStats();

  /* ---------- Board model ---------- */
  function cellsFor(r, c, len, dir) {
    const out = [];
    for (let k = 0; k < len; k++) {
      const rr = r + (dir === 'v' ? k : 0), cc = c + (dir === 'h' ? k : 0);
      if (rr >= N || cc >= N) return null;
      out.push(rr * N + cc);
    }
    return out;
  }
  function occupied(ships, except) { const s = new Set(); ships.forEach((sh, k) => { if (k !== except && sh.cells) sh.cells.forEach(x => s.add(x)); }); return s; }
  function touching(ships, cells, except) {
    const occ = occupied(ships, except);
    return cells.some(i => { const [r, c] = rc(i); for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) { const rr = r + dr, cc = c + dc; if (rr >= 0 && rr < N && cc >= 0 && cc < N && occ.has(rr * N + cc)) return true; } return false; });
  }
  function randomFleet() {
    for (; ;) {
      const ships = FLEET.map(([name, len]) => ({ name, len, cells: null, dir: 'h', hits: new Set() }));
      let ok = true;
      for (let k = 0; k < ships.length && ok; k++) {
        let placed = false;
        for (let t = 0; t < 300 && !placed; t++) {
          const dir = Math.random() < .5 ? 'h' : 'v';
          const cells = cellsFor((Math.random() * N) | 0, (Math.random() * N) | 0, ships[k].len, dir);
          if (cells && !touching(ships, cells, k)) { ships[k].cells = cells; ships[k].dir = dir; placed = true; }
        }
        ok = placed;
      }
      if (ok) return ships;
    }
  }
  const newBoard = ships => ({ ships, shots: new Map() });
  const shipAt = (b, i) => b.ships.find(s => s.cells && s.cells.includes(i));
  const isSunk = s => s.hits.size === s.len;
  const shipsLeft = b => b.ships.filter(s => !isSunk(s)).length;

  /* ---------- Rendering ---------- */
  function buildGrid(el) { el.innerHTML = Array.from({ length: N * N }, (_, i) => `<div class="c" data-i="${i}"></div>`).join(''); }
  ['#placeGrid', '#enemyGrid', '#ownGrid'].forEach(s => buildGrid($(s)));

  function paint(el, board, showShips, extra) {
    const cells = el.children;
    const segInfo = new Map();
    board.ships.forEach(s => {
      if (!s.cells) return;
      if (!showShips && !isSunk(s)) return;
      s.cells.forEach((i, k) => segInfo.set(i, { s, k }));
    });
    for (let i = 0; i < N * N; i++) {
      let cls = 'c';
      const sg = segInfo.get(i);
      if (sg) {
        cls += ' ship ' + sg.s.dir + (sg.k === 0 ? ' head' : '') + (sg.k === sg.s.len - 1 ? ' tail' : '');
        if (isSunk(sg.s)) cls += ' sunk';
      }
      const sh = board.shots.get(i);
      if (sh === 'hit' && !(sg && isSunk(sg.s))) cls += ' hit';
      if (sh === 'miss') cls += ' miss';
      if (extra) cls += extra(i) || '';
      if (cells[i].className !== cls) cells[i].className = cls;
    }
  }
  function fleetList(board) {
    return board.ships.map(s => `<div class="fleet-item ${isSunk(s) ? 'sunk' : ''}"><span class="bar">${'<i></i>'.repeat(s.len)}</span>${s.name}</div>`).join('');
  }

  /* ---------- Placement ---------- */
  let P = null;
  function placeFleet(title) {
    return new Promise(res => {
      P = { ships: randomFleet(), sel: -1, dir: 'h', ghost: null, last: 0, done: res };
      $('#placeTitle').textContent = title;
      show('place'); renderPlace();
    });
  }
  function renderPlace() {
    const sel = P.sel >= 0 ? P.ships[P.sel] : null;
    const ghost = new Set(P.ghost ? P.ghost.cells : []);
    paint($('#placeGrid'), newBoard(P.ships.map((s, k) => k === P.sel ? Object.assign({}, s, { cells: null }) : s)), true,
      i => ghost.has(i) ? (P.ghost.ok ? ' ghost' : ' ghost bad') : '');
    $('#fleetList').innerHTML = P.ships.map((s, k) => `<button class="fleet-item ${k === P.sel ? 'sel' : ''}" data-k="${k}"><span class="bar">${'<i></i>'.repeat(s.len)}</span>${s.name}</button>`).join('');
    $('#btnReady').disabled = P.sel >= 0;
    $('#placeTitle').textContent = sel ? `Tap where the ${sel.name} should go (${P.dir === 'h' ? 'horizontal' : 'vertical'})` : $('#placeTitle').dataset.base || $('#placeTitle').textContent;
  }
  function tryGhost(i) {
    if (!P || P.sel < 0) { P && (P.ghost = null); return; }
    const [r, c] = rc(i), s = P.ships[P.sel];
    let cells = cellsFor(r, c, s.len, P.dir);
    if (!cells) { // shift back to fit
      const rr = P.dir === 'v' ? Math.min(r, N - s.len) : r, cc = P.dir === 'h' ? Math.min(c, N - s.len) : c;
      cells = cellsFor(rr, cc, s.len, P.dir);
    }
    const occ = occupied(P.ships, P.sel);
    P.ghost = { cells, ok: cells.every(x => !occ.has(x)) };
  }
  $('#placeGrid').addEventListener('pointermove', e => {
    if (!P || P.sel < 0 || e.pointerType === 'touch') return;
    const c = e.target.closest('.c'); if (!c) return;
    tryGhost(+c.dataset.i); renderPlace();
  });
  $('#placeGrid').addEventListener('click', e => {
    const c = e.target.closest('.c'); if (!c || !P) return;
    const i = +c.dataset.i;
    if (P.sel < 0) {
      const k = P.ships.findIndex(s => s.cells.includes(i));
      if (k < 0) return;
      P.sel = k; P.dir = P.ships[k].dir; sound.play('select');
      tryGhost(P.ships[k].cells[0]); renderPlace(); return;
    }
    tryGhost(i);
    if (!P.ghost.ok) { sound.play('error'); toast('Ships can\'t overlap'); renderPlace(); return; }
    const s = P.ships[P.sel]; s.cells = P.ghost.cells; s.dir = P.dir;
    P.last = P.sel; P.sel = -1; P.ghost = null;
    sound.play('place'); renderPlace();
  });
  $('#fleetList').addEventListener('click', e => {
    const b = e.target.closest('.fleet-item'); if (!b || !P) return;
    const k = +b.dataset.k;
    P.sel = P.sel === k ? -1 : k; P.dir = P.ships[k].dir; P.ghost = null;
    if (P.sel >= 0) tryGhost(P.ships[k].cells[0]);
    sound.play('select'); renderPlace();
  });
  $('#btnRotate').onclick = () => {
    if (!P) return;
    sound.play('tap');
    if (P.sel >= 0) { P.dir = P.dir === 'h' ? 'v' : 'h'; tryGhost(P.ghost ? P.ghost.cells[0] : P.ships[P.sel].cells[0]); renderPlace(); return; }
    const s = P.ships[P.last];
    const [r, c] = rc(s.cells[0]);
    const nd = s.dir === 'h' ? 'v' : 'h';
    let cells = cellsFor(r, c, s.len, nd);
    if (!cells) cells = cellsFor(nd === 'v' ? N - s.len : r, nd === 'h' ? N - s.len : c, s.len, nd);
    const occ = occupied(P.ships, P.last);
    if (cells.some(x => occ.has(x))) { toast('No room to rotate the ' + s.name); sound.play('error'); return; }
    s.cells = cells; s.dir = nd; renderPlace();
  };
  $('#btnShuffle').onclick = () => { if (!P) return; P.ships = randomFleet(); P.sel = -1; P.ghost = null; sound.play('whoosh'); renderPlace(); };
  $('#btnReady').onclick = () => {
    if (!P || P.sel >= 0) return;
    sound.play('success');
    const d = P.done, ships = P.ships; P = null; d(ships);
  };

  /* ---------- Battle ---------- */
  let S = null;
  const isBot = p => S.mode === 'bot' && p === 1;
  const name = p => S.mode === 'bot' ? (p === 0 ? 'You' : 'CPU') : 'Player ' + (p + 1);
  const viewer = () => S.mode === 'bot' ? 0 : S.turn;

  async function start(mode) {
    S = { mode, rule: getRule(), diff: getDiff(), boards: [null, null], turn: 0, busy: true, over: false, shots: [0, 0], hits: [0, 0], last: [-1, -1] };
    $('#placeTitle').dataset.base = '';
    if (mode === 'bot') {
      $('#placeTitle').dataset.base = 'Position your fleet – then tap Ready!';
      S.boards[0] = newBoard(await placeFleet('Position your fleet – then tap Ready!'));
      S.boards[1] = newBoard(randomFleet());
      $('#nm0').textContent = 'You'; $('#nm1').textContent = '🤖 CPU';
    } else {
      await passScreen('Player 1', 'Place your fleet secretly. Player 2, look away!', "I'm Player 1");
      $('#placeTitle').dataset.base = 'Player 1: position your fleet';
      S.boards[0] = newBoard(await placeFleet('Player 1: position your fleet'));
      await passScreen('Player 2', 'Place your fleet secretly. Player 1, look away!', "I'm Player 2");
      $('#placeTitle').dataset.base = 'Player 2: position your fleet';
      S.boards[1] = newBoard(await placeFleet('Player 2: position your fleet'));
      $('#nm0').textContent = 'P1'; $('#nm1').textContent = 'P2';
      await passScreen('Player 1 fires first', 'Hand the device to Player 1.', "I'm Player 1");
    }
    S.turn = 0; S.busy = false;
    show('game'); render();
  }

  function render() {
    const me = viewer(), op = 1 - me;
    paint($('#enemyGrid'), S.boards[op], false, i => i === S.last[me] ? ' last' : '');
    paint($('#ownGrid'), S.boards[me], true, i => i === S.last[op] ? ' last' : '');
    $('#enemyGrid').classList.toggle('target', true);
    $('#enemyGrid').classList.toggle('locked', S.busy || S.over || S.turn !== me);
    $('#enemyFleet').innerHTML = fleetList(S.boards[op]);
    $('#left0').textContent = shipsLeft(S.boards[0]); $('#left1').textContent = shipsLeft(S.boards[1]);
    $('#hud0').classList.toggle('turn', S.turn === 0 && !S.over);
    $('#hud1').classList.toggle('turn', S.turn === 1 && !S.over);
    $('#shotsPill').textContent = '🎯 ' + S.shots[me] + (S.shots[me] ? ` · ${Math.round(100 * S.hits[me] / S.shots[me])}%` : '');
    $('#enemyLabel').textContent = S.mode === 'bot' ? 'Enemy waters' : `${name(op)}'s waters`;
    $('#ownLabel').textContent = S.mode === 'bot' ? 'Your fleet' : `${name(me)}'s fleet`;
  }
  const say = t => { $('#banner').textContent = t; };

  $('#enemyGrid').addEventListener('click', e => {
    const c = e.target.closest('.c'); if (!c || !S || S.busy || S.over || isBot(S.turn) || S.turn !== viewer()) return;
    const i = +c.dataset.i;
    if (S.boards[1 - S.turn].shots.has(i)) { sound.play('error'); toast('Already fired there'); return; }
    fire(S.turn, i);
  });

  async function fire(p, i) {
    S.busy = true;
    const b = S.boards[1 - p];
    const ship = shipAt(b, i);
    S.shots[p]++; S.last[p] = i;
    let hit = false, sunk = null;
    if (ship) {
      hit = true; S.hits[p]++;
      b.shots.set(i, 'hit'); ship.hits.add(i);
      if (isSunk(ship)) sunk = ship;
    } else b.shots.set(i, 'miss');
    render();
    if (hit) {
      sound.play('boom'); vibrate(sunk ? [60, 40, 120] : 60);
      const grid = viewer() === p ? $('#enemyGrid') : $('#ownGrid');
      grid.classList.remove('shake'); void grid.offsetWidth; grid.classList.add('shake');
    } else sound.play('splash');
    const who = name(p);
    if (sunk) {
      say(`💥 ${S.mode === 'bot' ? (p === 0 ? 'You sank the enemy' : 'CPU sank your') : who + ' sank the'} ${sunk.name}!`);
      setTimeout(() => sound.play(p === 0 || S.mode === 'pvp' ? 'success' : 'lose'), 350);
      if (!shipsLeft(b)) return gameOver(p);
    } else say(hit ? `💥 ${who === 'You' ? 'You hit' : who + ' hit'} something!` : `💦 ${who === 'You' ? 'You' : who} missed.`);
    await sleep(isBot(p) ? 650 : 750);
    const again = hit && S.rule === 'again';
    if (!again) S.turn = 1 - S.turn;
    if (S.mode === 'pvp' && !again) {
      await sleep(400);
      await passScreen(`${name(S.turn)}'s turn`, `${name(1 - S.turn)} ${hit ? 'scored a hit' : 'missed'}. Hand the device to ${name(S.turn)}.`, `I'm ${name(S.turn)}`);
    }
    S.busy = false; render();
    if (isBot(S.turn)) botTurn();
    else say(again ? 'Hit! Fire again 🔥' : (S.mode === 'bot' ? 'Your turn – fire!' : `${name(S.turn)}: fire!`));
  }

  /* ---------- Bot AI ---------- */
  function botTarget() {
    const b = S.boards[0];
    const tried = i => b.shots.has(i);
    const untried = []; for (let i = 0; i < N * N; i++) if (!tried(i)) untried.push(i);
    if (S.diff === 'easy') return untried[(Math.random() * untried.length) | 0];
    const openHits = [...b.shots].filter(([i, v]) => v === 'hit' && !isSunk(shipAt(b, i))).map(([i]) => i);
    const remaining = b.ships.filter(s => !isSunk(s)).map(s => s.len);
    if (S.diff === 'hard') {
      const score = new Array(N * N).fill(0);
      const blocked = i => { const v = b.shots.get(i); return v === 'miss' || (v === 'hit' && isSunk(shipAt(b, i))); };
      const hitSet = new Set(openHits);
      remaining.forEach(len => {
        for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) for (const dir of ['h', 'v']) {
          const cells = cellsFor(r, c, len, dir); if (!cells || cells.some(blocked)) continue;
          const nh = cells.filter(x => hitSet.has(x)).length;
          if (openHits.length && !nh) continue;
          const w = openHits.length ? Math.pow(30, nh) : 1;
          cells.forEach(x => { if (!tried(x)) score[x] += w; });
        }
      });
      let best = -1, bestS = -1;
      shuffle(untried).forEach(i => { if (score[i] > bestS) { bestS = score[i]; best = i; } });
      return best;
    }
    // normal: hunt / target
    if (openHits.length) {
      const nbrs = i => { const [r, c] = rc(i); return [[r - 1, c], [r + 1, c], [r, c - 1], [r, c + 1]].filter(([a, d]) => a >= 0 && a < N && d >= 0 && d < N).map(([a, d]) => a * N + d); };
      // look for a line
      for (const h of openHits) {
        for (const [dr, dc] of [[0, 1], [1, 0]]) {
          const [r, c] = rc(h);
          const nr = r + dr, nc = c + dc;
          if (nr < N && nc < N && openHits.includes(nr * N + nc)) {
            // extend both directions
            const cand = [];
            let rr = r, cc = c; while (rr >= 0 && cc >= 0 && openHits.includes(rr * N + cc)) { rr -= dr; cc -= dc; }
            if (rr >= 0 && cc >= 0 && !tried(rr * N + cc)) cand.push(rr * N + cc);
            rr = r; cc = c; while (rr < N && cc < N && openHits.includes(rr * N + cc)) { rr += dr; cc += dc; }
            if (rr < N && cc < N && !tried(rr * N + cc)) cand.push(rr * N + cc);
            if (cand.length) return cand[(Math.random() * cand.length) | 0];
          }
        }
      }
      const cand = [...new Set(openHits.flatMap(nbrs))].filter(i => !tried(i));
      if (cand.length) return cand[(Math.random() * cand.length) | 0];
    }
    const minLen = Math.min(...remaining);
    const parity = untried.filter(i => { const [r, c] = rc(i); return (r + c) % minLen === 0; });
    const pool = parity.length ? parity : untried;
    return pool[(Math.random() * pool.length) | 0];
  }
  async function botTurn() {
    S.busy = true; render();
    say('🤖 CPU is aiming…');
    await sleep(700 + Math.random() * 500);
    if (!S || S.over) return;
    fire(1, botTarget());
  }

  function gameOver(winner) {
    S.over = true; S.busy = true; render();
    const human = S.mode === 'pvp' || winner === 0;
    stats.games++;
    if (S.mode === 'bot' && winner === 0) { stats.wins++; if (!stats.bestShots || S.shots[0] < stats.bestShots) stats.bestShots = S.shots[0]; }
    store.set('stats', stats); renderStats();
    // reveal remaining enemy ships
    if (S.mode === 'bot') paint($('#enemyGrid'), S.boards[1], true);
    setTimeout(() => {
      sound.play(human ? 'win' : 'lose'); if (human) confetti();
      const acc = Math.round(100 * S.hits[winner] / S.shots[winner]);
      const m = modal(`<div class="big-emoji">${human ? '🏆' : '🌊'}</div><h2>${S.mode === 'bot' ? (winner === 0 ? 'Victory!' : 'Your fleet is sunk!') : name(winner) + ' wins!'}</h2><p>${name(winner)} sank the whole fleet in <b>${S.shots[winner]}</b> shots (${acc}% accuracy).</p><div class="actions"><button class="btn" id="ag">Play again</button><button class="btn secondary" id="mn">Menu</button></div>`, { dismissable: false });
      m.querySelector('#ag').onclick = () => { closeModal(m); start(S.mode); };
      m.querySelector('#mn').onclick = () => { closeModal(m); show('menu'); };
    }, 900);
  }

  $('#btnBot').onclick = () => { sound.play('pop'); start('bot'); };
  $('#btnPvp').onclick = () => { sound.play('pop'); start('pvp'); };
  $('#btnHome').onclick = () => {
    sound.play('tap');
    if (S && !S.over && ($('#game').classList.contains('active') || $('#place').classList.contains('active'))) {
      const m = modal('<h2>Retreat?</h2><p>The current battle will be lost.</p><div class="actions"><button class="btn" id="lv">Leave</button><button class="btn secondary" data-close>Keep fighting</button></div>');
      m.querySelector('#lv').onclick = () => { closeModal(m); S.over = true; P = null; show('menu'); };
    } else show('menu');
  };
})();
