/*
 * Scan filters. All operate on ImageData and return a new ImageData.
 *
 * The key trick for "scanned" looks is illumination normalisation: estimate the
 * paper/background brightness at every point (shadows, uneven light) on a tiny
 * map, then divide the image by it so paper becomes uniformly white.
 */
(function (S) {
  'use strict';

  const clamp01 = v => (v < 0 ? 0 : v > 1 ? 1 : v);

  /* ---------- background (illumination) estimation ---------- */

  function smallMaps(d, w, h) {
    const bs = Math.max(4, Math.ceil(Math.max(w, h) / 90));
    const sw = Math.ceil(w / bs), sh = Math.ceil(h / bs);
    const n = sw * sh;
    const R = new Float32Array(n), G = new Float32Array(n), B = new Float32Array(n), C = new Float32Array(n);
    for (let y = 0; y < h; y++) {
      const by = ((y / bs) | 0) * sw;
      for (let x = 0, j = y * w * 4; x < w; x++, j += 4) {
        const k = by + ((x / bs) | 0);
        R[k] += d[j]; G[k] += d[j + 1]; B[k] += d[j + 2]; C[k]++;
      }
    }
    const L = new Float32Array(n);
    for (let k = 0; k < n; k++) {
      R[k] /= C[k]; G[k] /= C[k]; B[k] /= C[k];
      L[k] = 0.299 * R[k] + 0.587 * G[k] + 0.114 * B[k];
    }
    const maps = { R, G, B, L };
    for (const key in maps) {
      const m = maps[key];
      // dilation removes remaining dark text; blur smooths the light field
      maxFilter(m, sw, sh); maxFilter(m, sw, sh);
      boxBlur(m, sw, sh); boxBlur(m, sw, sh);
      let peak = 0;
      for (let k = 0; k < n; k++) if (m[k] > peak) peak = m[k];
      const floor = Math.max(8, peak * 0.35);
      for (let k = 0; k < n; k++) if (m[k] < floor) m[k] = floor;
    }
    return { maps, sw, sh, bs };
  }

  function maxFilter(m, w, h) {
    const src = m.slice();
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        let v = 0;
        for (let dy = -1; dy <= 1; dy++) {
          const yy = Math.min(h - 1, Math.max(0, y + dy));
          for (let dx = -1; dx <= 1; dx++) {
            const xx = Math.min(w - 1, Math.max(0, x + dx));
            const s = src[yy * w + xx];
            if (s > v) v = s;
          }
        }
        m[y * w + x] = v;
      }
    }
  }

  function boxBlur(m, w, h) {
    const src = m.slice();
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        let s = 0, c = 0;
        for (let dy = -1; dy <= 1; dy++) {
          const yy = y + dy;
          if (yy < 0 || yy >= h) continue;
          for (let dx = -1; dx <= 1; dx++) {
            const xx = x + dx;
            if (xx < 0 || xx >= w) continue;
            s += src[yy * w + xx]; c++;
          }
        }
        m[y * w + x] = s / c;
      }
    }
  }

  /** Bilinear upsampler: fills `out` with the background values of row y. */
  function makeRowSampler(sw, sh, bs, w) {
    const x0 = new Int32Array(w), x1 = new Int32Array(w), fx = new Float32Array(w);
    for (let x = 0; x < w; x++) {
      let s = (x + 0.5) / bs - 0.5;
      if (s < 0) s = 0; else if (s > sw - 1) s = sw - 1;
      x0[x] = s | 0; x1[x] = Math.min(sw - 1, x0[x] + 1); fx[x] = s - x0[x];
    }
    return function (map, y, out) {
      let s = (y + 0.5) / bs - 0.5;
      if (s < 0) s = 0; else if (s > sh - 1) s = sh - 1;
      const y0 = s | 0, y1 = Math.min(sh - 1, y0 + 1), fy = s - y0;
      const r0 = y0 * sw, r1 = y1 * sw;
      for (let x = 0; x < w; x++) {
        const a = map[r0 + x0[x]] + (map[r0 + x1[x]] - map[r0 + x0[x]]) * fx[x];
        const b = map[r1 + x0[x]] + (map[r1 + x1[x]] - map[r1 + x0[x]]) * fx[x];
        out[x] = a + (b - a) * fy;
      }
    };
  }

  /** Luminance divided by local background → ~1.0 for paper, lower for ink. */
  function normalizedLum(src) {
    const { width: w, height: h, data: d } = src;
    const { maps, sw, sh, bs } = smallMaps(d, w, h);
    const sample = makeRowSampler(sw, sh, bs, w);
    const row = new Float32Array(w);
    const N = new Float32Array(w * h);
    for (let y = 0; y < h; y++) {
      sample(maps.L, y, row);
      for (let x = 0, i = y * w, j = i * 4; x < w; x++, i++, j += 4) {
        N[i] = (0.299 * d[j] + 0.587 * d[j + 1] + 0.114 * d[j + 2]) / row[x];
      }
    }
    return N;
  }

  function makeLut(fn, size) {
    const lut = new Float32Array(size + 1);
    for (let i = 0; i <= size; i++) lut[i] = fn(i / size);
    return lut;
  }

  function writeGray(N, w, h, mapFn) {
    const out = new ImageData(w, h);
    const o = out.data;
    for (let i = 0, j = 0; i < N.length; i++, j += 4) {
      const v = mapFn ? mapFn(N[i], i) : N[i];
      o[j] = o[j + 1] = o[j + 2] = v; o[j + 3] = 255;
    }
    return out;
  }

  /* ---------- filters ---------- */

  function original(src) {
    return new ImageData(new Uint8ClampedArray(src.data), src.width, src.height);
  }

  // Magic colour: white paper, vivid ink, shadows removed.
  function color(src) {
    const { width: w, height: h, data: d } = src;
    const { maps, sw, sh, bs } = smallMaps(d, w, h);
    const sample = makeRowSampler(sw, sh, bs, w);
    const rR = new Float32Array(w), rG = new Float32Array(w), rB = new Float32Array(w);
    const SIZE = 1024;
    const lut = makeLut(v => Math.pow(clamp01((v - 0.1) / (0.9 - 0.1)), 1.25) * 255, SIZE);
    const out = new ImageData(w, h);
    const o = out.data;
    const sat = 1.35;
    for (let y = 0; y < h; y++) {
      sample(maps.R, y, rR); sample(maps.G, y, rG); sample(maps.B, y, rB);
      for (let x = 0, j = y * w * 4; x < w; x++, j += 4) {
        let r = lut[Math.min(SIZE, (d[j] / rR[x] * SIZE) | 0)];
        let g = lut[Math.min(SIZE, (d[j + 1] / rG[x] * SIZE) | 0)];
        let b = lut[Math.min(SIZE, (d[j + 2] / rB[x] * SIZE) | 0)];
        const Y = 0.299 * r + 0.587 * g + 0.114 * b;
        o[j] = Y + (r - Y) * sat;
        o[j + 1] = Y + (g - Y) * sat;
        o[j + 2] = Y + (b - Y) * sat;
        o[j + 3] = 255;
      }
    }
    return out;
  }

  // Grayscale with automatic levels.
  function gray(src) {
    const { width: w, height: h, data: d } = src;
    const L = new Uint8ClampedArray(w * h);
    const hist = new Uint32Array(256);
    for (let i = 0, j = 0; i < L.length; i++, j += 4) {
      const v = (0.299 * d[j] + 0.587 * d[j + 1] + 0.114 * d[j + 2] + 0.5) | 0;
      L[i] = v; hist[v]++;
    }
    let lo = 0, hi = 255, acc = 0;
    const n = L.length;
    for (let v = 0; v < 256; v++) { acc += hist[v]; if (acc >= n * 0.005) { lo = v; break; } }
    acc = 0;
    for (let v = 255; v >= 0; v--) { acc += hist[v]; if (acc >= n * 0.01) { hi = v; break; } }
    if (hi - lo < 10) { lo = 0; hi = 255; }
    const lut = new Uint8ClampedArray(256);
    for (let v = 0; v < 256; v++) lut[v] = (v - lo) / (hi - lo) * 255;
    return writeGray(L, w, h, v => lut[v]);
  }

  // Enhance text: shadow-free grayscale, deep ink, sharpened strokes.
  function text(src) {
    const { width: w, height: h } = src;
    const N = normalizedLum(src);
    const SIZE = 1024;
    const lut = makeLut(v => Math.pow(clamp01((v - 0.12) / (0.88 - 0.12)), 1.7), SIZE);
    for (let i = 0; i < N.length; i++) N[i] = lut[Math.min(SIZE, (N[i] * SIZE) | 0)];
    const out = new ImageData(w, h);
    const o = out.data;
    const amount = 0.9;
    for (let y = 0; y < h; y++) {
      const ya = y > 0 ? y - 1 : y, yb = y < h - 1 ? y + 1 : y;
      for (let x = 0; x < w; x++) {
        const xa = x > 0 ? x - 1 : x, xb = x < w - 1 ? x + 1 : x;
        const i = y * w + x;
        const blur = (N[ya * w + xa] + N[ya * w + x] + N[ya * w + xb] +
          N[y * w + xa] + N[i] + N[y * w + xb] +
          N[yb * w + xa] + N[yb * w + x] + N[yb * w + xb]) / 9;
        const v = clamp01(N[i] + amount * (N[i] - blur)) * 255;
        const j = i * 4;
        o[j] = o[j + 1] = o[j + 2] = v; o[j + 3] = 255;
      }
    }
    return out;
  }

  // Black & white: normalised luminance + Otsu threshold with a soft edge.
  function bw(src) {
    const { width: w, height: h } = src;
    const N = normalizedLum(src);
    const hist = new Uint32Array(256);
    for (let i = 0; i < N.length; i++) hist[Math.min(255, (N[i] * 255) | 0)]++;
    let total = N.length, sum = 0;
    for (let t = 0; t < 256; t++) sum += t * hist[t];
    let sumB = 0, wB = 0, best = 0, T = 180;
    for (let t = 0; t < 256; t++) {
      wB += hist[t]; if (!wB) continue;
      const wF = total - wB; if (!wF) break;
      sumB += t * hist[t];
      const mB = sumB / wB, mF = (sum - sumB) / wF;
      const between = wB * wF * (mB - mF) * (mB - mF);
      if (between > best) { best = between; T = t; }
    }
    const th = Math.min(0.86, Math.max(0.55, T / 255 + 0.04));
    const lo = th - 0.05, span = 0.1;
    return writeGray(N, w, h, v => clamp01((v - lo) / span) * 255);
  }

  const FILTERS = { original, color, text, gray, bw };

  function apply(src, id) {
    return (FILTERS[id] || original)(src);
  }

  /** In-place brightness/contrast (-50..50 each). */
  function adjust(img, brightness, contrast) {
    if (!brightness && !contrast) return img;
    const c = contrast * 2.55 * 1.2;
    const f = (259 * (c + 255)) / (255 * (259 - c));
    const b = brightness * 1.6;
    const lut = new Uint8ClampedArray(256);
    for (let v = 0; v < 256; v++) lut[v] = f * (v - 128) + 128 + b;
    const d = img.data;
    for (let j = 0; j < d.length; j += 4) {
      d[j] = lut[d[j]]; d[j + 1] = lut[d[j + 1]]; d[j + 2] = lut[d[j + 2]];
    }
    return img;
  }

  S.filters = { apply, adjust };
})(window.Scanner = window.Scanner || {});
