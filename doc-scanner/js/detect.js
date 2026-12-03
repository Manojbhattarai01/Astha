/*
 * Document corner detection — pure JavaScript, no dependencies.
 *
 * Pipeline (run on a ~360px downscaled copy for speed):
 *   grayscale → morphological closing (erases text) → Gaussian blur
 *   → Canny edges → Hough lines → best-scoring quadrilateral
 *
 * A quadrilateral is scored by how much of its perimeter lies on real edges,
 * so large, well-supported page outlines win over table edges or noise.
 */
(function (S) {
  'use strict';

  const WORK_SIZE = 360;
  let workCanvas = null;
  let workCtx = null;

  function getWorkCtx(w, h) {
    if (!workCanvas) {
      workCanvas = document.createElement('canvas');
      workCtx = workCanvas.getContext('2d', { willReadFrequently: true });
    }
    if (workCanvas.width !== w) workCanvas.width = w;
    if (workCanvas.height !== h) workCanvas.height = h;
    return workCtx;
  }

  /* ---------- image primitives ---------- */

  function morph(a, w, h, r, isMax) {
    const tmp = new Float32Array(a.length);
    for (let y = 0; y < h; y++) {
      const row = y * w;
      for (let x = 0; x < w; x++) {
        let m = a[row + x];
        for (let k = -r; k <= r; k++) {
          let xx = x + k;
          if (xx < 0) xx = 0; else if (xx >= w) xx = w - 1;
          const v = a[row + xx];
          if (isMax ? v > m : v < m) m = v;
        }
        tmp[row + x] = m;
      }
    }
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        let m = tmp[y * w + x];
        for (let k = -r; k <= r; k++) {
          let yy = y + k;
          if (yy < 0) yy = 0; else if (yy >= h) yy = h - 1;
          const v = tmp[yy * w + x];
          if (isMax ? v > m : v < m) m = v;
        }
        a[y * w + x] = m;
      }
    }
  }

  function blur5(a, w, h) {
    const tmp = new Float32Array(a.length);
    const k = [1 / 16, 4 / 16, 6 / 16, 4 / 16, 1 / 16];
    for (let y = 0; y < h; y++) {
      const row = y * w;
      for (let x = 0; x < w; x++) {
        let s = 0;
        for (let i = -2; i <= 2; i++) {
          let xx = x + i;
          if (xx < 0) xx = 0; else if (xx >= w) xx = w - 1;
          s += a[row + xx] * k[i + 2];
        }
        tmp[row + x] = s;
      }
    }
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        let s = 0;
        for (let i = -2; i <= 2; i++) {
          let yy = y + i;
          if (yy < 0) yy = 0; else if (yy >= h) yy = h - 1;
          s += tmp[yy * w + x] * k[i + 2];
        }
        a[y * w + x] = s;
      }
    }
  }

  function percentile(values, p) {
    let max = 0;
    for (let i = 0; i < values.length; i++) if (values[i] > max) max = values[i];
    if (max <= 0) return 0;
    const bins = 1024;
    const hist = new Uint32Array(bins);
    let n = 0;
    for (let i = 0; i < values.length; i++) {
      const v = values[i];
      if (v > 0) { hist[Math.min(bins - 1, (v / max * (bins - 1)) | 0)]++; n++; }
    }
    const target = n * p;
    let acc = 0;
    for (let b = 0; b < bins; b++) {
      acc += hist[b];
      if (acc >= target) return (b / (bins - 1)) * max;
    }
    return max;
  }

  function canny(g, w, h) {
    const n = w * h;
    const mag = new Float32Array(n);
    const dir = new Uint8Array(n);
    for (let y = 1; y < h - 1; y++) {
      for (let x = 1; x < w - 1; x++) {
        const i = y * w + x;
        const gx = (g[i - w + 1] + 2 * g[i + 1] + g[i + w + 1]) - (g[i - w - 1] + 2 * g[i - 1] + g[i + w - 1]);
        const gy = (g[i + w - 1] + 2 * g[i + w] + g[i + w + 1]) - (g[i - w - 1] + 2 * g[i - w] + g[i - w + 1]);
        mag[i] = Math.sqrt(gx * gx + gy * gy);
        let a = Math.atan2(gy, gx) * 180 / Math.PI;
        if (a < 0) a += 180;
        dir[i] = a < 22.5 || a >= 157.5 ? 0 : a < 67.5 ? 1 : a < 112.5 ? 2 : 3;
      }
    }
    // non-maximum suppression
    const nm = new Float32Array(n);
    for (let y = 1; y < h - 1; y++) {
      for (let x = 1; x < w - 1; x++) {
        const i = y * w + x;
        const m = mag[i];
        if (m === 0) continue;
        let a, b;
        switch (dir[i]) {
          case 0: a = mag[i - 1]; b = mag[i + 1]; break;
          case 1: a = mag[i - w - 1]; b = mag[i + w + 1]; break;
          case 2: a = mag[i - w]; b = mag[i + w]; break;
          default: a = mag[i - w + 1]; b = mag[i + w - 1];
        }
        if (m >= a && m >= b) nm[i] = m;
      }
    }
    const strong = percentile(nm, 0.99);
    const high = Math.max(18, strong * 0.3);
    const low = high * 0.45;
    // hysteresis
    const edges = new Uint8Array(n);
    const stack = [];
    for (let i = 0; i < n; i++) {
      if (nm[i] >= high && !edges[i]) {
        edges[i] = 1;
        stack.push(i);
        while (stack.length) {
          const p = stack.pop();
          const px = p % w, py = (p / w) | 0;
          for (let dy = -1; dy <= 1; dy++) {
            const yy = py + dy;
            if (yy < 1 || yy >= h - 1) continue;
            for (let dx = -1; dx <= 1; dx++) {
              const xx = px + dx;
              if (xx < 1 || xx >= w - 1) continue;
              const q = yy * w + xx;
              if (!edges[q] && nm[q] >= low) { edges[q] = 1; stack.push(q); }
            }
          }
        }
      }
    }
    return edges;
  }

  function dilate(e, w, h) {
    const out = new Uint8Array(e.length);
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        if (!e[y * w + x]) continue;
        for (let dy = -1; dy <= 1; dy++) {
          const yy = y + dy;
          if (yy < 0 || yy >= h) continue;
          for (let dx = -1; dx <= 1; dx++) {
            const xx = x + dx;
            if (xx >= 0 && xx < w) out[yy * w + xx] = 1;
          }
        }
      }
    }
    return out;
  }

  /* ---------- geometry ---------- */

  function intersect(l1, l2) {
    const a = l1.t * Math.PI / 180, b = l2.t * Math.PI / 180;
    const det = Math.cos(a) * Math.sin(b) - Math.sin(a) * Math.cos(b);
    if (Math.abs(det) < 1e-4) return null;
    return {
      x: (l1.r * Math.sin(b) - l2.r * Math.sin(a)) / det,
      y: (Math.cos(a) * l2.r - Math.cos(b) * l1.r) / det,
    };
  }

  function orderCorners(pts) {
    const cx = (pts[0].x + pts[1].x + pts[2].x + pts[3].x) / 4;
    const cy = (pts[0].y + pts[1].y + pts[2].y + pts[3].y) / 4;
    const sorted = pts.slice().sort((p, q) => Math.atan2(p.y - cy, p.x - cx) - Math.atan2(q.y - cy, q.x - cx));
    let start = 0, best = Infinity;
    for (let i = 0; i < 4; i++) {
      const s = sorted[i].x + sorted[i].y;
      if (s < best) { best = s; start = i; }
    }
    return [0, 1, 2, 3].map(k => sorted[(start + k) % 4]);
  }

  function polyArea(p) {
    let a = 0;
    for (let i = 0; i < p.length; i++) {
      const q = p[(i + 1) % p.length];
      a += p[i].x * q.y - q.x * p[i].y;
    }
    return Math.abs(a) / 2;
  }

  function isConvex(p) {
    let sign = 0;
    for (let i = 0; i < 4; i++) {
      const a = p[i], b = p[(i + 1) % 4], c = p[(i + 2) % 4];
      const cross = (b.x - a.x) * (c.y - b.y) - (b.y - a.y) * (c.x - b.x);
      if (Math.abs(cross) < 1e-9) return false;
      const s = cross > 0 ? 1 : -1;
      if (sign === 0) sign = s; else if (s !== sign) return false;
    }
    return true;
  }

  function anglesOk(p, minDeg, maxDeg) {
    for (let i = 0; i < 4; i++) {
      const prev = p[(i + 3) % 4], cur = p[i], next = p[(i + 1) % 4];
      const v1x = prev.x - cur.x, v1y = prev.y - cur.y;
      const v2x = next.x - cur.x, v2y = next.y - cur.y;
      const cos = (v1x * v2x + v1y * v2y) / (Math.hypot(v1x, v1y) * Math.hypot(v2x, v2y) || 1);
      const deg = Math.acos(Math.max(-1, Math.min(1, cos))) * 180 / Math.PI;
      if (deg < minDeg || deg > maxDeg) return false;
    }
    return true;
  }

  function sideSupport(edges, w, h, p, q) {
    const len = Math.hypot(q.x - p.x, q.y - p.y);
    const n = Math.max(1, Math.round(len));
    let hits = 0;
    for (let s = 0; s <= n; s++) {
      const x = Math.round(p.x + (q.x - p.x) * s / n);
      const y = Math.round(p.y + (q.y - p.y) * s / n);
      if (x >= 0 && y >= 0 && x < w && y < h && edges[y * w + x]) hits++;
    }
    return { frac: hits / (n + 1), len };
  }

  /* ---------- Hough + quad search ---------- */

  function houghLines(edges, w, h) {
    const diag = Math.ceil(Math.hypot(w, h));
    const nR = 2 * diag + 1, nT = 180;
    const acc = new Int32Array(nR * nT);
    const cos = new Float32Array(nT), sin = new Float32Array(nT);
    for (let t = 0; t < nT; t++) { cos[t] = Math.cos(t * Math.PI / 180); sin[t] = Math.sin(t * Math.PI / 180); }
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        if (!edges[y * w + x]) continue;
        for (let t = 0; t < nT; t++) {
          acc[t * nR + Math.round(x * cos[t] + y * sin[t]) + diag]++;
        }
      }
    }
    const minVotes = Math.max(14, Math.round(Math.min(w, h) * 0.1));
    const peaks = [];
    for (let t = 0; t < nT; t++) {
      for (let r = 0; r < nR; r++) {
        const v = acc[t * nR + r];
        if (v < minVotes) continue;
        let isMax = true;
        for (let dt = -2; dt <= 2 && isMax; dt++) {
          const tt = t + dt;
          if (tt < 0 || tt >= nT) continue;
          for (let dr = -2; dr <= 2; dr++) {
            const rr = r + dr;
            if (rr < 0 || rr >= nR || (dt === 0 && dr === 0)) continue;
            const u = acc[tt * nR + rr];
            if (u > v || (u === v && (dt < 0 || (dt === 0 && dr < 0)))) { isMax = false; break; }
          }
        }
        if (isMax) peaks.push({ t, r: r - diag, v });
      }
    }
    peaks.sort((a, b) => b.v - a.v);
    const lines = [];
    const rTol = Math.max(8, diag * 0.035);
    for (const p of peaks) {
      if (lines.length >= 24) break;
      const dup = lines.some(l => {
        let dt = Math.abs(l.t - p.t), dr;
        if (dt > 90) { dt = 180 - dt; dr = Math.abs(l.r + p.r); } else dr = Math.abs(l.r - p.r);
        return dt < 10 && dr < rTol;
      });
      if (!dup) lines.push(p);
    }
    return lines;
  }

  function findQuad(edges, w, h) {
    const lines = houghLines(edges, w, h);
    const horiz = lines.filter(l => l.t >= 45 && l.t < 135).slice(0, 9);
    const vert = lines.filter(l => l.t < 45 || l.t >= 135).slice(0, 9);
    if (horiz.length < 2 || vert.length < 2) return null;

    const support = dilate(edges, w, h);
    const imgArea = w * h;
    const mx = w * 0.06, my = h * 0.06;
    let best = null, bestScore = 0;

    for (let i = 0; i < horiz.length; i++) {
      for (let j = i + 1; j < horiz.length; j++) {
        for (let k = 0; k < vert.length; k++) {
          for (let l = k + 1; l < vert.length; l++) {
            const raw = [
              intersect(horiz[i], vert[k]), intersect(horiz[i], vert[l]),
              intersect(horiz[j], vert[l]), intersect(horiz[j], vert[k]),
            ];
            if (raw.some(p => !p || p.x < -mx || p.y < -my || p.x > w + mx || p.y > h + my)) continue;
            const q = orderCorners(raw);
            if (!isConvex(q)) continue;
            const area = polyArea(q);
            if (area < imgArea * 0.1) continue;
            if (!anglesOk(q, 35, 145)) continue;
            let minF = 1, supported = 0;
            for (let s = 0; s < 4; s++) {
              const r = sideSupport(support, w, h, q[s], q[(s + 1) % 4]);
              if (r.frac < minF) minF = r.frac;
              supported += r.frac * r.len;
            }
            if (minF < 0.3) continue;
            const score = supported * (0.5 + minF) * Math.sqrt(area / imgArea);
            if (score > bestScore) { bestScore = score; best = q; }
          }
        }
      }
    }
    return best;
  }

  /* ---------- refinement on a higher-resolution copy ---------- */

  const REFINE_SIZE = 1600;

  function fitLine(pts) {
    // total least squares: returns {px,py,dx,dy} (point + unit direction)
    let mx = 0, my = 0;
    for (const p of pts) { mx += p.x; my += p.y; }
    mx /= pts.length; my /= pts.length;
    let sxx = 0, syy = 0, sxy = 0;
    for (const p of pts) {
      const dx = p.x - mx, dy = p.y - my;
      sxx += dx * dx; syy += dy * dy; sxy += dx * dy;
    }
    const theta = 0.5 * Math.atan2(2 * sxy, sxx - syy);
    return { px: mx, py: my, dx: Math.cos(theta), dy: Math.sin(theta) };
  }

  function lineDist(l, p) {
    return Math.abs((p.x - l.px) * l.dy - (p.y - l.py) * l.dx);
  }

  function intersectPD(a, b) {
    const det = a.dx * b.dy - a.dy * b.dx;
    if (Math.abs(det) < 1e-9) return null;
    const t = ((b.px - a.px) * b.dy - (b.py - a.py) * b.dx) / det;
    return { x: a.px + a.dx * t, y: a.py + a.dy * t };
  }

  /**
   * Snap each side of a coarse quad onto the strongest nearby edge in a
   * higher-resolution grayscale copy, then re-intersect the fitted lines.
   */
  function refine(source, sw, sh, corners, coarseScale) {
    const scale = Math.min(1, REFINE_SIZE / Math.max(sw, sh));
    if (scale <= coarseScale * 1.2) return corners;
    const w = Math.round(sw * scale), h = Math.round(sh * scale);
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    const ctx = c.getContext('2d', { willReadFrequently: true });
    ctx.drawImage(source, 0, 0, w, h);
    const d = ctx.getImageData(0, 0, w, h).data;
    const g = new Float32Array(w * h);
    for (let i = 0, j = 0; i < g.length; i++, j += 4) g[i] = 0.299 * d[j] + 0.587 * d[j + 1] + 0.114 * d[j + 2];
    const at = (x, y) => {
      if (x < 0) x = 0; else if (x > w - 1.001) x = w - 1.001;
      if (y < 0) y = 0; else if (y > h - 1.001) y = h - 1.001;
      const x0 = x | 0, y0 = y | 0, fx = x - x0, fy = y - y0, i = y0 * w + x0;
      return (g[i] * (1 - fx) + g[i + 1] * fx) * (1 - fy) + (g[i + w] * (1 - fx) + g[i + w + 1] * fx) * fy;
    };

    const q = corners.map(p => ({ x: p.x * scale, y: p.y * scale }));
    const cx = (q[0].x + q[1].x + q[2].x + q[3].x) / 4, cy = (q[0].y + q[1].y + q[2].y + q[3].y) / 4;
    const radius = Math.max(4, 2.5 * scale / coarseScale);
    const lines = [];
    for (let s = 0; s < 4; s++) {
      const a = q[s], b = q[(s + 1) % 4];
      const len = Math.hypot(b.x - a.x, b.y - a.y);
      const ux = (b.x - a.x) / len, uy = (b.y - a.y) / len;
      let nx = -uy, ny = ux;
      // normal pointing outward (away from centre)
      const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
      if ((mx - cx) * nx + (my - cy) * ny < 0) { nx = -nx; ny = -ny; }
      const pts = [];
      const samples = Math.max(12, Math.min(160, Math.round(len / 6)));
      for (let k = 1; k < samples; k++) {
        const t = 0.06 + 0.88 * k / samples; // skip near corners
        const px = a.x + (b.x - a.x) * t, py = a.y + (b.y - a.y) * t;
        let best = 0, bestOff = 0;
        for (let o = -radius; o <= radius; o += 0.5) {
          const x = px + nx * o, y = py + ny * o;
          // inside minus outside: page is usually brighter than the background
          const diff = at(x - nx * 1.5, y - ny * 1.5) - at(x + nx * 1.5, y + ny * 1.5);
          const m = Math.abs(diff);
          if (m > best) { best = m; bestOff = o; }
        }
        if (best > 6) pts.push({ x: px + nx * bestOff, y: py + ny * bestOff });
      }
      if (pts.length < 6) return corners;
      let line = fitLine(pts);
      for (let it = 0; it < 2; it++) {
        const res = pts.map(p => lineDist(line, p)).sort((x, y) => x - y);
        const cut = Math.max(1, res[Math.floor(res.length * 0.6)] * 2);
        const kept = pts.filter(p => lineDist(line, p) <= cut);
        if (kept.length < 6) break;
        line = fitLine(kept);
      }
      lines.push(line);
    }
    const out = [];
    for (let s = 0; s < 4; s++) {
      const p = intersectPD(lines[(s + 3) % 4], lines[s]);
      if (!p) return corners;
      const orig = q[s];
      if (Math.hypot(p.x - orig.x, p.y - orig.y) > radius * 2.5) return corners; // refinement went astray
      out.push({ x: Math.max(0, Math.min(sw, p.x / scale)), y: Math.max(0, Math.min(sh, p.y / scale)) });
    }
    return isConvex(out) ? out : corners;
  }

  /* ---------- public API ---------- */

  function defaultCorners(w, h, inset) {
    const ix = w * (inset == null ? 0.06 : inset), iy = h * (inset == null ? 0.06 : inset);
    return [{ x: ix, y: iy }, { x: w - ix, y: iy }, { x: w - ix, y: h - iy }, { x: ix, y: h - iy }];
  }

  /**
   * Detect document corners in a canvas / image / video frame.
   * @returns {{found: boolean, corners: {x:number,y:number}[]}} corners as TL, TR, BR, BL in source pixels
   */
  function detect(source, sw, sh, opts) {
    const scale = Math.min(1, WORK_SIZE / Math.max(sw, sh));
    const w = Math.max(16, Math.round(sw * scale));
    const h = Math.max(16, Math.round(sh * scale));
    const ctx = getWorkCtx(w, h);
    ctx.drawImage(source, 0, 0, w, h);
    const data = ctx.getImageData(0, 0, w, h).data;
    const gray = new Float32Array(w * h);
    for (let i = 0, j = 0; i < gray.length; i++, j += 4) {
      gray[i] = 0.299 * data[j] + 0.587 * data[j + 1] + 0.114 * data[j + 2];
    }
    // closing: dilate bright then erode — removes thin dark strokes (text)
    morph(gray, w, h, 2, true);
    morph(gray, w, h, 2, false);
    blur5(gray, w, h);
    const edges = canny(gray, w, h);
    const quad = findQuad(edges, w, h);
    if (!quad) return { found: false, corners: defaultCorners(sw, sh) };
    const fx = sw / w, fy = sh / h;
    let corners = quad.map(p => ({
      x: Math.max(0, Math.min(sw, p.x * fx)),
      y: Math.max(0, Math.min(sh, p.y * fy)),
    }));
    if (opts && opts.refine) corners = refine(source, sw, sh, corners, scale);
    return { found: true, corners };
  }

  S.detect = detect;
  S.defaultCorners = defaultCorners;
  S.isConvex = isConvex;
  S.orderCorners = orderCorners;
})(window.Scanner = window.Scanner || {});
