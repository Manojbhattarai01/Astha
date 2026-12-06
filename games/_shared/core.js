/* ===== Shared core: sound engine, UI helpers, storage, confetti ===== */
(function () {
  'use strict';
  const GAME_ID = document.documentElement.dataset.game || 'game';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));

  /* ---------- Storage ---------- */
  const store = {
    get(key, def) {
      try { const v = localStorage.getItem(GAME_ID + ':' + key); return v == null ? def : JSON.parse(v); } catch (e) { return def; }
    },
    set(key, val) { try { localStorage.setItem(GAME_ID + ':' + key, JSON.stringify(val)); } catch (e) { /* private mode */ } }
  };

  /* ---------- Sound engine (Web Audio synth, no files needed) ---------- */
  let ctx = null, master = null;
  let soundOn = (function () { try { return localStorage.getItem('pg:sound') !== 'off'; } catch (e) { return true; } })();
  function ac() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0.6;
      master.connect(ctx.destination);
    }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }
  function tone(freq, dur, type, vol, when, slideTo) {
    const c = ac(); if (!c) return;
    const t = c.currentTime + (when || 0);
    const o = c.createOscillator(), g = c.createGain();
    o.type = type || 'sine';
    o.frequency.setValueAtTime(freq, t);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol || 0.2, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(master);
    o.start(t); o.stop(t + dur + 0.02);
  }
  let noiseBuf = null;
  function noise(dur, vol, freq, when, type, sweepTo) {
    const c = ac(); if (!c) return;
    if (!noiseBuf) {
      noiseBuf = c.createBuffer(1, c.sampleRate, c.sampleRate);
      const d = noiseBuf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    const t = c.currentTime + (when || 0);
    const s = c.createBufferSource(); s.buffer = noiseBuf;
    const f = c.createBiquadFilter(); f.type = type || 'lowpass'; f.frequency.setValueAtTime(freq || 2000, t);
    if (sweepTo) f.frequency.exponentialRampToValueAtTime(sweepTo, t + dur);
    const g = c.createGain();
    g.gain.setValueAtTime(vol || 0.2, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f); f.connect(g); g.connect(master);
    s.start(t); s.stop(t + dur + 0.02);
  }
  const notes = (arr, type, vol, step) => arr.forEach((f, i) => tone(f, step * 1.8, type, vol, i * step));
  const SFX = {
    tap: () => tone(720, 0.05, 'triangle', 0.12),
    select: () => tone(880, 0.07, 'sine', 0.15, 0, 1200),
    pop: () => tone(420, 0.09, 'sine', 0.25, 0, 880),
    place: () => { tone(200, 0.1, 'sine', 0.35, 0, 90); noise(0.05, 0.12, 1800); },
    clack: () => { noise(0.04, 0.35, 3500, 0, 'bandpass'); tone(1400, 0.03, 'square', 0.05); },
    flip: () => noise(0.16, 0.18, 800, 0, 'bandpass', 4000),
    mark: () => tone(520, 0.05, 'triangle', 0.1, 0, 380),
    erase: () => noise(0.08, 0.12, 1200, 0, 'highpass'),
    error: () => { tone(240, 0.12, 'square', 0.08); tone(170, 0.2, 'square', 0.08, 0.1); },
    good: () => notes([660, 990], 'triangle', 0.14, 0.07),
    success: () => notes([523, 659, 784, 1047], 'triangle', 0.15, 0.08),
    win: () => { notes([523, 659, 784, 1047, 784, 1047, 1319], 'triangle', 0.16, 0.11); tone(262, 0.8, 'sine', 0.12, 0.33); },
    lose: () => notes([392, 330, 262, 196], 'sawtooth', 0.07, 0.16),
    boom: () => { noise(0.7, 0.5, 900, 0, 'lowpass', 60); tone(90, 0.5, 'sine', 0.4, 0, 30); },
    splash: () => { noise(0.35, 0.22, 3000, 0, 'highpass', 600); tone(300, 0.15, 'sine', 0.06, 0, 150); },
    capture: () => { noise(0.06, 0.35, 2500, 0, 'bandpass'); tone(300, 0.12, 'triangle', 0.18, 0.02, 160); },
    check: () => { tone(880, 0.1, 'square', 0.08); tone(1175, 0.16, 'square', 0.08, 0.1); },
    tick: () => tone(1500, 0.02, 'square', 0.04),
    coin: () => { tone(988, 0.08, 'square', 0.08); tone(1319, 0.25, 'square', 0.08, 0.08); },
    whoosh: () => noise(0.25, 0.15, 400, 0, 'bandpass', 3000),
    key: () => { tone(1100 + Math.random() * 200, 0.03, 'triangle', 0.08); noise(0.02, 0.08, 4000, 0, 'highpass'); },
    reveal: (i) => tone(500 + (i || 0) * 90, 0.12, 'triangle', 0.13)
  };
  const sound = {
    get on() { return soundOn; },
    play(name, arg) { if (!soundOn) return; try { SFX[name] && SFX[name](arg); } catch (e) { } },
    toggle() {
      soundOn = !soundOn;
      try { localStorage.setItem('pg:sound', soundOn ? 'on' : 'off'); } catch (e) { }
      syncSoundBtn();
      if (soundOn) { ac(); SFX.pop(); }
      return soundOn;
    }
  };
  function syncSoundBtn() {
    $$('.sound-btn').forEach(b => {
      b.classList.toggle('muted', !soundOn);
      b.setAttribute('aria-pressed', soundOn ? 'true' : 'false');
      b.setAttribute('aria-label', soundOn ? 'Sound on (tap to mute)' : 'Sound off (tap to unmute)');
    });
  }
  // unlock audio on first gesture (iOS)
  const unlock = () => { if (soundOn) ac(); window.removeEventListener('pointerdown', unlock); };
  window.addEventListener('pointerdown', unlock);

  /* ---------- Haptics ---------- */
  const vibrate = (ms) => { try { if (soundOn && navigator.vibrate) navigator.vibrate(ms); } catch (e) { } };

  /* ---------- Screens ---------- */
  function show(id) {
    $$('.screen').forEach(s => s.classList.toggle('active', s.id === id));
    window.scrollTo({ top: 0 });
  }

  /* ---------- Modal ---------- */
  let modalStack = [];
  function modal(html, opts) {
    opts = opts || {};
    const back = document.createElement('div');
    back.className = 'modal-back';
    back.innerHTML = '<div class="modal ' + (opts.cls || '') + '" role="dialog" aria-modal="true">' + html + '</div>';
    document.body.appendChild(back);
    modalStack.push(back);
    if (opts.dismissable !== false) back.addEventListener('click', e => { if (e.target === back) closeModal(back); });
    back.querySelectorAll('[data-close]').forEach(b => b.addEventListener('click', () => { sound.play('tap'); closeModal(back); }));
    const first = back.querySelector('button'); if (first) setTimeout(() => first.focus({ preventScroll: true }), 50);
    return back;
  }
  function closeModal(el) {
    el = el || modalStack[modalStack.length - 1];
    if (!el) return;
    modalStack = modalStack.filter(m => m !== el);
    el.remove();
  }
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && modalStack.length) closeModal(); });

  /* ---------- Toast ---------- */
  let toastWrap;
  function toast(msg, ms) {
    if (!toastWrap) { toastWrap = document.createElement('div'); toastWrap.className = 'toast-wrap'; toastWrap.setAttribute('aria-live', 'polite'); document.body.appendChild(toastWrap); }
    const t = document.createElement('div'); t.className = 'toast'; t.textContent = msg;
    toastWrap.appendChild(t);
    setTimeout(() => { t.classList.add('out'); setTimeout(() => t.remove(), 320); }, ms || 1800);
  }

  /* ---------- Pass-and-play cover ---------- */
  function passScreen(title, sub, btnText) {
    return new Promise(res => {
      const d = document.createElement('div');
      d.className = 'pass-screen';
      d.innerHTML = '<div class="inner"><div class="hand">🤝</div><h2>' + title + '</h2><p>' + (sub || '') + '</p><button class="btn">' + (btnText || "I'm ready") + '</button></div>';
      document.body.appendChild(d);
      sound.play('whoosh');
      d.querySelector('button').addEventListener('click', () => { sound.play('pop'); d.remove(); res(); });
    });
  }

  /* ---------- Confetti ---------- */
  function confetti(n) {
    let cv = $('#confetti');
    if (!cv) { cv = document.createElement('canvas'); cv.id = 'confetti'; document.body.appendChild(cv); }
    const c = cv.getContext('2d');
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    cv.width = innerWidth * dpr; cv.height = innerHeight * dpr; c.scale(dpr, dpr);
    const colors = ['#f28c6b', '#ffd23f', '#3bb273', '#4c8dff', '#ff6b8b', '#9b6bff', '#2ec4b6'];
    const parts = [];
    for (let i = 0; i < (n || 160); i++) {
      parts.push({
        x: innerWidth / 2 + (Math.random() - .5) * 120, y: innerHeight * 0.35,
        vx: (Math.random() - .5) * 16, vy: -Math.random() * 16 - 4,
        s: 6 + Math.random() * 7, r: Math.random() * 6, vr: (Math.random() - .5) * .4,
        col: colors[i % colors.length], shape: i % 3
      });
    }
    let frame = 0;
    (function loop() {
      c.clearRect(0, 0, innerWidth, innerHeight);
      parts.forEach(p => {
        p.vy += 0.38; p.vx *= 0.99; p.x += p.vx; p.y += p.vy; p.r += p.vr;
        c.save(); c.translate(p.x, p.y); c.rotate(p.r); c.fillStyle = p.col;
        if (p.shape === 0) c.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2);
        else if (p.shape === 1) { c.beginPath(); c.arc(0, 0, p.s / 2.4, 0, 7); c.fill(); }
        else { c.beginPath(); c.moveTo(0, -p.s / 2); c.lineTo(p.s / 2, p.s / 2); c.lineTo(-p.s / 2, p.s / 2); c.fill(); }
        c.restore();
      });
      if (++frame < 240) requestAnimationFrame(loop); else c.clearRect(0, 0, innerWidth, innerHeight);
    })();
  }

  /* ---------- Random helpers ---------- */
  function rng(seed) { // mulberry32
    let a = seed >>> 0;
    return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  }
  function shuffle(arr, rand) { rand = rand || Math.random; for (let i = arr.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [arr[i], arr[j]] = [arr[j], arr[i]]; } return arr; }
  const pick = (arr, rand) => arr[Math.floor((rand || Math.random)() * arr.length)];
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  function todayKey() { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
  function daySeed() { const d = new Date(); return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate(); }
  function fmtTime(s) { s = Math.max(0, Math.floor(s)); const m = Math.floor(s / 60); return m + ':' + String(s % 60).padStart(2, '0'); }

  /* ---------- Segmented controls ---------- */
  function seg(el, onChange) {
    el.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return;
      el.querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b));
      sound.play('tap');
      onChange && onChange(b.dataset.v);
    });
    return () => (el.querySelector('.on') || {}).dataset.v;
  }
  function setSeg(el, v) { el.querySelectorAll('button').forEach(x => x.classList.toggle('on', x.dataset.v === String(v))); }

  /* ---------- Help modal from #howto ---------- */
  function openHelp() {
    const h = $('#howto');
    if (!h) return;
    sound.play('pop');
    modal('<h2>How to play</h2>' + h.innerHTML + '<div class="actions"><button class="btn" data-close>Got it!</button></div>', { cls: 'help' });
  }

  /* ---------- Wire up common buttons ---------- */
  document.addEventListener('DOMContentLoaded', () => {
    syncSoundBtn();
    $$('.sound-btn').forEach(b => b.addEventListener('click', () => sound.toggle()));
    $$('.help-btn').forEach(b => b.addEventListener('click', openHelp));
  });

  // Offline support when served over http(s)
  if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) {
    window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => { }));
  }

  window.G = { $, $$, store, sound, vibrate, show, modal, closeModal, toast, passScreen, confetti, rng, shuffle, pick, sleep, todayKey, daySeed, fmtTime, seg, setSeg, openHelp };
})();
