// Petdoku puzzle generator (shared by game + node test)
function makeRng(seed){let a=seed>>>0;return function(){a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
function countSolutions(n,reg,limit,out){
  let count=0;const usedC=new Array(n).fill(false),usedR=new Array(n).fill(false),pos=new Array(n);
  (function rec(r){
    if(count>=limit)return;
    if(r===n){count++;if(out)out.push(pos.slice());return;}
    for(let c=0;c<n;c++){
      if(usedC[c])continue;const g=reg[r*n+c];if(usedR[g])continue;
      if(r>0&&Math.abs(pos[r-1]-c)<=1)continue;
      usedC[c]=usedR[g]=true;pos[r]=c;rec(r+1);usedC[c]=usedR[g]=false;
      if(count>=limit)return;
    }
  })(0);
  return count;
}
function generatePuzzle(n,seed){
  const rnd=makeRng(seed);
  for(let attempt=0;attempt<4000;attempt++){
    // queens
    const q=new Array(n);const used=new Array(n).fill(false);
    const ok=(function rec(r){if(r===n)return true;const cols=[...Array(n).keys()].sort(()=>rnd()-.5);
      for(const c of cols){if(used[c]||(r>0&&Math.abs(q[r-1]-c)<=1))continue;used[c]=true;q[r]=c;if(rec(r+1))return true;used[c]=false}return false})(0);
    if(!ok)continue;
    const reg=new Array(n*n).fill(-1);
    for(let r=0;r<n;r++)reg[r*n+q[r]]=r;
    // growth weights: some regions greedy, some tiny
    const w=[];for(let i=0;i<n;i++)w.push(Math.pow(rnd(),2)*4+0.15);
    let left=n*n-n;
    while(left>0){
      // choose region by weight among those with frontier
      const fr=[];
      for(let i=0;i<n*n;i++){if(reg[i]!==-1)continue;const r=(i/n)|0,c=i%n;
        const nb=[];if(r>0&&reg[i-n]>=0)nb.push(reg[i-n]);if(r<n-1&&reg[i+n]>=0)nb.push(reg[i+n]);if(c>0&&reg[i-1]>=0)nb.push(reg[i-1]);if(c<n-1&&reg[i+1]>=0)nb.push(reg[i+1]);
        for(const g of nb)fr.push([i,g]);}
      let tot=0;for(const [,g] of fr)tot+=w[g];let x=rnd()*tot,chosen=fr[0];
      for(const f of fr){x-=w[f[1]];if(x<=0){chosen=f;break}}
      reg[chosen[0]]=chosen[1];left--;
    }
    if(countSolutions(n,reg,2)===1){
      // relabel regions in reading order for nicer colors
      return {n,regions:reg,solution:q,attempts:attempt+1};
    }
  }
  return null;
}

/* ===== Petdoku game ===== */
(function () {
  'use strict';
  const { $, store, sound, show, modal, closeModal, toast, confetti, sleep, vibrate, fmtTime, daySeed, todayKey } = G;
  const COLORS = ['#c86bb4', '#d4b630', '#52b0da', '#db7068', '#5bb56a', '#a388d6', '#6c8fd8', '#f29a4a', '#4fc1b0'];

  /* ---------- Pets ---------- */
  const PETS = [
    { id: 'cat', name: 'Kitty', need: 0, svg: '<svg viewBox="0 0 100 100"><path d="M16 40 L22 8 L44 26Z M84 40 L78 8 L56 26Z" fill="#3b3b47"/><path d="M22 16 L25 32 L36 26Z M78 16 L75 32 L64 26Z" fill="#f4a3b4"/><ellipse cx="50" cy="56" rx="38" ry="33" fill="#fff" stroke="#3b3b47" stroke-width="3"/><path d="M13 50 C16 24 40 20 50 32 C60 20 84 24 87 50 C76 40 62 40 50 46 C38 40 24 40 13 50Z" fill="#3b3b47"/><ellipse cx="36" cy="55" rx="8" ry="9" fill="#3b3b47"/><ellipse cx="64" cy="55" rx="8" ry="9" fill="#3b3b47"/><circle cx="38.5" cy="52" r="3" fill="#fff"/><circle cx="66.5" cy="52" r="3" fill="#fff"/><path d="M45 66 h10 l-5 5z" fill="#f08aa0"/><path d="M50 71 v3 M43 76 q7 4 14 0" stroke="#3b3b47" stroke-width="2.4" fill="none" stroke-linecap="round"/><path d="M8 64 L30 67 M8 74 L30 72 M92 64 L70 67 M92 74 L70 72" stroke="#9a9aa5" stroke-width="1.6"/></svg>' },
    { id: 'dog', name: 'Puppy', need: 10, svg: '<svg viewBox="0 0 100 100"><ellipse cx="50" cy="56" rx="34" ry="34" fill="#d9a066"/><path d="M18 30 C4 34 4 66 14 74 C22 70 24 52 26 40Z M82 30 C96 34 96 66 86 74 C78 70 76 52 74 40Z" fill="#8a5a3c"/><ellipse cx="50" cy="72" rx="20" ry="16" fill="#f6e2c8"/><ellipse cx="62" cy="40" rx="11" ry="10" fill="#b77b4a"/><circle cx="38" cy="52" r="6" fill="#2b2324"/><circle cx="62" cy="52" r="6" fill="#2b2324"/><circle cx="40" cy="50" r="2" fill="#fff"/><circle cx="64" cy="50" r="2" fill="#fff"/><ellipse cx="50" cy="66" rx="7" ry="5" fill="#2b2324"/><path d="M50 71 v4 M43 77 q7 5 14 0" stroke="#2b2324" stroke-width="2.4" fill="none" stroke-linecap="round"/><path d="M46 80 q4 8 8 0z" fill="#f08aa0"/></svg>' },
    { id: 'bunny', name: 'Bunny', need: 25, svg: '<svg viewBox="0 0 100 100"><ellipse cx="36" cy="24" rx="9" ry="24" fill="#f3f0f5" stroke="#cfc6d6" stroke-width="2"/><ellipse cx="64" cy="24" rx="9" ry="24" fill="#f3f0f5" stroke="#cfc6d6" stroke-width="2"/><ellipse cx="36" cy="26" rx="4.5" ry="17" fill="#f4a3b4"/><ellipse cx="64" cy="26" rx="4.5" ry="17" fill="#f4a3b4"/><ellipse cx="50" cy="62" rx="32" ry="30" fill="#f8f6fa" stroke="#cfc6d6" stroke-width="2"/><circle cx="39" cy="59" r="5.5" fill="#2b2324"/><circle cx="61" cy="59" r="5.5" fill="#2b2324"/><circle cx="41" cy="57" r="1.8" fill="#fff"/><circle cx="63" cy="57" r="1.8" fill="#fff"/><circle cx="30" cy="70" r="5" fill="#f4a3b4" opacity=".6"/><circle cx="70" cy="70" r="5" fill="#f4a3b4" opacity=".6"/><path d="M46 68 h8 l-4 4z" fill="#f08aa0"/><path d="M50 72 v3 M44 77 q6 3 12 0" stroke="#2b2324" stroke-width="2.2" fill="none" stroke-linecap="round"/></svg>' },
    { id: 'panda', name: 'Panda', need: 45, svg: '<svg viewBox="0 0 100 100"><circle cx="22" cy="28" r="13" fill="#2b2324"/><circle cx="78" cy="28" r="13" fill="#2b2324"/><ellipse cx="50" cy="56" rx="38" ry="34" fill="#fff" stroke="#2b2324" stroke-width="3"/><ellipse cx="35" cy="54" rx="10" ry="13" fill="#2b2324" transform="rotate(25 35 54)"/><ellipse cx="65" cy="54" rx="10" ry="13" fill="#2b2324" transform="rotate(-25 65 54)"/><circle cx="37" cy="52" r="4" fill="#fff"/><circle cx="63" cy="52" r="4" fill="#fff"/><circle cx="37.5" cy="52.5" r="2" fill="#2b2324"/><circle cx="62.5" cy="52.5" r="2" fill="#2b2324"/><ellipse cx="50" cy="68" rx="6" ry="4" fill="#2b2324"/><path d="M50 72 v3 M44 77 q6 3 12 0" stroke="#2b2324" stroke-width="2.4" fill="none" stroke-linecap="round"/></svg>' },
    { id: 'fox', name: 'Foxy', need: 70, svg: '<svg viewBox="0 0 100 100"><path d="M12 44 L18 6 L44 28Z M88 44 L82 6 L56 28Z" fill="#e8762c"/><path d="M19 16 L22 34 L34 28Z M81 16 L78 34 L66 28Z" fill="#2b2324"/><path d="M10 46 C12 24 34 20 50 26 C66 20 88 24 90 46 C90 70 66 90 50 92 C34 90 10 70 10 46Z" fill="#f08a3c"/><path d="M10 48 C22 52 36 62 50 92 C30 90 12 72 10 48Z M90 48 C78 52 64 62 50 92 C70 90 88 72 90 48Z" fill="#fff"/><ellipse cx="36" cy="54" rx="5" ry="6.5" fill="#2b2324"/><ellipse cx="64" cy="54" rx="5" ry="6.5" fill="#2b2324"/><circle cx="37.5" cy="52" r="1.8" fill="#fff"/><circle cx="65.5" cy="52" r="1.8" fill="#fff"/><ellipse cx="50" cy="78" rx="6" ry="4.5" fill="#2b2324"/></svg>' }
  ];
  const XSVG = '<svg class="x" viewBox="0 0 40 40"><path d="M8 8 L32 32 M32 8 L8 32"/></svg>';

  /* ---------- Progress ---------- */
  const prog = store.get('progress', { level: 1, stars: {}, hints: 3, pet: 'cat', autoX: true, daily: {}, dailyStreak: 0, lastDaily: '' });
  const save = () => store.set('progress', prog);
  const totalStars = () => Object.values(prog.stars).reduce((a, b) => a + b, 0);
  const petSvg = () => (PETS.find(p => p.id === prog.pet) || PETS[0]).svg;

  function sizeFor(level) { return level <= 3 ? 5 : level <= 8 ? 6 : level <= 16 ? 7 : level <= 30 ? 8 : 9; }
  function diffFor(level) { return level <= 3 ? ['EASY', ''] : level <= 8 ? ['MEDIUM', 'medium'] : level <= 16 ? ['HARD', 'hard'] : level <= 30 ? ['VERY HARD', 'hard'] : ['ULTRA HARD', 'ultra']; }

  function renderMenu() {
    $('#contLabel').textContent = 'Play Level ' + prog.level;
    $('#dailyBadge').textContent = prog.daily[todayKey()] ? '✅' : '✨ new';
    $('#stats').innerHTML = `<div class="stat"><b>${prog.level - 1}</b><span>Solved</span></div><div class="stat"><b>⭐ ${totalStars()}</b><span>Stars</span></div><div class="stat"><b>🔥 ${prog.dailyStreak}</b><span>Daily streak</span></div>`;
  }
  renderMenu();

  /* ---------- Game state ---------- */
  let S = null, timerId = null;
  // cell state: 0 empty, 1 x, 2 pet
  function startLevel(level, daily) {
    const n = daily ? 8 : sizeFor(level);
    const seed = daily ? daySeed() * 31 + 7 : level * 7919 + 12345;
    const pz = generatePuzzle(n, seed);
    // relabel region ids by first appearance so colors are spread
    const map = {}; let k = 0;
    pz.regions.forEach(r => { if (!(r in map)) map[r] = k++; });
    const regions = pz.regions.map(r => map[r]);
    const solution = pz.solution; // row -> col
    S = { level, daily, n, regions, solution, cells: new Array(n * n).fill(0), bad: new Set(), hearts: 3, undo: [], time: 0, over: false, solRegion: null };
    const [lbl, cls] = daily ? ['DAILY', 'daily'] : diffFor(level);
    $('#diffChip').textContent = lbl; $('#diffChip').className = 'diff-chip ' + cls;
    $('#lvlTitle').textContent = daily ? 'Daily ' + todayKey().slice(5) : 'Level ' + level;
    buildGrid(); syncAll();
    clearInterval(timerId);
    timerId = setInterval(() => { if (!S.over && document.visibilityState === 'visible' && $('#game').classList.contains('active')) { S.time++; $('#timer').textContent = fmtTime(S.time); } }, 1000);
    $('#timer').textContent = '0:00';
    show('game');
  }

  function buildGrid() {
    const g = $('#grid'); const n = S.n;
    g.style.gridTemplateColumns = `repeat(${n}, 1fr)`;
    g.style.gap = n >= 9 ? '3px' : '4px';
    g.classList.remove('win');
    let h = '';
    for (let i = 0; i < n * n; i++) h += `<div class="cell" data-i="${i}" style="--c:${COLORS[S.regions[i] % COLORS.length]};--i:${i}">${XSVG}<div class="pet">${petSvg()}</div></div>`;
    g.innerHTML = h;
  }
  function syncCell(i) {
    const el = $('#grid').children[i];
    el.classList.toggle('x', S.cells[i] === 1);
    el.classList.toggle('pet', S.cells[i] === 2);
    el.classList.toggle('badx', S.bad.has(i));
  }
  function syncAll() {
    for (let i = 0; i < S.n * S.n; i++) syncCell(i);
    const pets = S.cells.filter(c => c === 2).length;
    $('#petCount').textContent = pets + '/' + S.n;
    $('#petCount').classList.toggle('full', pets === S.n);
    $('#petMini').innerHTML = petSvg();
    $('#hearts').innerHTML = [0, 1, 2].map(i => `<span class="h ${i >= S.hearts ? 'lost' : ''}">❤️</span>`).join('');
    $('#hintCount').textContent = prog.hints;
    $('#autoXLabel').textContent = prog.autoX ? 'Auto-X on' : 'Auto-X off';
    $('#btnAutoX').classList.toggle('off', !prog.autoX);
  }

  const isSolutionCell = i => S.solution[(i / S.n) | 0] === i % S.n;

  function snapshot() { S.undo.push({ cells: S.cells.slice(), bad: new Set(S.bad) }); if (S.undo.length > 200) S.undo.shift(); }

  function setCell(i, v, record) {
    if (S.over || S.bad.has(i)) return false;
    if (S.cells[i] === 2) return false; // placed pets are locked in (they're verified correct)
    if (v === 2) return placePet(i, record);
    if (record) snapshot();
    S.cells[i] = v; syncCell(i);
    sound.play(v === 1 ? 'mark' : 'erase');
    return true;
  }

  function placePet(i, record) {
    if (!isSolutionCell(i)) {
      // wrong!
      if (record) snapshot();
      S.hearts--; S.bad.add(i); S.cells[i] = 1;
      syncAll();
      const hs = $('#hearts').children[S.hearts]; if (hs) hs.classList.add('break');
      sound.play('error'); vibrate(120);
      toast(whyWrong(i));
      if (S.hearts <= 0) lose();
      return false;
    }
    if (record) snapshot();
    S.cells[i] = 2;
    sound.play('pop'); vibrate(15);
    if (prog.autoX) autoX(i);
    syncAll();
    if (S.cells.filter(c => c === 2).length === S.n) win();
    return true;
  }

  function whyWrong(i) {
    const n = S.n, r = (i / n) | 0, c = i % n;
    for (let j = 0; j < n * n; j++) {
      if (S.cells[j] !== 2) continue;
      const rr = (j / n) | 0, cc = j % n;
      if (rr === r) return 'This row already has a pet!';
      if (cc === c) return 'This column already has a pet!';
      if (S.regions[j] === S.regions[i]) return 'This color already has a pet!';
      if (Math.abs(rr - r) <= 1 && Math.abs(cc - c) <= 1) return 'Pets can\'t touch each other!';
    }
    return 'Oops! No pet can go here. 💔';
  }

  function autoX(i) {
    const n = S.n, r = (i / n) | 0, c = i % n;
    for (let j = 0; j < n * n; j++) {
      if (j === i || S.cells[j] !== 0) continue;
      const rr = (j / n) | 0, cc = j % n;
      if (rr === r || cc === c || S.regions[j] === S.regions[i] || (Math.abs(rr - r) <= 1 && Math.abs(cc - c) <= 1)) S.cells[j] = 1;
    }
  }

  /* ---------- Input: tap cycles, drag marks X ---------- */
  let drag = null;
  const grid = $('#grid');
  function cellFromPoint(x, y) { const el = document.elementFromPoint(x, y); const c = el && el.closest('.cell'); return c && grid.contains(c) ? +c.dataset.i : -1; }
  grid.addEventListener('pointerdown', e => {
    if (!S || S.over) return;
    const i = cellFromPoint(e.clientX, e.clientY); if (i < 0) return;
    e.preventDefault();
    drag = { start: i, moved: false, mode: S.cells[i] === 0 ? 1 : (S.cells[i] === 1 ? 0 : -1), visited: new Set([i]) };
  });
  window.addEventListener('pointermove', e => {
    if (!drag || drag.mode < 0) return;
    const i = cellFromPoint(e.clientX, e.clientY);
    if (i < 0 || drag.visited.has(i)) return;
    if (!drag.moved) { drag.moved = true; snapshot(); setCell(drag.start, drag.mode, false); }
    drag.visited.add(i);
    if (S.cells[i] !== 2 && !S.bad.has(i) && S.cells[i] !== drag.mode) { S.cells[i] = drag.mode; syncCell(i); sound.play('tick'); }
  });
  window.addEventListener('pointerup', () => {
    if (!drag) return;
    const d = drag; drag = null;
    if (d.moved) return;
    const i = d.start, v = S.cells[i];
    if (v === 2) { sound.play('tap'); return; }
    setCell(i, v === 0 ? 1 : 2, true);
  });

  /* ---------- Tools ---------- */
  $('#btnUndo').onclick = () => {
    if (!S || S.over) return;
    const u = S.undo.pop(); if (!u) { toast('Nothing to undo'); return; }
    // keep wrong-move markers (hearts aren't refunded)
    S.cells = u.cells; S.bad.forEach(b => { if (!u.bad.has(b)) S.cells[b] = 1; });
    syncAll(); sound.play('whoosh');
  };
  $('#btnAutoX').onclick = () => { prog.autoX = !prog.autoX; save(); syncAll(); sound.play('tap'); toast(prog.autoX ? 'Auto-X on: pets cross out blocked squares' : 'Auto-X off'); };
  $('#btnRestart').onclick = () => {
    if (!S) return;
    const m = modal('<h2>Restart level?</h2><p>Your hearts will be refilled.</p><div class="actions"><button class="btn" id="rs">Restart</button><button class="btn secondary" data-close>Cancel</button></div>');
    m.querySelector('#rs').onclick = () => { closeModal(m); startLevel(S.level, S.daily); sound.play('whoosh'); };
  };
  $('#btnHint').onclick = () => {
    if (!S || S.over) return;
    if (prog.hints <= 0) { toast('No hints left – solve levels to earn more 💡'); sound.play('error'); return; }
    // find a row with no pet; prefer the one whose solution region is smallest
    const n = S.n; let best = -1, bestSize = 99;
    for (let r = 0; r < n; r++) {
      const i = r * n + S.solution[r];
      if (S.cells[i] === 2) continue;
      const size = S.regions.filter(x => x === S.regions[i]).length;
      if (size < bestSize) { bestSize = size; best = i; }
    }
    if (best < 0) return;
    prog.hints--; save();
    snapshot();
    S.cells[best] = 0;
    placePet(best, false);
    const el = grid.children[best]; el.classList.add('hinted'); setTimeout(() => el.classList.remove('hinted'), 3000);
    sound.play('coin');
  };

  /* ---------- End states ---------- */
  function win() {
    S.over = true;
    const stars = S.hearts;
    grid.classList.add('win');
    sound.play('win'); confetti(); vibrate([30, 40, 30, 40, 90]);
    let extra = '';
    const before = totalStars();
    if (S.daily) {
      const k = todayKey();
      if (!prog.daily[k]) {
        const y = new Date(); y.setDate(y.getDate() - 1);
        const yk = y.getFullYear() + '-' + String(y.getMonth() + 1).padStart(2, '0') + '-' + String(y.getDate()).padStart(2, '0');
        prog.dailyStreak = prog.lastDaily === yk ? prog.dailyStreak + 1 : 1;
        prog.lastDaily = k; prog.daily[k] = stars; prog.hints = Math.min(9, prog.hints + 2);
        extra = `<p>🔥 Daily streak: <b>${prog.dailyStreak}</b> · +2 💡</p>`;
      }
    } else {
      const old = prog.stars[S.level] || 0;
      prog.stars[S.level] = Math.max(old, stars);
      if (S.level >= prog.level) { prog.level = S.level + 1; if (S.level % 2 === 0) { prog.hints = Math.min(9, prog.hints + 1); extra = '<p>+1 hint 💡</p>'; } }
    }
    const unlocked = PETS.find(p => p.need > before && p.need <= totalStars());
    if (unlocked) extra += `<p>🎉 New pet unlocked: <b>${unlocked.name}</b>!</p>`;
    save(); renderMenu();
    setTimeout(() => {
      const m = modal(`<div class="big-emoji">${['😅', '😊', '😃', '🤩'][stars]}</div><h2>${['Phew!', 'Solved!', 'Great job!', 'Purr-fect!'][stars]}</h2><div class="stars">${[0, 1, 2].map(i => `<span class="${i < stars ? '' : 'off'}">⭐</span>`).join('')}</div><p>Time: <b>${fmtTime(S.time)}</b></p>${extra}<div class="actions">${S.daily ? '' : `<button class="btn" id="nx">Next level ▶</button>`}<button class="btn secondary" id="mn">Menu</button></div>`, { dismissable: false });
      const nx = m.querySelector('#nx'); if (nx) nx.onclick = () => { closeModal(m); startLevel(S.level + 1); };
      m.querySelector('#mn').onclick = () => { closeModal(m); show('menu'); };
    }, 1100);
  }
  function lose() {
    S.over = true;
    sound.play('lose');
    setTimeout(() => {
      const m = modal(`<div class="big-emoji">😿</div><h2>Out of hearts</h2><p>The pets need a little more thinking. Try again – you've got this!</p><div class="actions"><button class="btn" id="rt">Try again</button><button class="btn secondary" id="mn">Menu</button></div>`, { dismissable: false });
      m.querySelector('#rt').onclick = () => { closeModal(m); startLevel(S.level, S.daily); };
      m.querySelector('#mn').onclick = () => { closeModal(m); show('menu'); };
    }, 700);
  }

  /* ---------- Menu buttons ---------- */
  $('#btnContinue').onclick = () => { sound.play('pop'); startLevel(prog.level); };
  $('#btnDaily').onclick = () => {
    sound.play('pop');
    if (prog.daily[todayKey()]) toast('Already solved today – replaying for fun!');
    startLevel(0, true);
  };
  $('#btnLevels').onclick = () => {
    sound.play('pop');
    const max = Math.max(prog.level + 4, 30);
    let h = '';
    for (let l = 1; l <= max; l++) {
      const st = prog.stars[l] || 0, locked = l > prog.level;
      h += `<button class="lvl ${locked ? 'locked' : ''} ${l === prog.level ? 'current' : ''}" data-l="${l}" ${locked ? 'aria-disabled="true"' : ''}>${locked ? '🔒' : l}<small>${'★'.repeat(st)}</small></button>`;
    }
    $('#levelGrid').innerHTML = h;
    show('levels');
  };
  $('#levelGrid').onclick = e => {
    const b = e.target.closest('.lvl'); if (!b) return;
    const l = +b.dataset.l;
    if (l > prog.level) { toast('Solve level ' + prog.level + ' first 🔒'); sound.play('error'); return; }
    sound.play('pop'); startLevel(l);
  };
  $('#btnPets').onclick = () => {
    sound.play('pop');
    const ts = totalStars();
    const m = modal(`<h2>My Pets</h2><p>You have ⭐ ${ts} stars</p><div class="pets-grid">${PETS.map(p => `<button class="pet-opt ${p.id === prog.pet ? 'sel' : ''} ${ts < p.need ? 'locked' : ''}" data-p="${p.id}">${p.svg}${ts < p.need ? '⭐ ' + p.need : p.name}</button>`).join('')}</div><div class="actions"><button class="btn" data-close>Done</button></div>`);
    m.querySelectorAll('.pet-opt').forEach(b => b.onclick = () => {
      const p = PETS.find(x => x.id === b.dataset.p);
      if (ts < p.need) { toast(`Collect ${p.need} ⭐ to unlock ${p.name}`); sound.play('error'); return; }
      prog.pet = p.id; save(); sound.play('success');
      m.querySelectorAll('.pet-opt').forEach(x => x.classList.toggle('sel', x === b));
    });
  };
  $('#btnHome').onclick = () => { sound.play('tap'); renderMenu(); show('menu'); };
})();
