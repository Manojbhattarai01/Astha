/* Chess rules + AI engine. Usable on the page and inside a Web Worker. */
function ChessEngine() {
  'use strict';
  const VAL = { p: 100, n: 320, b: 330, r: 500, q: 900, k: 0 };
  // piece-square tables (white's view, index 0 = a8)
  const PST = {
    p: [0,0,0,0,0,0,0,0, 50,50,50,50,50,50,50,50, 10,10,20,30,30,20,10,10, 5,5,10,25,25,10,5,5, 0,0,0,20,20,0,0,0, 5,-5,-10,0,0,-10,-5,5, 5,10,10,-20,-20,10,10,5, 0,0,0,0,0,0,0,0],
    n: [-50,-40,-30,-30,-30,-30,-40,-50, -40,-20,0,0,0,0,-20,-40, -30,0,10,15,15,10,0,-30, -30,5,15,20,20,15,5,-30, -30,0,15,20,20,15,0,-30, -30,5,10,15,15,10,5,-30, -40,-20,0,5,5,0,-20,-40, -50,-40,-30,-30,-30,-30,-40,-50],
    b: [-20,-10,-10,-10,-10,-10,-10,-20, -10,0,0,0,0,0,0,-10, -10,0,5,10,10,5,0,-10, -10,5,5,10,10,5,5,-10, -10,0,10,10,10,10,0,-10, -10,10,10,10,10,10,10,-10, -10,5,0,0,0,0,5,-10, -20,-10,-10,-10,-10,-10,-10,-20],
    r: [0,0,0,0,0,0,0,0, 5,10,10,10,10,10,10,5, -5,0,0,0,0,0,0,-5, -5,0,0,0,0,0,0,-5, -5,0,0,0,0,0,0,-5, -5,0,0,0,0,0,0,-5, -5,0,0,0,0,0,0,-5, 0,0,0,5,5,0,0,0],
    q: [-20,-10,-10,-5,-5,-10,-10,-20, -10,0,0,0,0,0,0,-10, -10,0,5,5,5,5,0,-10, -5,0,5,5,5,5,0,-5, 0,0,5,5,5,5,0,-5, -10,5,5,5,5,5,0,-10, -10,0,5,0,0,0,0,-10, -20,-10,-10,-5,-5,-10,-10,-20],
    k: [-30,-40,-40,-50,-50,-40,-40,-30, -30,-40,-40,-50,-50,-40,-40,-30, -30,-40,-40,-50,-50,-40,-40,-30, -30,-40,-40,-50,-50,-40,-40,-30, -20,-30,-30,-40,-40,-30,-30,-20, -10,-20,-20,-20,-20,-20,-20,-10, 20,20,0,0,0,0,20,20, 20,30,10,0,0,10,30,20],
    ke: [-50,-40,-30,-20,-20,-30,-40,-50, -30,-20,-10,0,0,-10,-20,-30, -30,-10,20,30,30,20,-10,-30, -30,-10,30,40,40,30,-10,-30, -30,-10,30,40,40,30,-10,-30, -30,-10,20,30,30,20,-10,-30, -30,-30,0,0,0,0,-30,-30, -50,-30,-30,-30,-30,-30,-30,-50]
  };
  const KN = [[-2,-1],[-2,1],[-1,-2],[-1,2],[1,-2],[1,2],[2,-1],[2,1]];
  const KG = [[-1,-1],[-1,0],[-1,1],[0,-1],[0,1],[1,-1],[1,0],[1,1]];
  const DIAG = [[-1,-1],[-1,1],[1,-1],[1,1]], ORTH = [[-1,0],[1,0],[0,-1],[0,1]];
  const isW = p => p && p === p.toUpperCase();
  const colorOf = p => !p ? null : (isW(p) ? 'w' : 'b');
  const type = p => p.toLowerCase();

  function startPosition() {
    const b = [];
    const back = 'rnbqkbnr';
    for (let i = 0; i < 8; i++) b[i] = back[i];
    for (let i = 8; i < 16; i++) b[i] = 'p';
    for (let i = 16; i < 48; i++) b[i] = '';
    for (let i = 48; i < 56; i++) b[i] = 'P';
    for (let i = 0; i < 8; i++) b[56 + i] = back[i].toUpperCase();
    return { board: b, turn: 'w', castle: { K: true, Q: true, k: true, q: true }, ep: -1, half: 0, full: 1 };
  }
  const clonePos = p => ({ board: p.board.slice(), turn: p.turn, castle: Object.assign({}, p.castle), ep: p.ep, half: p.half, full: p.full });

  function attacked(pos, sq, by) {
    const b = pos.board, r = sq >> 3, c = sq & 7;
    // pawns
    const pr = by === 'w' ? r + 1 : r - 1, pawn = by === 'w' ? 'P' : 'p';
    if (pr >= 0 && pr < 8) { if (c > 0 && b[pr * 8 + c - 1] === pawn) return true; if (c < 7 && b[pr * 8 + c + 1] === pawn) return true; }
    const kn = by === 'w' ? 'N' : 'n', kg = by === 'w' ? 'K' : 'k';
    for (const [dr, dc] of KN) { const rr = r + dr, cc = c + dc; if (rr >= 0 && rr < 8 && cc >= 0 && cc < 8 && b[rr * 8 + cc] === kn) return true; }
    for (const [dr, dc] of KG) { const rr = r + dr, cc = c + dc; if (rr >= 0 && rr < 8 && cc >= 0 && cc < 8 && b[rr * 8 + cc] === kg) return true; }
    const bq = by === 'w' ? ['B', 'Q'] : ['b', 'q'], rq = by === 'w' ? ['R', 'Q'] : ['r', 'q'];
    for (const [dr, dc] of DIAG) { let rr = r + dr, cc = c + dc; while (rr >= 0 && rr < 8 && cc >= 0 && cc < 8) { const p = b[rr * 8 + cc]; if (p) { if (p === bq[0] || p === bq[1]) return true; break; } rr += dr; cc += dc; } }
    for (const [dr, dc] of ORTH) { let rr = r + dr, cc = c + dc; while (rr >= 0 && rr < 8 && cc >= 0 && cc < 8) { const p = b[rr * 8 + cc]; if (p) { if (p === rq[0] || p === rq[1]) return true; break; } rr += dr; cc += dc; } }
    return false;
  }
  const kingSq = (pos, col) => pos.board.indexOf(col === 'w' ? 'K' : 'k');
  const inCheck = (pos, col) => attacked(pos, kingSq(pos, col), col === 'w' ? 'b' : 'w');

  function pseudo(pos, capturesOnly) {
    const b = pos.board, me = pos.turn, moves = [];
    const add = (f, t, flag, promo) => {
      const cap = flag === 'ep' ? (me === 'w' ? 'p' : 'P') : b[t];
      if (capturesOnly && !cap && !promo) return;
      moves.push({ from: f, to: t, piece: b[f], captured: cap || '', flag: flag || '', promo: promo || '' });
    };
    for (let f = 0; f < 64; f++) {
      const p = b[f]; if (!p || colorOf(p) !== me) continue;
      const r = f >> 3, c = f & 7, t = type(p);
      if (t === 'p') {
        const dir = me === 'w' ? -1 : 1, start = me === 'w' ? 6 : 1, last = me === 'w' ? 0 : 7;
        const one = f + dir * 8;
        const pushPromo = (to, flag) => { if ((to >> 3) === last) ['q', 'r', 'b', 'n'].forEach(x => add(f, to, flag, me === 'w' ? x.toUpperCase() : x)); else add(f, to, flag); };
        if (!b[one]) { pushPromo(one); if (r === start && !b[one + dir * 8] && !capturesOnly) add(f, one + dir * 8, 'double'); }
        for (const dc of [-1, 1]) {
          const cc = c + dc; if (cc < 0 || cc > 7) continue;
          const to = one + dc;
          if (b[to] && colorOf(b[to]) !== me) pushPromo(to);
          else if (to === pos.ep) add(f, to, 'ep');
        }
      } else if (t === 'n' || t === 'k') {
        for (const [dr, dc] of (t === 'n' ? KN : KG)) {
          const rr = r + dr, cc = c + dc; if (rr < 0 || rr > 7 || cc < 0 || cc > 7) continue;
          const to = rr * 8 + cc; if (b[to] && colorOf(b[to]) === me) continue;
          add(f, to);
        }
        if (t === 'k' && !capturesOnly) {
          const opp = me === 'w' ? 'b' : 'w', home = me === 'w' ? 60 : 4;
          if (f === home && !attacked(pos, home, opp)) {
            const K = me === 'w' ? 'K' : 'k', Q = me === 'w' ? 'Q' : 'q', R = me === 'w' ? 'R' : 'r';
            if (pos.castle[K] && !b[home + 1] && !b[home + 2] && b[home + 3] === R && !attacked(pos, home + 1, opp) && !attacked(pos, home + 2, opp)) add(f, home + 2, 'castleK');
            if (pos.castle[Q] && !b[home - 1] && !b[home - 2] && !b[home - 3] && b[home - 4] === R && !attacked(pos, home - 1, opp) && !attacked(pos, home - 2, opp)) add(f, home - 2, 'castleQ');
          }
        }
      } else {
        const dirs = t === 'b' ? DIAG : t === 'r' ? ORTH : DIAG.concat(ORTH);
        for (const [dr, dc] of dirs) {
          let rr = r + dr, cc = c + dc;
          while (rr >= 0 && rr < 8 && cc >= 0 && cc < 8) {
            const to = rr * 8 + cc;
            if (b[to]) { if (colorOf(b[to]) !== me) add(f, to); break; }
            add(f, to); rr += dr; cc += dc;
          }
        }
      }
    }
    return moves;
  }

  function make(pos, m) {
    const b = pos.board;
    const undo = { m, castle: Object.assign({}, pos.castle), ep: pos.ep, half: pos.half, full: pos.full };
    b[m.to] = m.promo || m.piece; b[m.from] = '';
    if (m.flag === 'ep') b[m.to + (pos.turn === 'w' ? 8 : -8)] = '';
    if (m.flag === 'castleK') { b[m.to - 1] = b[m.to + 1]; b[m.to + 1] = ''; }
    if (m.flag === 'castleQ') { b[m.to + 1] = b[m.to - 2]; b[m.to - 2] = ''; }
    const cr = pos.castle;
    if (m.piece === 'K') cr.K = cr.Q = false; if (m.piece === 'k') cr.k = cr.q = false;
    [m.from, m.to].forEach(s => { if (s === 63) cr.K = false; if (s === 56) cr.Q = false; if (s === 7) cr.k = false; if (s === 0) cr.q = false; });
    pos.ep = m.flag === 'double' ? (m.from + m.to) / 2 : -1;
    pos.half = (type(m.piece) === 'p' || m.captured) ? 0 : pos.half + 1;
    if (pos.turn === 'b') pos.full++;
    pos.turn = pos.turn === 'w' ? 'b' : 'w';
    return undo;
  }
  function unmake(pos, u) {
    const b = pos.board, m = u.m;
    pos.turn = pos.turn === 'w' ? 'b' : 'w';
    b[m.from] = m.piece;
    b[m.to] = m.flag === 'ep' ? '' : m.captured;
    if (m.flag === 'ep') b[m.to + (pos.turn === 'w' ? 8 : -8)] = m.captured;
    if (m.flag === 'castleK') { b[m.to + 1] = b[m.to - 1]; b[m.to - 1] = ''; }
    if (m.flag === 'castleQ') { b[m.to - 2] = b[m.to + 1]; b[m.to + 1] = ''; }
    pos.castle = u.castle; pos.ep = u.ep; pos.half = u.half; pos.full = u.full;
  }
  function legal(pos, capturesOnly) {
    const me = pos.turn, out = [];
    for (const m of pseudo(pos, capturesOnly)) {
      const u = make(pos, m);
      if (!inCheck(pos, me)) out.push(m);
      unmake(pos, u);
    }
    return out;
  }
  const key = pos => pos.board.map(x => x || '.').join('') + pos.turn + (pos.castle.K ? 'K' : '') + (pos.castle.Q ? 'Q' : '') + (pos.castle.k ? 'k' : '') + (pos.castle.q ? 'q' : '') + pos.ep;

  function insufficient(pos) {
    const pcs = pos.board.map((p, i) => [p, i]).filter(([p]) => p && type(p) !== 'k');
    if (!pcs.length) return true;
    if (pcs.length === 1 && ['n', 'b'].includes(type(pcs[0][0]))) return true;
    if (pcs.every(([p]) => type(p) === 'b')) { const col = new Set(pcs.map(([, i]) => ((i >> 3) + (i & 7)) % 2)); if (col.size === 1) return true; }
    return false;
  }

  /* ---------- SAN ---------- */
  const FILES = 'abcdefgh';
  const sqName = s => FILES[s & 7] + (8 - (s >> 3));
  function san(pos, m) {
    let s;
    if (m.flag === 'castleK') s = 'O-O';
    else if (m.flag === 'castleQ') s = 'O-O-O';
    else {
      const t = type(m.piece);
      if (t === 'p') s = (m.captured ? FILES[m.from & 7] + 'x' : '') + sqName(m.to) + (m.promo ? '=' + m.promo.toUpperCase() : '');
      else {
        const others = legal(pos).filter(o => o.piece === m.piece && o.to === m.to && o.from !== m.from);
        let dis = '';
        if (others.length) {
          if (others.every(o => (o.from & 7) !== (m.from & 7))) dis = FILES[m.from & 7];
          else if (others.every(o => (o.from >> 3) !== (m.from >> 3))) dis = String(8 - (m.from >> 3));
          else dis = sqName(m.from);
        }
        s = t.toUpperCase() + dis + (m.captured ? 'x' : '') + sqName(m.to);
      }
    }
    const u = make(pos, m);
    if (inCheck(pos, pos.turn)) s += legal(pos).length ? '+' : '#';
    unmake(pos, u);
    return s;
  }

  /* ---------- Evaluation & search ---------- */
  function evaluate(pos) {
    const b = pos.board;
    let mat = 0, score = 0, queens = 0, minor = 0;
    for (let i = 0; i < 64; i++) { const p = b[i]; if (!p) continue; const t = type(p); if (t === 'q') queens++; if (t !== 'p' && t !== 'k') minor += VAL[t]; }
    const endgame = queens === 0 || minor <= 1300;
    for (let i = 0; i < 64; i++) {
      const p = b[i]; if (!p) continue;
      const t = type(p), w = isW(p);
      const idx = w ? i : (7 - (i >> 3)) * 8 + (i & 7);
      const v = VAL[t] + (t === 'k' ? PST[endgame ? 'ke' : 'k'][idx] : PST[t][idx]);
      score += w ? v : -v;
      mat += VAL[t];
    }
    return pos.turn === 'w' ? score : -score;
  }
  const MATE = 100000;
  function search(pos, opts) {
    const deadline = Date.now() + (opts.time || 1000);
    const maxDepth = opts.depth || 4;
    const noise = opts.noise || 0;
    let nodes = 0, stop = false;
    const order = moves => moves.sort((a, b) => ((b.captured ? VAL[type(b.captured)] * 10 - VAL[type(b.piece)] : 0) + (b.promo ? 800 : 0)) - ((a.captured ? VAL[type(a.captured)] * 10 - VAL[type(a.piece)] : 0) + (a.promo ? 800 : 0)));
    function quiesce(alpha, beta, qd) {
      if ((++nodes & 1023) === 0 && Date.now() > deadline) stop = true;
      const stand = evaluate(pos);
      if (stand >= beta) return beta;
      if (stand > alpha) alpha = stand;
      if (qd > 6) return alpha;
      for (const m of order(legal(pos, true))) {
        const u = make(pos, m); const sc = -quiesce(-beta, -alpha, qd + 1); unmake(pos, u);
        if (stop) return 0;
        if (sc >= beta) return beta;
        if (sc > alpha) alpha = sc;
      }
      return alpha;
    }
    function negamax(depth, alpha, beta, ply) {
      if ((++nodes & 1023) === 0 && Date.now() > deadline) stop = true;
      if (stop) return 0;
      if (pos.half >= 100) return 0;
      const moves = legal(pos);
      if (!moves.length) return inCheck(pos, pos.turn) ? -MATE + ply : 0;
      if (depth <= 0) return quiesce(alpha, beta, 0);
      for (const m of order(moves)) {
        const u = make(pos, m); const sc = -negamax(depth - 1, -beta, -alpha, ply + 1); unmake(pos, u);
        if (stop) return 0;
        if (sc >= beta) return beta;
        if (sc > alpha) alpha = sc;
      }
      return alpha;
    }
    let rootMoves = order(legal(pos));
    if (!rootMoves.length) return null;
    let best = rootMoves[0], bestScore = -Infinity;
    for (let d = 1; d <= maxDepth; d++) {
      let alpha = -Infinity, curBest = null, curScore = -Infinity;
      const scored = [];
      for (const m of rootMoves) {
        const u = make(pos, m);
        let sc = -negamax(d - 1, -Infinity, -alpha + (noise ? noise : 0), 1);
        unmake(pos, u);
        if (stop) break;
        if (noise) sc += (Math.random() - .5) * noise;
        scored.push([m, sc]);
        if (sc > curScore) { curScore = sc; curBest = m; }
        if (sc > alpha) alpha = sc;
      }
      if (stop && !curBest) break;
      if (curBest) { best = curBest; bestScore = curScore; }
      if (stop) break;
      scored.sort((a, b) => b[1] - a[1]);
      rootMoves = scored.map(x => x[0]).concat(rootMoves.filter(m => !scored.find(s => s[0] === m)));
      if (Math.abs(bestScore) > MATE - 100) break;
    }
    return { from: best.from, to: best.to, promo: best.promo, score: bestScore };
  }

  return { startPosition, clonePos, legal, make, unmake, inCheck, attacked, key, insufficient, san, sqName, search, evaluate, colorOf, type };
}
if (typeof self !== 'undefined' && typeof window === 'undefined') {
  const E = ChessEngine();
  self.onmessage = e => { const r = E.search(e.data.pos, e.data.opts); self.postMessage(r); };
}
