(function () {
  'use strict';

  const S = window.Scanner;
  const $ = sel => document.querySelector(sel);

  const FILTERS = [
    { id: 'original', name: 'Original' },
    { id: 'color', name: 'Magic color' },
    { id: 'text', name: 'Enhance text' },
    { id: 'gray', name: 'Grayscale' },
    { id: 'bw', name: 'B & W' },
  ];
  const filterName = id => (FILTERS.find(f => f.id === id) || FILTERS[0]).name;

  const MAX_SOURCE = 4000;  // longest side kept from photos
  const MAX_WARP = 3000;    // longest side of the flattened page
  const PREVIEW = 1400;     // longest side used for on-screen editing
  const THUMB = 360;
  const FTHUMB = 160;

  const state = {
    pages: [],
    current: -1,
    lastFilter: 'color',
    docName: defaultName(),
    crop: null,
    exportOpts: { format: 'pdf', size: 'auto', quality: 'standard' },
    exportCache: null,
  };
  let nextId = 1;

  /* ================= helpers ================= */

  function defaultName() {
    const d = new Date();
    const p = n => String(n).padStart(2, '0');
    return `Scan ${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}.${p(d.getMinutes())}`;
  }

  const nextFrame = () => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
  const ctx2d = c => c.getContext('2d', { willReadFrequently: true });
  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

  function makeCanvas(w, h) {
    const c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(w));
    c.height = Math.max(1, Math.round(h));
    return c;
  }

  /** High-quality downscale (halving steps avoid aliasing). Returns src if already small. */
  function scaleCanvas(src, maxSide) {
    const s = Math.min(1, maxSide / Math.max(src.width, src.height));
    if (s >= 1) return src;
    const tw = Math.round(src.width * s), th = Math.round(src.height * s);
    let cur = src;
    while (cur.width / 2 > tw) {
      const half = makeCanvas(cur.width / 2, cur.height / 2);
      const hc = half.getContext('2d');
      hc.imageSmoothingQuality = 'high';
      hc.drawImage(cur, 0, 0, half.width, half.height);
      cur = half;
    }
    const out = makeCanvas(tw, th);
    const oc = out.getContext('2d');
    oc.imageSmoothingQuality = 'high';
    oc.drawImage(cur, 0, 0, tw, th);
    return out;
  }

  function rotateCanvas(src, turns) {
    turns = ((turns % 4) + 4) % 4;
    if (!turns) return src;
    const swap = turns % 2 === 1;
    const out = makeCanvas(swap ? src.height : src.width, swap ? src.width : src.height);
    const c = out.getContext('2d');
    c.translate(out.width / 2, out.height / 2);
    c.rotate(turns * Math.PI / 2);
    c.drawImage(src, -src.width / 2, -src.height / 2);
    return out;
  }

  const toBlob = (canvas, type, q) => new Promise((res, rej) =>
    canvas.toBlob(b => (b ? res(b) : rej(new Error('Encoding failed'))), type, q));

  let toastTimer = 0;
  function toast(msg, ms, action) {
    const t = $('#toast');
    t.textContent = msg;
    t.classList.toggle('has-action', !!action);
    if (action) {
      const b = document.createElement('button');
      b.className = 'toast-action';
      b.textContent = action.label;
      b.addEventListener('click', () => { t.classList.remove('show'); action.fn(); });
      t.appendChild(b);
    }
    t.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove('show'), ms || (action ? 5000 : 2600));
  }

  // When embedded (e.g. a sandboxed preview frame) live camera, downloads and
  // dialogs may be blocked: use the native camera picker and host save API.
  const embedded = (() => { try { return window.self !== window.top; } catch (e) { return true; } })();
  let hostDownloads = null;

  function setBusyText(text) { $('#busy-text').textContent = text; }
  async function withBusy(text, fn) {
    setBusyText(text);
    $('#busy').hidden = false;
    await nextFrame();
    try { return await fn(); } finally { $('#busy').hidden = true; }
  }

  function show(id) {
    document.querySelectorAll('.screen').forEach(s => s.classList.toggle('active', s.id === id));
  }
  const activeScreen = () => (document.querySelector('.screen.active') || {}).id;

  /* ================= loading images ================= */

  function loadViaImg(file) {
    return new Promise((resolve, reject) => {
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => { URL.revokeObjectURL(url); resolve(img); };
      img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('Unsupported image')); };
      img.src = url;
    });
  }

  async function fileToCanvas(file) {
    let src;
    try { src = await createImageBitmap(file, { imageOrientation: 'from-image' }); }
    catch (e) { src = await loadViaImg(file); }
    const w = src.naturalWidth || src.width, h = src.naturalHeight || src.height;
    const s = Math.min(1, MAX_SOURCE / Math.max(w, h));
    const c = makeCanvas(w * s, h * s);
    const cx = c.getContext('2d');
    cx.imageSmoothingQuality = 'high';
    cx.drawImage(src, 0, 0, c.width, c.height);
    if (src.close) src.close();
    return c;
  }

  async function handleFiles(fileList) {
    const files = [...fileList].filter(f => /^image\//.test(f.type) || /\.(jpe?g|png|webp|gif|bmp|heic|heif)$/i.test(f.name));
    if (!files.length) return;
    if (files.length === 1) {
      let canvas;
      try { canvas = await withBusy('Opening photo…', () => fileToCanvas(files[0])); }
      catch (e) { toast('Could not open that image'); return; }
      startNewScan(canvas);
      return;
    }
    let added = 0;
    await withBusy('Processing…', async () => {
      for (let i = 0; i < files.length; i++) {
        setBusyText(`Processing ${i + 1} of ${files.length}…`);
        await nextFrame();
        try {
          const c = await fileToCanvas(files[i]);
          const r = S.detect(c, c.width, c.height, { refine: true });
          state.pages.push(createPage(c, r.corners));
          added++;
        } catch (e) { console.warn(e); }
      }
    });
    renderHome();
    show('screen-home');
    toast(added ? `${added} pages added — tap a page to fine-tune` : 'Could not open those images');
  }

  function startNewScan(canvas) {
    const r = S.detect(canvas, canvas.width, canvas.height, { refine: true });
    openCrop({
      canvas,
      corners: r.corners,
      found: r.found,
      onDone: async (corners, src) => {
        const page = await withBusy('Enhancing…', async () => createPage(src, corners));
        state.pages.push(page);
        openEdit(state.pages.length - 1);
      },
      onCancel: () => { renderHome(); show('screen-home'); },
    });
  }

  /* ================= page model ================= */

  function createPage(src, corners) {
    const page = { id: nextId++, src, corners, filter: state.lastFilter, rotation: 0, brightness: 0, contrast: 0 };
    buildWarp(page);
    return page;
  }

  function buildWarp(page) {
    page.warped = S.warp(page.src, page.corners, MAX_WARP);
    page.base = scaleCanvas(page.warped, PREVIEW);
    page.fbase = scaleCanvas(page.base, FTHUMB);
    page.filtered = null; page.filteredKey = null;
    page.previewKey = null; page.fthumbs = null;
    renderPreview(page);
  }

  function finish(img, page) {
    S.filters.adjust(img, page.brightness, page.contrast);
    const c = makeCanvas(img.width, img.height);
    c.getContext('2d').putImageData(img, 0, 0);
    return rotateCanvas(c, page.rotation);
  }

  function renderPreview(page) {
    const key = [page.filter, page.brightness, page.contrast, page.rotation].join('|');
    if (page.previewKey === key) return;
    if (page.filteredKey !== page.filter) {
      const img = ctx2d(page.base).getImageData(0, 0, page.base.width, page.base.height);
      page.filtered = S.filters.apply(img, page.filter);
      page.filteredKey = page.filter;
    }
    const copy = new ImageData(new Uint8ClampedArray(page.filtered.data), page.filtered.width, page.filtered.height);
    page.preview = finish(copy, page);
    page.thumbURL = scaleCanvas(page.preview, THUMB).toDataURL('image/jpeg', 0.82);
    page.previewKey = key;
  }

  function renderFull(page, maxSide) {
    const base = scaleCanvas(page.warped, maxSide);
    const img = ctx2d(base).getImageData(0, 0, base.width, base.height);
    return finish(S.filters.apply(img, page.filter), page);
  }

  function filterThumbs(page) {
    if (page.fthumbs && page.fthumbsRot === page.rotation) return page.fthumbs;
    const img = ctx2d(page.fbase).getImageData(0, 0, page.fbase.width, page.fbase.height);
    page.fthumbs = {};
    for (const f of FILTERS) {
      const out = S.filters.apply(img, f.id);
      const c = makeCanvas(out.width, out.height);
      c.getContext('2d').putImageData(out, 0, 0);
      page.fthumbs[f.id] = rotateCanvas(c, page.rotation).toDataURL('image/jpeg', 0.8);
    }
    page.fthumbsRot = page.rotation;
    return page.fthumbs;
  }

  /* ================= home ================= */

  function renderHome() {
    const n = state.pages.length;
    const has = n > 0;
    $('#empty-state').hidden = has;
    $('#doc-view').hidden = !has;
    $('#dock').hidden = !has;
    $('#btn-export').hidden = !has;
    if (!has) return;
    $('#doc-name').value = state.docName;
    $('#page-count').textContent = `${n} page${n > 1 ? 's' : ''}`;
    const grid = $('#page-grid');
    grid.innerHTML = '';
    state.pages.forEach((p, i) => {
      const card = document.createElement('button');
      card.className = 'page-card';
      card.style.animationDelay = `${Math.min(i, 8) * 30}ms`;
      card.innerHTML = `
        <div class="thumb"><img alt="Page ${i + 1}" src="${p.thumbURL}"></div>
        <div class="page-meta"><b>Page ${i + 1}</b><span class="tag">${filterName(p.filter)}</span></div>`;
      card.addEventListener('click', () => openEdit(i));
      grid.appendChild(card);
    });
    const add = document.createElement('button');
    add.className = 'add-card';
    add.innerHTML = '<svg class="ic"><use href="#i-plus"/></svg>Add page';
    add.addEventListener('click', openCamera);
    grid.appendChild(add);
  }

  /* ================= camera ================= */

  const cam = { stream: null, raf: 0, last: 0, corners: null, miss: 0, stable: 0, auto: false, busy: false };
  const video = $('#cam-video');

  async function openCamera() {
    if (embedded || !navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      $('#camera-input').click();
      return;
    }
    try {
      cam.stream = await navigator.mediaDevices.getUserMedia({
        audio: false,
        video: { facingMode: { ideal: 'environment' }, width: { ideal: 1920 }, height: { ideal: 1440 } },
      });
    } catch (e) {
      toast('Camera not available — choose a photo instead');
      $('#camera-input').click();
      return;
    }
    video.srcObject = cam.stream;
    show('screen-camera');
    try { await video.play(); } catch (e) { /* autoplay handled by muted attr */ }
    cam.corners = null; cam.miss = 0; cam.stable = 0; cam.busy = false;
    updateCamHint();
    cancelAnimationFrame(cam.raf);
    cam.raf = requestAnimationFrame(camLoop);
  }

  function stopCamera() {
    cancelAnimationFrame(cam.raf);
    if (cam.stream) cam.stream.getTracks().forEach(t => t.stop());
    cam.stream = null;
    video.srcObject = null;
  }

  function camLoop(t) {
    cam.raf = requestAnimationFrame(camLoop);
    const vw = video.videoWidth, vh = video.videoHeight;
    if (vw && video.readyState >= 2 && t - cam.last > 110 && !cam.busy) {
      cam.last = t;
      const r = S.detect(video, vw, vh);
      if (r.found) {
        if (cam.corners) {
          let move = 0;
          r.corners.forEach((p, i) => { move = Math.max(move, dist(p, cam.corners[i])); });
          cam.stable = move / Math.max(vw, vh) < 0.025 ? cam.stable + 1 : 0;
          cam.corners = cam.corners.map((p, i) => ({
            x: p.x + (r.corners[i].x - p.x) * 0.6,
            y: p.y + (r.corners[i].y - p.y) * 0.6,
          }));
        } else {
          cam.corners = r.corners;
          cam.stable = 0;
        }
        cam.miss = 0;
      } else if (++cam.miss > 4) {
        cam.corners = null;
        cam.stable = 0;
      }
      updateCamHint();
      if (cam.auto && cam.stable >= 10) capture();
    }
    drawCamOverlay();
  }

  function updateCamHint() {
    const hint = $('#cam-hint');
    const found = !!cam.corners;
    hint.classList.toggle('ok', found);
    hint.textContent = !found ? 'Point at a document'
      : cam.auto ? (cam.stable >= 4 ? 'Hold steady…' : 'Document found')
      : 'Ready — tap to capture';
    $('#cam-shutter').classList.toggle('ready', found);
  }

  function drawCamOverlay() {
    const cv = $('#cam-overlay');
    const stage = $('#cam-stage');
    const dpr = window.devicePixelRatio || 1;
    const cw = stage.clientWidth, ch = stage.clientHeight;
    if (cv.width !== Math.round(cw * dpr) || cv.height !== Math.round(ch * dpr)) {
      cv.width = Math.round(cw * dpr); cv.height = Math.round(ch * dpr);
    }
    const c = cv.getContext('2d');
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    c.clearRect(0, 0, cw, ch);
    const vw = video.videoWidth, vh = video.videoHeight;
    if (!cam.corners || !vw) return;
    const s = Math.max(cw / vw, ch / vh);
    const ox = (cw - vw * s) / 2, oy = (ch - vh * s) / 2;
    const P = cam.corners.map(p => ({ x: ox + p.x * s, y: oy + p.y * s }));
    c.beginPath();
    P.forEach((p, i) => (i ? c.lineTo(p.x, p.y) : c.moveTo(p.x, p.y)));
    c.closePath();
    c.fillStyle = 'rgba(79, 70, 229, 0.22)';
    c.fill();
    c.lineWidth = 3;
    c.lineJoin = 'round';
    c.strokeStyle = cam.stable >= 4 ? '#34d399' : '#a5b4fc';
    c.stroke();
    c.fillStyle = '#fff';
    P.forEach(p => { c.beginPath(); c.arc(p.x, p.y, 6, 0, Math.PI * 2); c.fill(); });
  }

  async function capture() {
    const vw = video.videoWidth, vh = video.videoHeight;
    if (cam.busy || !vw) return;
    cam.busy = true;
    const flash = $('#cam-flash');
    flash.classList.remove('go'); void flash.offsetWidth; flash.classList.add('go');
    if (navigator.vibrate) navigator.vibrate(30);
    const c = makeCanvas(vw, vh);
    c.getContext('2d').drawImage(video, 0, 0, vw, vh);
    await new Promise(r => setTimeout(r, 160));
    stopCamera();
    startNewScan(c);
  }

  /* ================= crop ================= */

  function openCrop(opts) {
    state.crop = {
      canvas: opts.canvas,
      corners: opts.corners.map(p => ({ x: p.x, y: p.y })),
      onDone: opts.onDone,
      onCancel: opts.onCancel,
      drag: null,
      display: null,
    };
    show('screen-crop');
    layoutCrop();
    const badge = $('#crop-badge');
    badge.textContent = opts.found === true ? 'Edges detected ✓'
      : opts.found === false ? 'Couldn’t find edges — drag the corners' : '';
    clearTimeout(openCrop.t);
    openCrop.t = setTimeout(() => { badge.textContent = ''; }, 2800);
  }

  function layoutCrop() {
    const cr = state.crop;
    if (!cr) return;
    const stage = $('#crop-stage');
    const cw = stage.clientWidth, ch = stage.clientHeight;
    const dpr = window.devicePixelRatio || 1;
    const iw = cr.canvas.width, ih = cr.canvas.height;
    const pad = 30;
    const s = Math.min((cw - pad * 2) / iw, (ch - pad * 2) / ih);
    const ox = (cw - iw * s) / 2, oy = (ch - ih * s) / 2;
    cr.layout = { s, ox, oy, cw, ch };
    const need = Math.max(iw, ih) * s * dpr;
    if (!cr.display || Math.max(cr.display.width, cr.display.height) < need * 0.9) {
      cr.display = scaleCanvas(cr.canvas, Math.ceil(need));
    }
    const cv = $('#crop-canvas');
    cv.width = Math.round(cw * dpr); cv.height = Math.round(ch * dpr);
    const c = cv.getContext('2d');
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    c.imageSmoothingQuality = 'high';
    c.drawImage(cr.display, ox, oy, iw * s, ih * s);
    $('#crop-svg').setAttribute('viewBox', `0 0 ${cw} ${ch}`);
    drawCropOverlay();
  }

  function quadValid(q) {
    if (!S.isConvex(q)) return false;
    for (let i = 0; i < 4; i++) if (dist(q[i], q[(i + 1) % 4]) < 10) return false;
    return true;
  }

  function drawCropOverlay() {
    const cr = state.crop;
    const { s, ox, oy, cw, ch } = cr.layout;
    const P = cr.corners.map(p => ({ x: ox + p.x * s, y: oy + p.y * s }));
    const valid = quadValid(cr.corners);
    const pts = P.map(p => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
    let html = `<path class="crop-mask" d="M0 0H${cw}V${ch}H0Z M${P.map(p => `${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' L')}Z"/>`;
    html += `<polygon class="crop-quad${valid ? '' : ' bad'}" points="${pts}"/>`;
    for (let i = 0; i < 4; i++) {
      const a = P[i], b = P[(i + 1) % 4];
      const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
      const deg = Math.atan2(b.y - a.y, b.x - a.x) * 180 / Math.PI;
      html += `<rect class="handle-edge" x="-13" y="-4.5" width="26" height="9" rx="4.5" transform="translate(${mx.toFixed(1)} ${my.toFixed(1)}) rotate(${deg.toFixed(1)})"/>`;
    }
    P.forEach((p, i) => {
      const active = cr.drag && cr.drag.type === 'corner' && cr.drag.i === i;
      html += `<g class="${active ? 'handle-active' : ''}" transform="translate(${p.x.toFixed(1)} ${p.y.toFixed(1)})">
        <circle class="handle-corner" r="${active ? 19 : 15}"/><circle class="handle-corner-dot" r="4"/></g>`;
    });
    $('#crop-svg').innerHTML = html;
    $('#crop-next').disabled = !valid;
  }

  function cropLocal(e) {
    const r = $('#crop-svg').getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  }
  function toImg(pt) {
    const { s, ox, oy } = state.crop.layout;
    return { x: (pt.x - ox) / s, y: (pt.y - oy) / s };
  }
  function clampImg(p) {
    const { width: w, height: h } = state.crop.canvas;
    return { x: Math.max(0, Math.min(w, p.x)), y: Math.max(0, Math.min(h, p.y)) };
  }

  function initCropPointer() {
    const svg = $('#crop-svg');
    svg.addEventListener('pointerdown', e => {
      const cr = state.crop;
      if (!cr) return;
      const pt = cropLocal(e);
      const { s, ox, oy } = cr.layout;
      const P = cr.corners.map(p => ({ x: ox + p.x * s, y: oy + p.y * s }));
      const touch = e.pointerType === 'touch';
      let best = null, bestD = touch ? 44 : 30;
      P.forEach((p, i) => { const d = dist(p, pt); if (d < bestD) { bestD = d; best = { type: 'corner', i }; } });
      if (!best) {
        bestD = touch ? 34 : 24;
        for (let i = 0; i < 4; i++) {
          const a = P[i], b = P[(i + 1) % 4];
          const d = dist({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }, pt);
          if (d < bestD) { bestD = d; best = { type: 'edge', i }; }
        }
      }
      if (!best) return;
      e.preventDefault();
      svg.setPointerCapture(e.pointerId);
      const ip = toImg(pt);
      if (best.type === 'corner') {
        const c = cr.corners[best.i];
        best.off = { x: c.x - ip.x, y: c.y - ip.y };
      } else {
        best.last = ip;
      }
      cr.drag = best;
      onCropMove(pt);
    });
    svg.addEventListener('pointermove', e => {
      if (state.crop && state.crop.drag) onCropMove(cropLocal(e));
    });
    const end = () => {
      if (!state.crop || !state.crop.drag) return;
      state.crop.drag = null;
      $('#crop-loupe').classList.remove('show');
      drawCropOverlay();
    };
    svg.addEventListener('pointerup', end);
    svg.addEventListener('pointercancel', end);
  }

  function onCropMove(pt) {
    const cr = state.crop;
    const d = cr.drag;
    const ip = toImg(pt);
    if (d.type === 'corner') {
      cr.corners[d.i] = clampImg({ x: ip.x + d.off.x, y: ip.y + d.off.y });
      drawLoupe(cr.corners[d.i], pt);
    } else {
      const dx = ip.x - d.last.x, dy = ip.y - d.last.y;
      for (const k of [d.i, (d.i + 1) % 4]) {
        cr.corners[k] = clampImg({ x: cr.corners[k].x + dx, y: cr.corners[k].y + dy });
      }
      d.last = ip;
    }
    drawCropOverlay();
  }

  function drawLoupe(center, screenPt) {
    const cr = state.crop;
    const L = $('#crop-loupe');
    const size = L.width;
    const cssSize = 130;
    const srcSize = cssSize / (cr.layout.s * 3);
    const c = L.getContext('2d');
    c.fillStyle = '#000';
    c.fillRect(0, 0, size, size);
    const sx = center.x - srcSize / 2, sy = center.y - srcSize / 2;
    c.imageSmoothingQuality = 'high';
    c.drawImage(cr.canvas, sx, sy, srcSize, srcSize, 0, 0, size, size);
    const k = size / srcSize;
    c.beginPath();
    cr.corners.forEach((p, i) => {
      const x = (p.x - sx) * k, y = (p.y - sy) * k;
      i ? c.lineTo(x, y) : c.moveTo(x, y);
    });
    c.closePath();
    c.strokeStyle = '#818cf8';
    c.lineWidth = 4;
    c.stroke();
    c.strokeStyle = '#fff';
    c.lineWidth = 2;
    c.beginPath();
    c.moveTo(size / 2 - 18, size / 2); c.lineTo(size / 2 + 18, size / 2);
    c.moveTo(size / 2, size / 2 - 18); c.lineTo(size / 2, size / 2 + 18);
    c.stroke();
    const nearLeftTop = screenPt.x < cr.layout.cw / 2 && screenPt.y < 190;
    L.classList.toggle('right', nearLeftTop);
    L.classList.add('show');
  }

  function cropRotate() {
    const cr = state.crop;
    const src = cr.canvas;
    const h = src.height;
    cr.canvas = rotateCanvas(src, 1);
    cr.display = null;
    // clockwise rotation maps (x, y) → (h - y, x)
    cr.corners = S.orderCorners(cr.corners.map(p => ({ x: h - p.y, y: p.x })));
    layoutCrop();
  }

  function initCropButtons() {
    $('#crop-back').addEventListener('click', () => {
      const cr = state.crop;
      state.crop = null;
      if (cr && cr.onCancel) cr.onCancel();
    });
    $('#crop-next').addEventListener('click', async () => {
      const cr = state.crop;
      if (!cr || !quadValid(cr.corners)) return;
      state.crop = null;
      await cr.onDone(cr.corners, cr.canvas);
    });
    $('#crop-auto').addEventListener('click', () => {
      const cr = state.crop;
      const r = S.detect(cr.canvas, cr.canvas.width, cr.canvas.height, { refine: true });
      cr.corners = r.corners;
      drawCropOverlay();
      toast(r.found ? 'Edges detected' : 'Couldn’t find clear edges');
    });
    $('#crop-full').addEventListener('click', () => {
      const cr = state.crop;
      cr.corners = S.defaultCorners(cr.canvas.width, cr.canvas.height, 0);
      drawCropOverlay();
    });
    $('#crop-rotate').addEventListener('click', cropRotate);
    initCropPointer();
  }

  /* ================= edit ================= */

  const curPage = () => state.pages[state.current];

  function openEdit(i) {
    state.current = i;
    $('#adjust-panel').hidden = true;
    $('#edit-adjust').classList.remove('on');
    show('screen-edit');
    renderEdit();
  }

  function renderEdit() {
    const page = curPage();
    if (!page) return;
    const n = state.pages.length;
    $('#edit-title').textContent = n > 1 ? `Page ${state.current + 1} of ${n}` : 'Your scan';
    $('#edit-prev').disabled = state.current === 0;
    $('#edit-next').disabled = state.current >= n - 1;
    $('#edit-apply-all').hidden = n < 2;
    $('#adj-brightness').value = page.brightness;
    $('#adj-contrast').value = page.contrast;
    $('#adj-brightness-v').textContent = page.brightness;
    $('#adj-contrast-v').textContent = page.contrast;
    drawEditCanvas(page);
    renderFilterStrip(page);
  }

  function drawEditCanvas(page) {
    const c = $('#edit-canvas');
    c.width = page.preview.width;
    c.height = page.preview.height;
    c.getContext('2d').drawImage(page.preview, 0, 0);
  }

  function renderFilterStrip(page) {
    const thumbs = filterThumbs(page);
    const strip = $('#filter-strip');
    strip.innerHTML = '';
    FILTERS.forEach(f => {
      const b = document.createElement('button');
      b.className = 'filter' + (page.filter === f.id ? ' on' : '');
      b.setAttribute('role', 'radio');
      b.setAttribute('aria-checked', page.filter === f.id);
      b.innerHTML = `<span class="fthumb"><img alt="" src="${thumbs[f.id]}"></span>${f.name}`;
      b.addEventListener('click', () => {
        if (page.filter === f.id) return;
        state.lastFilter = f.id;
        strip.querySelectorAll('.filter').forEach(el => {
          const on = el === b;
          el.classList.toggle('on', on);
          el.setAttribute('aria-checked', on);
        });
        updatePage(p => { p.filter = f.id; });
      });
      strip.appendChild(b);
    });
  }

  let updating = false, pendingUpdate = false;
  async function updatePage(mutate) {
    const page = curPage();
    if (mutate) mutate(page);
    if (updating) { pendingUpdate = true; return; }
    updating = true;
    const spinner = $('#edit-spinner');
    const slow = page.filteredKey !== page.filter;
    if (slow) { spinner.classList.add('show'); $('#edit-canvas').style.opacity = 0.6; await nextFrame(); }
    do {
      pendingUpdate = false;
      renderPreview(curPage());
      drawEditCanvas(curPage());
      if (pendingUpdate) await nextFrame();
    } while (pendingUpdate);
    spinner.classList.remove('show');
    $('#edit-canvas').style.opacity = 1;
    updating = false;
  }

  function initEdit() {
    $('#edit-back').addEventListener('click', goHome);
    $('#edit-done').addEventListener('click', goHome);
    $('#edit-prev').addEventListener('click', () => { if (state.current > 0) openEdit(state.current - 1); });
    $('#edit-next').addEventListener('click', () => { if (state.current < state.pages.length - 1) openEdit(state.current + 1); });

    $('#edit-rotate').addEventListener('click', async () => {
      await updatePage(p => { p.rotation = (p.rotation + 1) % 4; });
      renderFilterStrip(curPage());
    });

    $('#edit-crop').addEventListener('click', () => {
      const idx = state.current;
      const page = curPage();
      openCrop({
        canvas: page.src,
        corners: page.corners,
        onDone: async (corners, src) => {
          await withBusy('Applying crop…', async () => {
            page.src = src;
            page.corners = corners;
            buildWarp(page);
          });
          openEdit(idx);
        },
        onCancel: () => openEdit(idx),
      });
    });

    $('#edit-adjust').addEventListener('click', () => {
      const panel = $('#adjust-panel');
      panel.hidden = !panel.hidden;
      $('#edit-adjust').classList.toggle('on', !panel.hidden);
    });
    for (const key of ['brightness', 'contrast']) {
      const input = $(`#adj-${key}`);
      input.addEventListener('input', () => {
        const v = Number(input.value);
        $(`#adj-${key}-v`).textContent = v;
        updatePage(p => { p[key] = v; });
      });
    }
    $('#adj-reset').addEventListener('click', () => {
      updatePage(p => { p.brightness = 0; p.contrast = 0; });
      $('#adj-brightness').value = 0; $('#adj-contrast').value = 0;
      $('#adj-brightness-v').textContent = 0; $('#adj-contrast-v').textContent = 0;
    });

    $('#edit-apply-all').addEventListener('click', async () => {
      const src = curPage();
      await withBusy('Applying to all pages…', async () => {
        for (const p of state.pages) {
          if (p === src) continue;
          p.filter = src.filter; p.brightness = src.brightness; p.contrast = src.contrast;
          renderPreview(p);
          await nextFrame();
        }
      });
      toast(`“${filterName(src.filter)}” applied to all ${state.pages.length} pages`);
    });

    $('#edit-delete').addEventListener('click', () => {
      const idx = state.current;
      const [removed] = state.pages.splice(idx, 1);
      const undo = { label: 'Undo', fn: () => { state.pages.splice(idx, 0, removed); openEdit(idx); } };
      if (!state.pages.length) goHome();
      else openEdit(Math.min(idx, state.pages.length - 1));
      toast('Page deleted', 0, undo);
    });

    // swipe between pages
    const stage = $('#edit-stage');
    let sx = null, sy = 0;
    stage.addEventListener('pointerdown', e => { sx = e.clientX; sy = e.clientY; });
    stage.addEventListener('pointerup', e => {
      if (sx == null) return;
      const dx = e.clientX - sx, dy = e.clientY - sy;
      sx = null;
      if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.5) {
        if (dx < 0) $('#edit-next').click(); else $('#edit-prev').click();
      }
    });
  }

  function goHome() {
    renderHome();
    show('screen-home');
  }

  /* ================= export ================= */

  function canShareFiles() {
    if (embedded) return false;
    try {
      return !!(navigator.canShare && navigator.canShare({ files: [new File(['x'], 'x.pdf', { type: 'application/pdf' })] }));
    } catch (e) { return false; }
  }

  function openExport() {
    if (!state.pages.length) return;
    $('#export-name').value = state.docName;
    syncExportUI();
    $('#export-share').hidden = !canShareFiles();
    $('#export-sheet').hidden = false;
  }
  function closeExport() { $('#export-sheet').hidden = true; }

  function syncExportUI() {
    const o = state.exportOpts;
    for (const [id, key] of [['#export-format', 'format'], ['#export-size', 'size'], ['#export-quality', 'quality']]) {
      $(id).querySelectorAll('button').forEach(b => b.classList.toggle('on', b.dataset.v === o[key]));
    }
    $('#export-size-field').hidden = o.format !== 'pdf';
    const n = state.pages.length;
    const fmt = o.format.toUpperCase();
    $('#export-summary').textContent = o.format === 'pdf'
      ? `${n} page${n > 1 ? 's' : ''} → 1 PDF file`
      : `${n} page${n > 1 ? 's' : ''} → ${n} ${fmt} image${n > 1 ? 's' : ''}`;
  }

  function safeName(s) {
    return (s || '').replace(/[\\/:*?"<>|]+/g, '-').trim() || 'Scan';
  }

  function exportKey() {
    return JSON.stringify([state.exportOpts, $('#export-name').value,
      state.pages.map(p => [p.id, p.previewKey, p.corners.map(c => [c.x | 0, c.y | 0])])]);
  }

  async function buildExportFiles() {
    const key = exportKey();
    if (state.exportCache && state.exportCache.key === key) return state.exportCache.files;
    const { format, size, quality } = state.exportOpts;
    const maxSide = quality === 'high' ? MAX_WARP : 2000;
    const q = quality === 'high' ? 0.92 : 0.82;
    const name = safeName($('#export-name').value);
    const n = state.pages.length;
    const files = [];
    const images = [];
    for (let i = 0; i < n; i++) {
      setBusyText(`Rendering page ${i + 1} of ${n}…`);
      await nextFrame();
      const canvas = renderFull(state.pages[i], maxSide);
      if (format === 'pdf') {
        const blob = await toBlob(canvas, 'image/jpeg', q);
        images.push({ jpeg: new Uint8Array(await blob.arrayBuffer()), width: canvas.width, height: canvas.height });
      } else {
        const type = format === 'png' ? 'image/png' : 'image/jpeg';
        const blob = await toBlob(canvas, type, q);
        const fname = n > 1 ? `${name}-${i + 1}.${format}` : `${name}.${format}`;
        files.push(new File([blob], fname, { type }));
      }
    }
    if (format === 'pdf') {
      setBusyText('Building PDF…');
      await nextFrame();
      files.push(new File([S.makePdf(images, size)], `${name}.pdf`, { type: 'application/pdf' }));
    }
    state.exportCache = { key, files };
    return files;
  }

  function download(file) {
    const url = URL.createObjectURL(file);
    const a = document.createElement('a');
    a.href = url;
    a.download = file.name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 30000);
  }

  function initExport() {
    for (const [id, key] of [['#export-format', 'format'], ['#export-size', 'size'], ['#export-quality', 'quality']]) {
      $(id).addEventListener('click', e => {
        const b = e.target.closest('button');
        if (!b) return;
        state.exportOpts[key] = b.dataset.v;
        syncExportUI();
      });
    }
    $('#export-name').addEventListener('input', e => {
      state.docName = e.target.value;
      $('#doc-name').value = state.docName;
    });
    $('#export-close').addEventListener('click', closeExport);
    $('#export-sheet').addEventListener('click', e => { if (e.target.id === 'export-sheet') closeExport(); });

    $('#export-save').addEventListener('click', async () => {
      try {
        const files = await withBusy('Preparing…', buildExportFiles);
        for (let i = 0; i < files.length; i++) {
          if (hostDownloads) {
            try { await hostDownloads.save({ filename: files[i].name, data: files[i] }); }
            catch (err) {
              if (err && err.code === 'declined') { toast('Save cancelled'); return; }
              throw new Error(err && err.message || 'could not save');
            }
          } else {
            download(files[i]);
            if (i < files.length - 1) await new Promise(r => setTimeout(r, 300));
          }
        }
        closeExport();
        toast(files.length > 1 ? `Saved ${files.length} files ✓` : `Saved ${files[0].name} ✓`);
      } catch (e) {
        console.error(e);
        toast('Export failed: ' + e.message);
      }
    });

    $('#export-share').addEventListener('click', async () => {
      let files;
      try { files = await withBusy('Preparing…', buildExportFiles); }
      catch (e) { toast('Export failed: ' + e.message); return; }
      try {
        await navigator.share({ files, title: safeName($('#export-name').value) });
        closeExport();
      } catch (e) {
        if (e.name === 'NotAllowedError') toast('Ready — tap Share again');
        else if (e.name !== 'AbortError') toast('Sharing failed — use Save instead');
      }
    });
  }

  /* ================= wiring ================= */

  function init() {
    document.addEventListener('click', e => {
      const el = e.target.closest('[data-action]');
      if (!el) return;
      const a = el.dataset.action;
      if (a === 'camera') openCamera();
      else if (a === 'import') $('#file-input').click();
      else if (a === 'export') openExport();
    });
    $('#btn-export').addEventListener('click', openExport);
    $('#doc-name').addEventListener('input', e => { state.docName = e.target.value; });

    for (const id of ['#file-input', '#camera-input']) {
      $(id).addEventListener('change', e => {
        const files = e.target.files;
        if (files && files.length) handleFiles(files);
        e.target.value = '';
      });
    }

    $('#cam-close').addEventListener('click', () => { stopCamera(); goHome(); });
    $('#cam-shutter').addEventListener('click', capture);
    $('#cam-gallery').addEventListener('click', () => { stopCamera(); goHome(); $('#file-input').click(); });
    $('#cam-auto').addEventListener('click', e => {
      cam.auto = !cam.auto;
      cam.stable = 0;
      e.currentTarget.setAttribute('aria-pressed', cam.auto);
      updateCamHint();
      toast(cam.auto ? 'Auto-capture on — hold steady over a page' : 'Auto-capture off', 1800);
    });

    initCropButtons();
    initEdit();
    initExport();

    window.addEventListener('resize', () => { if (activeScreen() === 'screen-crop') layoutCrop(); });
    document.addEventListener('keydown', e => {
      if (e.target.tagName === 'INPUT' && e.target.type !== 'range') return;
      const scr = activeScreen();
      if (e.key === 'Escape') {
        if (!$('#export-sheet').hidden) closeExport();
        else if (scr === 'screen-edit') goHome();
        else if (scr === 'screen-crop') $('#crop-back').click();
        else if (scr === 'screen-camera') $('#cam-close').click();
      } else if (scr === 'screen-edit' && e.key === 'ArrowLeft') $('#edit-prev').click();
      else if (scr === 'screen-edit' && e.key === 'ArrowRight') $('#edit-next').click();
      else if (scr === 'screen-camera' && (e.key === ' ' || e.key === 'Enter')) { e.preventDefault(); capture(); }
    });
    document.addEventListener('visibilitychange', () => {
      if (document.hidden && activeScreen() === 'screen-camera') { stopCamera(); goHome(); }
    });

    if (window.claude && typeof window.claude.use === 'function') {
      window.claude.use('downloads').then(d => { hostDownloads = d; }).catch(() => {});
    }
    if (!embedded && 'serviceWorker' in navigator && /^https?:$/.test(location.protocol)) {
      navigator.serviceWorker.register('sw.js').catch(() => {});
    }
    renderHome();
  }

  // exposed for automated testing
  window.ClearScan = { state, handleFiles, openEdit, openExport, buildExportFiles };

  init();
})();
