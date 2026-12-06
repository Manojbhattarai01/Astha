/* Guess the Person */
(function () {
  'use strict';
  const { $, store, sound, show, modal, closeModal, toast, passScreen, confetti, shuffle, pick, sleep, seg, vibrate } = G;

  /* ---------- Palette ---------- */
  const SKIN = { light: '#F8D3B6', medium: '#D9A066', dark: '#8A5A3C' };
  const SKIN_SH = { light: '#EAB896', medium: '#BF844E', dark: '#6C432C' };
  const HAIRC = { black: '#2B2324', brown: '#7A4A2A', blonde: '#F2C14E', red: '#D9622B', white: '#DADBE6' };
  const EYEC = { blue: '#3E8EDE', green: '#43A047', brown: '#6B3E22' };
  const TINTS = ['#FFF1E8', '#EAF4FF', '#F1FCEB', '#FFF8DC', '#F6EEFF', '#FFEFF3'];

  // name, gender, skin, hair, hairColor, eyes, glasses, hat, facial, earrings, shirt, hatColor
  const RAW = [
    ['Ava', 'f', 'light', 'long', 'brown', 'blue', 0, '', '', 1, '#F28C6B'],
    ['Leo', 'm', 'medium', 'short', 'black', 'brown', 1, '', '', 0, '#4C8DFF'],
    ['Maya', 'f', 'dark', 'curly', 'black', 'brown', 0, 'beret', '', 1, '#F5B82E', '#C0392B'],
    ['Omar', 'm', 'dark', 'bald', '', 'brown', 0, '', 'both', 0, '#2EC4B6'],
    ['Zoe', 'f', 'light', 'short', 'blonde', 'green', 1, '', '', 0, '#9B6BFF'],
    ['Finn', 'm', 'light', 'curly', 'red', 'green', 0, '', '', 0, '#3BB273'],
    ['Iris', 'f', 'medium', 'long', 'black', 'brown', 1, '', '', 1, '#FF6B8B'],
    ['Kofi', 'm', 'dark', 'short', 'black', 'brown', 0, 'cap', '', 0, '#F28C6B', '#2D5BD0'],
    ['Luna', 'f', 'light', 'long', 'white', 'blue', 1, '', '', 0, '#B38BDB'],
    ['Max', 'm', 'light', 'short', 'brown', 'blue', 0, '', 'beard', 0, '#E5484D'],
    ['Nina', 'f', 'dark', 'long', 'brown', 'green', 0, '', '', 1, '#2EC4B6'],
    ['Ravi', 'm', 'medium', 'short', 'black', 'brown', 0, '', 'mustache', 0, '#F5B82E'],
    ['Ella', 'f', 'light', 'curly', 'red', 'blue', 0, 'beanie', '', 0, '#4C8DFF', '#3BB273'],
    ['Hugo', 'm', 'light', 'bald', '', 'blue', 1, '', 'mustache', 0, '#7A8B99'],
    ['Tara', 'f', 'medium', 'short', 'brown', 'green', 0, 'cap', '', 0, '#3BB273', '#E5484D'],
    ['Sam', 'm', 'medium', 'long', 'blonde', 'blue', 0, 'beanie', '', 0, '#5B6CF0', '#F28C6B'],
    ['Ivy', 'f', 'light', 'long', 'blonde', 'brown', 0, '', '', 1, '#3BB273'],
    ['Raj', 'm', 'dark', 'curly', 'black', 'green', 1, '', '', 0, '#FF6B8B'],
    ['Mei', 'f', 'medium', 'short', 'black', 'brown', 0, 'fedora', '', 1, '#2EC4B6', '#6B4F3A'],
    ['Otto', 'm', 'light', 'short', 'white', 'blue', 0, 'fedora', 'both', 0, '#9B6BFF', '#3B3B47'],
    ['Rosa', 'f', 'dark', 'curly', 'white', 'brown', 1, '', '', 1, '#F5B82E'],
    ['Dev', 'm', 'medium', 'curly', 'brown', 'brown', 0, '', 'beard', 0, '#4C8DFF'],
    ['Amara', 'f', 'dark', 'short', 'black', 'green', 0, 'beanie', '', 0, '#F28C6B', '#9B6BFF'],
    ['Gus', 'm', 'light', 'long', 'brown', 'brown', 0, '', 'mustache', 0, '#3B3B47']
  ];
  const PEOPLE = RAW.map((r, i) => ({
    id: i, name: r[0], g: r[1], skin: r[2], hair: r[3], hairColor: r[4], eyes: r[5],
    glasses: !!r[6], hat: r[7], facial: r[8], earrings: !!r[9], shirt: r[10], hatColor: r[11] || '#555',
    tint: TINTS[i % TINTS.length]
  }));

  /* ---------- Avatar drawing ---------- */
  function avatar(p) {
    const sk = SKIN[p.skin], sh = SKIN_SH[p.skin];
    const hc = HAIRC[p.hairColor] || '#2B2324';
    const fem = p.g === 'f';
    let s = '<svg viewBox="0 0 100 96" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">';
    // back hair
    if (p.hair === 'long') {
      s += fem
        ? `<path d="M23 46 C21 20 36 13 50 13 C64 13 79 20 77 46 L80 84 C70 88 62 85 58 80 L42 80 C38 85 30 88 20 84Z" fill="${hc}"/>`
        : `<path d="M24 46 C22 20 36 14 50 14 C64 14 78 20 76 46 L77 72 C70 75 62 73 58 70 L42 70 C38 73 30 75 23 72Z" fill="${hc}"/>`;
    }
    if (p.hair === 'curly') {
      const n = fem ? 13 : 11, span = fem ? 260 : 220, start = fem ? 220 : 200, rr = fem ? 29 : 27;
      for (let t = 0; t < n; t++) {
        const a = (start - t * span / (n - 1)) * Math.PI / 180;
        s += `<circle cx="${(50 + rr * Math.cos(a)).toFixed(1)}" cy="${(46 - rr * Math.sin(a)).toFixed(1)}" r="${fem ? 11 : 10}" fill="${hc}"/>`;
      }
    }
    // body
    s += `<path d="M12 96 C13 79 29 72 50 72 C71 72 87 79 88 96Z" fill="${p.shirt}"/>`;
    s += `<path d="M42 60 h16 v13 q-8 7 -16 0z" fill="${sh}"/>`;
    s += `<path d="M41 73 Q50 84 59 73" fill="none" stroke="rgba(0,0,0,.18)" stroke-width="2.4" stroke-linecap="round"/>`;
    // ears
    s += `<circle cx="26.5" cy="49" r="6" fill="${sk}"/><circle cx="73.5" cy="49" r="6" fill="${sk}"/><circle cx="26.5" cy="49" r="3" fill="${sh}"/><circle cx="73.5" cy="49" r="3" fill="${sh}"/>`;
    if (p.earrings) s += `<circle cx="26" cy="58" r="3.2" fill="#F5B82E" stroke="#C98E12" stroke-width="1"/><circle cx="74" cy="58" r="3.2" fill="#F5B82E" stroke="#C98E12" stroke-width="1"/>`;
    // head
    s += `<ellipse cx="50" cy="46" rx="24" ry="27" fill="${sk}"/>`;
    // beard
    if (p.facial === 'beard' || p.facial === 'both')
      s += `<path d="M26 47 C25 72 38 79 50 79 C62 79 75 72 74 47 C71 61 64 64 50 64 C36 64 29 61 26 47Z" fill="${hc === HAIRC.white ? '#C9CAD6' : hc}"/>`;
    // front hair
    if (p.hair === 'short') {
      s += fem
        ? `<path d="M25 46 C21 18 40 13 52 14 C68 15 80 24 75 48 C73 36 68 30 61 28 C52 34 38 33 30 30 C28 36 26 40 25 46Z" fill="${hc}"/>`
        : `<path d="M26 43 C24 21 38 15 50 15 C64 15 77 21 74 43 C72 33 66 27 58 27 C50 30 40 27 34 31 C30 34 28 38 26 43Z" fill="${hc}"/>`;
    } else if (p.hair === 'long') {
      s += `<path d="M26 47 C23 20 40 14 52 15 C67 16 78 25 74 47 C70 33 62 26 53 27 C44 32 32 34 26 47Z" fill="${hc}"/>`;
    } else if (p.hair === 'curly') {
      [[33, 27], [41, 21], [50, 19], [59, 21], [67, 27]].forEach(([x, y]) => { s += `<circle cx="${x}" cy="${y}" r="8.5" fill="${hc}"/>`; });
    } else if (p.hair === 'bald') {
      s += `<ellipse cx="41" cy="27" rx="7" ry="3.4" fill="#fff" opacity=".35" transform="rotate(-18 41 27)"/>`;
    }
    // cheeks
    s += `<circle cx="35" cy="57" r="4.2" fill="#FF7A7A" opacity=".22"/><circle cx="65" cy="57" r="4.2" fill="#FF7A7A" opacity=".22"/>`;
    // brows
    const bc = p.hair === 'bald' ? sh : (hc === HAIRC.blonde ? '#C9962A' : hc);
    s += `<path d="M35 38.5 q5.5 -3.5 11 0" stroke="${bc}" stroke-width="2.8" fill="none" stroke-linecap="round"/><path d="M54 38.5 q5.5 -3.5 11 0" stroke="${bc}" stroke-width="2.8" fill="none" stroke-linecap="round"/>`;
    // eyes
    [41, 59].forEach(x => {
      s += `<ellipse cx="${x}" cy="47" rx="5.4" ry="5.8" fill="#fff"/><circle cx="${x + .3}" cy="47.6" r="3.6" fill="${EYEC[p.eyes]}"/><circle cx="${x + .3}" cy="47.6" r="1.8" fill="#151515"/><circle cx="${x + 1.6}" cy="46" r="1.1" fill="#fff"/>`;
      if (fem) s += `<path d="M${x - 5.5} 44.2 l-2 -1.6 M${x + 5.5} 44.2 l2 -1.6" stroke="#151515" stroke-width="1.3" stroke-linecap="round"/>`;
    });
    // nose
    s += `<path d="M48 55 q2 2.2 4 0" stroke="${sh}" stroke-width="2.4" fill="none" stroke-linecap="round"/>`;
    // mouth
    s += fem
      ? `<path d="M43.5 61.5 q6.5 6.5 13 0 q-6.5 2 -13 0z" fill="#D94F68"/>`
      : `<path d="M43.5 61.5 q6.5 5.5 13 0" stroke="#7E3333" stroke-width="2.4" fill="none" stroke-linecap="round"/>`;
    // mustache
    if (p.facial === 'mustache' || p.facial === 'both') {
      const mc = hc === HAIRC.white ? '#B9BACA' : (p.hair === 'bald' ? '#3a2a22' : hc);
      s += `<path d="M39 60.5 C43 55 48 56 50 58.5 C52 56 57 55 61 60.5 C56 59.8 52 60.6 50 60 C48 60.6 44 59.8 39 60.5Z" fill="${mc}"/>`;
    }
    // glasses
    if (p.glasses) s += `<g fill="rgba(255,255,255,.18)" stroke="#2B2B33" stroke-width="2.3"><circle cx="41" cy="47" r="7.8"/><circle cx="59" cy="47" r="7.8"/></g><path d="M48.8 46 q1.2 -1.6 2.4 0 M33.2 45 L27 43 M66.8 45 L73 43" stroke="#2B2B33" stroke-width="2.2" fill="none" stroke-linecap="round"/>`;
    // hats
    const hcol = p.hatColor;
    if (p.hat === 'beanie') {
      s += `<path d="M24 38 C23 14 38 9 50 9 C62 9 77 14 76 38Z" fill="${hcol}"/><rect x="21.5" y="31" width="57" height="10" rx="5" fill="${hcol}" stroke="rgba(0,0,0,.18)" stroke-width="1.5"/><circle cx="50" cy="8" r="5.5" fill="#fff"/>`;
    } else if (p.hat === 'cap') {
      s += `<path d="M25 36 C25 14 38 10 50 10 C62 10 75 14 75 36Z" fill="${hcol}"/><path d="M48 34 C62 31 82 32 90 38 C82 41 62 40 48 38Z" fill="${hcol}" stroke="rgba(0,0,0,.25)" stroke-width="1.5"/><circle cx="50" cy="11" r="2.4" fill="rgba(0,0,0,.25)"/>`;
    } else if (p.hat === 'fedora') {
      s += `<ellipse cx="50" cy="30" rx="35" ry="6.5" fill="${hcol}"/><path d="M31 30 C31 12 40 8 50 11 C60 8 69 12 69 30Z" fill="${hcol}"/><rect x="31" y="23" width="38" height="5" fill="rgba(0,0,0,.35)"/>`;
    } else if (p.hat === 'beret') {
      s += `<ellipse cx="47" cy="22" rx="29" ry="11" fill="${hcol}" transform="rotate(-8 47 22)"/><rect x="45" y="8" width="4" height="6" rx="2" fill="${hcol}"/>`;
    }
    return s + '</svg>';
  }
  const AV = PEOPLE.map(avatar);

  /* ---------- Questions ---------- */
  const CATS = [
    { id: 'gender', label: 'Gender', ic: '👫', qs: [['f', 'Is your person a woman?', p => p.g === 'f'], ['m', 'Is your person a man?', p => p.g === 'm']] },
    { id: 'eyes', label: 'Eye color', ic: '👁️', qs: ['blue', 'green', 'brown'].map(c => [c, `Does your person have ${c} eyes?`, p => p.eyes === c]) },
    { id: 'hair', label: 'Hair', ic: '💇', qs: [['bald', 'Is your person bald?', p => p.hair === 'bald'], ['short', 'Does your person have short hair?', p => p.hair === 'short'], ['long', 'Does your person have long hair?', p => p.hair === 'long'], ['curly', 'Does your person have curly hair?', p => p.hair === 'curly']] },
    { id: 'hairc', label: 'Hair color', ic: '🎨', qs: [['black', 'black'], ['brown', 'brown'], ['blonde', 'blonde'], ['red', 'red'], ['white', 'white or grey']].map(([c, w]) => [c, `Does your person have ${w} hair?`, p => p.hairColor === c]) },
    { id: 'skin', label: 'Skin tone', ic: '✋', qs: ['light', 'medium', 'dark'].map(c => [c, `Does your person have ${c} skin?`, p => p.skin === c]) },
    { id: 'acc', label: 'Accessory', ic: '👓', qs: [['glasses', 'Does your person wear glasses?', p => p.glasses], ['hat', 'Does your person wear a hat?', p => !!p.hat], ['earrings', 'Does your person wear earrings?', p => p.earrings]] },
    { id: 'face', label: 'Facial hair', ic: '🥸', qs: [['beard', 'Does your person have a beard?', p => p.facial === 'beard' || p.facial === 'both'], ['mustache', 'Does your person have a mustache?', p => p.facial === 'mustache' || p.facial === 'both']] }
  ];
  const QUESTIONS = [];
  CATS.forEach(c => c.qs.forEach(q => QUESTIONS.push({ id: c.id + ':' + q[0], cat: c.id, text: q[1], test: q[2] })));
  const QMAP = Object.fromEntries(QUESTIONS.map(q => [q.id, q]));

  /* ---------- State ---------- */
  let S = null;
  let starter = 0;
  const stats = store.get('stats', { wins: 0, losses: 0, streak: 0, best: 0 });
  const getDiff = seg($('#diffSeg'), v => store.set('diff', v));
  G.setSeg($('#diffSeg'), store.get('diff', 'normal'));

  function renderStats() {
    $('#stats').innerHTML = `<div class="stat"><b>${stats.wins}</b><span>Wins</span></div><div class="stat"><b>${stats.streak}</b><span>Streak</span></div><div class="stat"><b>${stats.best}</b><span>Best streak</span></div>`;
  }
  renderStats();

  function newPlayer() { return { secret: null, down: new Set(), asked: {} }; }
  const remaining = pl => PEOPLE.filter(p => !pl.down.has(p.id));
  const isBot = i => S.mode === 'bot' && i === 1;
  const viewer = () => S.mode === 'bot' ? 0 : S.turn;
  const pname = i => S.mode === 'bot' ? (i === 0 ? 'You' : 'Bot') : 'Player ' + (i + 1);

  /* ---------- Board rendering ---------- */
  function cardHTML(p) {
    return `<button class="card" data-id="${p.id}" style="--tint:${p.tint}" aria-label="${p.name}"><div class="inner"><div class="face">${AV[p.id]}<div class="name">${p.name}</div></div><div class="back">?</div></div></button>`;
  }
  function buildBoard(el) { el.innerHTML = PEOPLE.map(cardHTML).join(''); }
  buildBoard($('#board'));
  buildBoard($('#pickBoard'));

  function syncBoard() {
    const pl = S.players[viewer()];
    document.querySelectorAll('#board .card').forEach(c => {
      const id = +c.dataset.id;
      c.classList.toggle('down', pl.down.has(id));
      c.classList.toggle('secret', false);
      c.classList.remove('reveal', 'guessing');
    });
    syncHud();
  }
  function syncHud() {
    const me = viewer(), op = 1 - me;
    $('#mineMini').innerHTML = AV[S.players[me].secret];
    $('#mineLabel').textContent = S.mode === 'bot' ? 'You' : 'P' + (me + 1);
    $('#oppLabel').textContent = S.mode === 'bot' ? '🤖 Bot' : '👤 P' + (op + 1);
    setCount($('#myLeft'), remaining(S.players[me]).length);
    setCount($('#oppLeft'), remaining(S.players[op]).length);
    const left = remaining(S.players[me]).length;
    $('#btnGuess').classList.toggle('hot', left <= 2 && !S.guessMode);
  }
  function setCount(el, n) {
    if (el.textContent !== String(n)) { el.textContent = n; el.classList.remove('bump'); void el.offsetWidth; el.classList.add('bump'); }
  }
  function say(html, bot) {
    const b = $('#bubble');
    $('#bubbleText').innerHTML = html;
    b.classList.toggle('bot', !!bot);
    b.classList.remove('pop'); void b.offsetWidth; b.classList.add('pop');
  }
  function lock(v) { $('#askBar').classList.toggle('locked', v); }

  /* ---------- Category buttons ---------- */
  $('#cats').innerHTML = CATS.map(c => `<button class="cat" data-cat="${c.id}"><span class="ic">${c.ic}</span>${c.label}</button>`).join('');
  $('#cats').addEventListener('click', e => {
    const b = e.target.closest('.cat'); if (!b || !S || S.busy) return;
    sound.play('pop');
    const cat = CATS.find(c => c.id === b.dataset.cat);
    const pl = S.players[S.turn];
    const m = modal(`<h2>${cat.ic} ${cat.label}</h2><p>Pick a question to ask:</p><div class="qlist">${cat.qs.map(q => {
      const id = cat.id + ':' + q[0], a = pl.asked[id];
      return `<button class="qbtn ${a !== undefined ? 'asked' : ''}" data-q="${id}"><span>${q[1]}</span>${a !== undefined ? `<span class="tag ${a ? 'yes' : 'no'}">${a ? 'YES' : 'NO'}</span>` : ''}</button>`;
    }).join('')}</div><div class="actions"><button class="btn secondary" data-close>Cancel</button></div>`);
    m.querySelectorAll('.qbtn').forEach(q => q.addEventListener('click', () => {
      const id = q.dataset.q;
      if (pl.asked[id] !== undefined) { toast('Already asked – the answer was ' + (pl.asked[id] ? 'YES' : 'NO')); sound.play('error'); return; }
      closeModal(m);
      ask(S.turn, id);
    }));
  });

  /* ---------- Game flow ---------- */
  async function ask(i, qid) {
    S.busy = true; lock(true);
    const q = QMAP[qid];
    const target = PEOPLE[S.players[1 - i].secret];
    const ans = q.test(target);
    const pl = S.players[i];
    pl.asked[qid] = ans;
    const who = isBot(i) ? '🤖 ' : (S.mode === 'pvp' ? `P${i + 1}: ` : '');
    say(`${who}${q.text}`, isBot(i));
    sound.play('select');
    await sleep(isBot(i) ? 1100 : 650);
    say(`${who}${q.text} <span class="ans ${ans ? 'yes' : 'no'}">${ans ? 'YES' : 'NO'}</span>`, isBot(i));
    sound.play(ans ? 'good' : 'mark');
    await sleep(500);
    // eliminate
    const toFlip = remaining(pl).filter(p => q.test(p) !== ans);
    toFlip.forEach(p => pl.down.add(p.id));
    if (viewer() === i) {
      for (const p of toFlip) {
        const c = document.querySelector(`#board .card[data-id="${p.id}"]`);
        c.classList.add('down'); sound.play('flip');
        await sleep(70);
      }
    }
    syncHud();
    await sleep(700);
    endTurn();
  }

  async function endTurn() {
    if (S.over) return;
    S.turn = 1 - S.turn;
    if (S.mode === 'bot') {
      if (S.turn === 1) botTurn();
      else startHumanTurn();
    } else {
      const prev = 1 - S.turn;
      await sleep(400);
      await passScreen(`Player ${S.turn + 1}'s turn`, `Player ${prev + 1} has ${remaining(S.players[prev]).length} faces left. Hand the device over – no peeking!`, `I'm Player ${S.turn + 1}`);
      syncBoard();
      startHumanTurn();
    }
  }

  function startHumanTurn() {
    S.busy = false; lock(false);
    const left = remaining(S.players[viewer()]).length;
    if (left === 1) say(`Only one face left – make your guess! 🎯`);
    else say(S.mode === 'bot' ? 'Your turn! Ask a question or guess.' : `Player ${S.turn + 1}: ask a question or guess.`);
    syncHud();
  }

  /* ---------- Bot ---------- */
  function bestQuestions(pl) {
    const rem = remaining(pl);
    const scored = QUESTIONS.filter(q => pl.asked[q.id] === undefined).map(q => {
      const yes = rem.filter(q.test).length;
      return { q, split: Math.min(yes, rem.length - yes) };
    }).filter(x => x.split > 0);
    scored.sort((a, b) => b.split - a.split);
    return scored;
  }
  async function botTurn() {
    S.busy = true; lock(true);
    say('🤖 Hmm, let me think…', true);
    await sleep(900);
    const pl = S.players[1];
    const rem = remaining(pl);
    const diff = S.diff;
    const shouldGuess = rem.length === 1 || (diff === 'easy' && rem.length === 2 && Math.random() < .5) || (diff === 'normal' && rem.length === 2 && Math.random() < .25);
    const opts = bestQuestions(pl);
    if (shouldGuess || !opts.length) {
      const g = pick(rem);
      say(`🤖 Is your person… <b>${g.name}</b>?`, true);
      sound.play('select');
      await sleep(1400);
      finish(g.id === S.players[0].secret ? 1 : 0, 1, g.id);
      return;
    }
    let choice;
    if (diff === 'hard') choice = opts.filter(o => o.split === opts[0].split);
    else if (diff === 'normal') choice = Math.random() < .75 ? opts.slice(0, 3) : opts;
    else choice = opts;
    ask(1, pick(choice).q.id);
  }

  /* ---------- Guessing ---------- */
  $('#btnGuess').addEventListener('click', () => {
    if (!S || S.busy) return;
    S.guessMode = !S.guessMode;
    sound.play('pop');
    setGuessMode();
  });
  function setGuessMode() {
    const g = S.guessMode;
    $('#btnGuess').textContent = g ? '✖ Cancel guess' : '🎯 Make a guess';
    $('#btnGuess').classList.toggle('cancel', g);
    $('#cats').style.opacity = g ? .35 : '';
    $('#cats').style.pointerEvents = g ? 'none' : '';
    document.querySelectorAll('#board .card').forEach(c => c.classList.toggle('guessing', g));
    if (g) say('Tap the face you think it is!'); else startHumanTurn();
    syncHud();
  }

  $('#board').addEventListener('click', e => {
    const c = e.target.closest('.card'); if (!c || !S || S.busy) return;
    const id = +c.dataset.id;
    const pl = S.players[viewer()];
    if (S.guessMode) {
      if (pl.down.has(id)) { toast('That face is flipped down'); return; }
      const p = PEOPLE[id];
      sound.play('pop');
      const m = modal(`<div class="reveal-face" style="--tint:${p.tint}">${AV[id]}<div class="name">${p.name}</div></div><h2>Guess ${p.name}?</h2><p>A wrong guess loses the game!</p><div class="actions"><button class="btn" id="cg">Yes, it's ${p.name}!</button><button class="btn secondary" data-close>Not sure</button></div>`);
      m.querySelector('#cg').addEventListener('click', () => {
        closeModal(m);
        S.guessMode = false; setGuessMode();
        finish(id === S.players[1 - S.turn].secret ? S.turn : 1 - S.turn, S.turn, id);
      });
      return;
    }
    // manual flip
    if (pl.down.has(id)) pl.down.delete(id); else pl.down.add(id);
    c.classList.toggle('down', pl.down.has(id));
    sound.play('flip');
    syncHud();
  });

  $('#mySecret').addEventListener('click', () => {
    if (!S) return;
    const p = PEOPLE[S.players[viewer()].secret];
    sound.play('pop');
    modal(`<p>Your secret person</p><div class="reveal-face" style="--tint:${p.tint}">${AV[p.id]}<div class="name">${p.name}</div></div><div class="actions"><button class="btn" data-close>Hide</button></div>`);
  });

  function finish(winner, guesser, guessedId) {
    S.over = true; S.busy = true; lock(true);
    const s0 = PEOPLE[S.players[0].secret], s1 = PEOPLE[S.players[1].secret];
    const right = winner === guesser;
    let title, emoji, sub;
    if (S.mode === 'bot') {
      if (winner === 0) {
        stats.wins++; stats.streak++; stats.best = Math.max(stats.best, stats.streak);
        title = 'You got it!'; emoji = '🏆';
        sub = right ? `It was ${s1.name}! Nice detective work.` : `The bot guessed ${PEOPLE[guessedId].name} – wrong! You win.`;
      } else {
        stats.losses++; stats.streak = 0;
        title = right ? 'The bot found you!' : 'Wrong guess!'; emoji = right ? '🤖' : '😵';
        sub = right ? `It guessed ${s0.name}.` : `It wasn't ${PEOPLE[guessedId].name} – the bot had ${s1.name}.`;
      }
      store.set('stats', stats); renderStats();
    } else {
      title = `Player ${winner + 1} wins!`; emoji = '🏆';
      sub = right ? `Player ${guesser + 1} correctly guessed ${PEOPLE[guessedId].name}.` : `Player ${guesser + 1} guessed ${PEOPLE[guessedId].name} – wrong!`;
    }
    const youWon = S.mode === 'pvp' || winner === 0;
    sound.play(youWon ? 'win' : 'lose');
    if (youWon) { confetti(); vibrate([40, 40, 80]); } else vibrate(200);
    // highlight secret on board
    const oppSecret = S.players[1 - viewer()].secret;
    const c = document.querySelector(`#board .card[data-id="${oppSecret}"]`);
    if (c) { c.classList.remove('down'); c.classList.add('reveal'); }
    const face = (p, lbl) => `<div><small>${lbl}</small><div class="reveal-face" style="--tint:${p.tint}">${AV[p.id]}<div class="name">${p.name}</div></div></div>`;
    setTimeout(() => {
      const m = modal(`<div class="big-emoji">${emoji}</div><h2>${title}</h2><p>${sub}</p><div class="reveal-row">${face(s0, S.mode === 'bot' ? 'Yours' : 'P1')}${face(s1, S.mode === 'bot' ? "Bot's" : 'P2')}</div>${S.mode === 'bot' ? `<p>🔥 Win streak: <b>${stats.streak}</b></p>` : ''}<div class="actions"><button class="btn" id="again">Play again</button><button class="btn secondary" id="tomenu">Menu</button></div>`, { dismissable: false });
      m.querySelector('#again').onclick = () => { closeModal(m); start(S.mode); };
      m.querySelector('#tomenu').onclick = () => { closeModal(m); S = null; show('menu'); };
    }, 900);
  }

  /* ---------- Setup ---------- */
  function pickSecret(title) {
    return new Promise(res => {
      $('#pickTitle').textContent = title;
      document.querySelectorAll('#pickBoard .card').forEach(c => c.classList.remove('down', 'secret'));
      show('pick');
      const done = id => {
        $('#pickBoard').onclick = null; $('#btnRandom').onclick = null;
        const c = document.querySelector(`#pickBoard .card[data-id="${id}"]`);
        c.classList.add('secret'); sound.play('success');
        setTimeout(() => res(id), 650);
      };
      $('#pickBoard').onclick = e => { const c = e.target.closest('.card'); if (c) done(+c.dataset.id); };
      $('#btnRandom').onclick = () => done(Math.floor(Math.random() * PEOPLE.length));
    });
  }

  async function start(mode) {
    S = { mode, diff: getDiff(), players: [newPlayer(), newPlayer()], turn: 0, busy: true, over: false, guessMode: false };
    $('#btnGuess').textContent = '🎯 Make a guess';
    $('#btnGuess').classList.remove('cancel');
    $('#cats').style.opacity = ''; $('#cats').style.pointerEvents = '';
    if (mode === 'bot') {
      S.players[0].secret = await pickSecret('Choose your secret person');
      S.players[1].secret = Math.floor(Math.random() * PEOPLE.length);
      S.turn = starter; starter = 1 - starter;
      show('game'); syncBoard();
      if (S.turn === 1) { toast('🤖 Bot goes first'); botTurn(); } else startHumanTurn();
    } else {
      await passScreen('Player 1', 'Pick your secret person. Player 2, look away!', "I'm Player 1");
      S.players[0].secret = await pickSecret('Player 1: choose your secret person');
      await passScreen('Player 2', 'Pick your secret person. Player 1, look away!', "I'm Player 2");
      S.players[1].secret = await pickSecret('Player 2: choose your secret person');
      S.turn = starter; starter = 1 - starter;
      await passScreen(`Player ${S.turn + 1} starts`, 'Ask a question or make a guess.', "Let's go!");
      show('game'); syncBoard(); startHumanTurn();
    }
  }

  $('#btnBot').addEventListener('click', () => { sound.play('pop'); start('bot'); });
  $('#btnPvp').addEventListener('click', () => { sound.play('pop'); start('pvp'); });
  $('#btnHome').addEventListener('click', () => {
    sound.play('tap');
    if (S && !S.over && $('#game').classList.contains('active')) {
      const m = modal('<h2>Leave game?</h2><p>Your current game will be lost.</p><div class="actions"><button class="btn" id="lv">Leave</button><button class="btn secondary" data-close>Keep playing</button></div>');
      m.querySelector('#lv').onclick = () => { closeModal(m); S = null; show('menu'); };
    } else { S = null; show('menu'); }
  });
})();
