/*
 * Perspective correction: maps the selected quadrilateral onto a flat rectangle
 * using a homography with bilinear sampling.
 */
(function (S) {
  'use strict';

  function solve(A, b) {
    const n = b.length;
    for (let c = 0; c < n; c++) {
      let piv = c;
      for (let r = c + 1; r < n; r++) if (Math.abs(A[r][c]) > Math.abs(A[piv][c])) piv = r;
      [A[c], A[piv]] = [A[piv], A[c]];
      [b[c], b[piv]] = [b[piv], b[c]];
      const d = A[c][c];
      if (Math.abs(d) < 1e-12) return null;
      for (let r = c + 1; r < n; r++) {
        const f = A[r][c] / d;
        for (let k = c; k < n; k++) A[r][k] -= f * A[c][k];
        b[r] -= f * b[c];
      }
    }
    const x = new Array(n);
    for (let r = n - 1; r >= 0; r--) {
      let s = b[r];
      for (let k = r + 1; k < n; k++) s -= A[r][k] * x[k];
      x[r] = s / A[r][r];
    }
    return x;
  }

  /** Homography mapping points `from` → `to` (4 pairs). Returns [a,b,c,d,e,f,g,h]. */
  function homography(from, to) {
    const A = [], b = [];
    for (let i = 0; i < 4; i++) {
      const { x, y } = from[i], u = to[i].x, v = to[i].y;
      A.push([x, y, 1, 0, 0, 0, -x * u, -y * u]); b.push(u);
      A.push([0, 0, 0, x, y, 1, -x * v, -y * v]); b.push(v);
    }
    return solve(A, b);
  }

  const dist = (p, q) => Math.hypot(p.x - q.x, p.y - q.y);

  /**
   * True width/height ratio of a rectangle seen in perspective
   * (Zhang & He, "Whiteboard scanning and image enhancement").
   * Returns null when it can't be estimated reliably.
   */
  function perspectiveRatio(corners, imgW, imgH) {
    const u0 = imgW / 2, v0 = imgH / 2;
    const [tl, tr, br, bl] = corners;
    const m1 = [tl.x - u0, tl.y - v0, 1], m2 = [tr.x - u0, tr.y - v0, 1];
    const m3 = [bl.x - u0, bl.y - v0, 1], m4 = [br.x - u0, br.y - v0, 1];
    const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
    const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
    const k2 = dot(cross(m1, m4), m3) / dot(cross(m2, m4), m3);
    const k3 = dot(cross(m1, m4), m2) / dot(cross(m3, m4), m2);
    const n2 = [k2 * m2[0] - m1[0], k2 * m2[1] - m1[1], k2 - 1];
    const n3 = [k3 * m3[0] - m1[0], k3 * m3[1] - m1[1], k3 - 1];
    if (!isFinite(k2) || !isFinite(k3)) return null;
    // nearly affine (no perspective): plain length ratio
    if (Math.abs(n2[2]) < 1e-3 || Math.abs(n3[2]) < 1e-3) {
      return Math.hypot(n2[0], n2[1]) / Math.hypot(n3[0], n3[1]);
    }
    const f2 = -(n2[0] * n3[0] + n2[1] * n3[1]) / (n2[2] * n3[2]);
    if (!(f2 > 0) || !isFinite(f2)) return null;
    const r = Math.sqrt((n2[0] ** 2 + n2[1] ** 2) / f2 + n2[2] ** 2) /
              Math.sqrt((n3[0] ** 2 + n3[1] ** 2) / f2 + n3[2] ** 2);
    return isFinite(r) && r > 0 ? r : null;
  }

  function outputSize(corners, maxSide, imgW, imgH) {
    const [tl, tr, br, bl] = corners;
    let W = Math.max(dist(tl, tr), dist(bl, br));
    let H = Math.max(dist(tl, bl), dist(tr, br));
    const naive = W / H;
    const ratio = imgW ? perspectiveRatio(corners, imgW, imgH) : null;
    if (ratio && ratio > naive / 2.5 && ratio < naive * 2.5) {
      // keep the longer measured side, derive the other from the true ratio
      if (W >= H) H = W / ratio; else W = H * ratio;
    }
    const s = Math.min(1, maxSide / Math.max(W, H));
    return { W: Math.max(1, Math.round(W * s)), H: Math.max(1, Math.round(H * s)) };
  }

  /**
   * Warp `src` (canvas) so the quad `corners` (TL,TR,BR,BL) becomes a rectangle.
   * @returns {HTMLCanvasElement}
   */
  function warp(src, corners, maxSide) {
    const { W, H } = outputSize(corners, maxSide || 3000, src.width, src.height);
    // only read the bounding box of the quad from the source
    const xs = corners.map(p => p.x), ys = corners.map(p => p.y);
    const bx = Math.max(0, Math.floor(Math.min(...xs)));
    const by = Math.max(0, Math.floor(Math.min(...ys)));
    const bw = Math.min(src.width, Math.ceil(Math.max(...xs)) + 1) - bx;
    const bh = Math.min(src.height, Math.ceil(Math.max(...ys)) + 1) - by;
    const sctx = src.getContext('2d', { willReadFrequently: true });
    const sd = sctx.getImageData(bx, by, bw, bh).data;

    const local = corners.map(p => ({ x: p.x - bx, y: p.y - by }));
    const Hm = homography([{ x: 0, y: 0 }, { x: W, y: 0 }, { x: W, y: H }, { x: 0, y: H }], local);

    const out = document.createElement('canvas');
    out.width = W; out.height = H;
    const octx = out.getContext('2d');
    const img = octx.createImageData(W, H);
    const od = img.data;
    if (!Hm) { octx.drawImage(src, 0, 0, W, H); return out; }
    const [a, b, c, d, e, f, g, h] = Hm;
    const maxX = bw - 1, maxY = bh - 1;
    // trim a hair-thin margin so no background sliver survives along the edges
    const m = Math.max(1, Math.max(W, H) * 0.003);
    const kx = (W - 2 * m) / W, ky = (H - 2 * m) / H;

    let o = 0;
    for (let y = 0; y < H; y++) {
      const yc = m + (y + 0.5) * ky;
      for (let x = 0; x < W; x++, o += 4) {
        const xc = m + (x + 0.5) * kx;
        const den = g * xc + h * yc + 1;
        let sx = (a * xc + b * yc + c) / den - 0.5;
        let sy = (d * xc + e * yc + f) / den - 0.5;
        if (sx < 0) sx = 0; else if (sx > maxX) sx = maxX;
        if (sy < 0) sy = 0; else if (sy > maxY) sy = maxY;
        const x0 = sx | 0, y0 = sy | 0;
        const x1 = x0 < maxX ? x0 + 1 : x0, y1 = y0 < maxY ? y0 + 1 : y0;
        const fx = sx - x0, fy = sy - y0;
        const i00 = (y0 * bw + x0) * 4, i10 = (y0 * bw + x1) * 4;
        const i01 = (y1 * bw + x0) * 4, i11 = (y1 * bw + x1) * 4;
        const w00 = (1 - fx) * (1 - fy), w10 = fx * (1 - fy), w01 = (1 - fx) * fy, w11 = fx * fy;
        od[o] = sd[i00] * w00 + sd[i10] * w10 + sd[i01] * w01 + sd[i11] * w11;
        od[o + 1] = sd[i00 + 1] * w00 + sd[i10 + 1] * w10 + sd[i01 + 1] * w01 + sd[i11 + 1] * w11;
        od[o + 2] = sd[i00 + 2] * w00 + sd[i10 + 2] * w10 + sd[i01 + 2] * w01 + sd[i11 + 2] * w11;
        od[o + 3] = 255;
      }
    }
    octx.putImageData(img, 0, 0);
    return out;
  }

  S.warp = warp;
})(window.Scanner = window.Scanner || {});
