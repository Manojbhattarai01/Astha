// Board Games — search, category filter, fullscreen
(function () {
  var grid = document.getElementById('game-grid');
  if (grid) {
    var search = document.getElementById('game-search');
    var filters = document.getElementById('game-filters');
    var noResults = document.getElementById('no-results');
    var cat = '';

    function apply() {
      var q = search ? search.value.trim().toLowerCase() : '';
      var shown = 0;
      grid.querySelectorAll('.game-card').forEach(function (card) {
        var ok = (!q || card.dataset.title.indexOf(q) !== -1) && (!cat || card.dataset.cat.indexOf('|' + cat + '|') !== -1);
        card.hidden = !ok;
        if (ok) shown++;
      });
      // Hide in-grid ads while filtering so the grid stays tidy.
      grid.querySelectorAll('.ad-grid').forEach(function (ad) { ad.hidden = !!(q || cat); });
      if (noResults) noResults.hidden = shown > 0;
    }

    if (search) search.addEventListener('input', apply);
    if (filters) {
      filters.addEventListener('click', function (e) {
        var btn = e.target.closest('.chip');
        if (!btn) return;
        filters.querySelectorAll('.chip').forEach(function (c) { c.classList.remove('active'); });
        btn.classList.add('active');
        cat = btn.dataset.cat;
        apply();
      });
    }
  }

  document.querySelectorAll('.main-nav a').forEach(function (a) {
    a.addEventListener('click', function () { document.body.classList.remove('nav-open'); });
  });
})();

// Fullscreen: real fullscreen where the browser allows it (Android, desktop, iPad),
// otherwise (iPhone Safari) the game is stretched over the whole screen.
function bgFrame() { return document.getElementById('game-frame'); }
function bgIsNative() { return !!(document.fullscreenElement || document.webkitFullscreenElement); }
function bgPseudo(on) {
  document.body.classList.toggle('pseudo-full', on);
  if (on) { window.scrollTo(0, 0); history.pushState({ bgfs: 1 }, ''); }
}
function bgFullscreen() {
  var el = bgFrame();
  if (!el) return;
  if (bgIsNative()) {
    (document.exitFullscreen || document.webkitExitFullscreen).call(document);
    return;
  }
  if (document.body.classList.contains('pseudo-full')) {
    if (history.state && history.state.bgfs) history.back(); else bgPseudo(false);
    return;
  }
  var req = el.requestFullscreen || el.webkitRequestFullscreen;
  var allowed = document.fullscreenEnabled || document.webkitFullscreenEnabled;
  if (req && allowed) {
    try {
      var p = req.call(el);
      if (p && p.catch) p.catch(function () { bgPseudo(true); });
      if (screen.orientation && screen.orientation.lock) { screen.orientation.lock('any').catch(function () {}); }
    } catch (e) { bgPseudo(true); }
  } else {
    bgPseudo(true);
  }
}
window.addEventListener('popstate', function () {
  if (document.body.classList.contains('pseudo-full')) bgPseudo(false);
});
document.addEventListener('keydown', function (e) {
  if (e.key === 'Escape' && document.body.classList.contains('pseudo-full')) bgFullscreen();
});
function bgRestart() {
  var f = document.querySelector('#game-frame iframe');
  if (f) f.src = f.src;
}

/* ---------- Offline web app (home screen) ---------- */
(function () {
  var body = document.body;
  if (body.dataset.pwa !== '1' || !('serviceWorker' in navigator)) return;
  var base = body.dataset.base || '/';
  var store = { get: function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
                set: function (k, v) { try { localStorage.setItem(k, v); } catch (e) {} } };

  function toast(html, ms) {
    var t = document.createElement('div');
    t.className = 'app-toast';
    t.innerHTML = '<span>' + html + '</span><button type="button" aria-label="Close">✕</button>';
    t.querySelector('button').onclick = function () { t.remove(); store.set('bg-ios-tip', '1'); };
    document.body.appendChild(t);
    if (ms) setTimeout(function () { t.remove(); }, ms);
  }

  window.addEventListener('load', function () {
    navigator.serviceWorker.register(base + 'sw.php', { scope: base }).catch(function () {});
  });
  navigator.serviceWorker.addEventListener('message', function (e) {
    if (e.data && e.data.type === 'offline-ready' && !store.get('bg-offline-told')) {
      store.set('bg-offline-told', '1');
      toast('✓ Games saved on this device — they now work offline too.', 6000);
    }
  });

  // Android / desktop Chrome: show an Install button.
  var deferred = null, btn = document.getElementById('install-btn');
  window.addEventListener('beforeinstallprompt', function (e) {
    e.preventDefault();
    deferred = e;
    if (btn) btn.hidden = false;
  });
  if (btn) btn.addEventListener('click', function () {
    if (!deferred) return;
    deferred.prompt();
    deferred.userChoice.finally(function () { deferred = null; btn.hidden = true; });
  });

  // iPhone / iPad Safari: explain how to add to the home screen (once).
  var ios = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  var standalone = window.navigator.standalone || window.matchMedia('(display-mode: standalone)').matches;
  if (ios && !standalone && !store.get('bg-ios-tip')) {
    setTimeout(function () {
      toast('📲 Play offline: tap <b>Share</b> <svg width="14" height="16" viewBox="0 0 14 16" style="vertical-align:-2px"><path fill="currentColor" d="M7 0l3.5 3.5-1 1L7.7 2.7V10H6.3V2.7L4.5 4.5l-1-1zM1 6h3v1.4H2.4v7.2h9.2V7.4H10V6h3v10H1z"/></svg> then <b>Add to Home Screen</b>');
    }, 4000);
  }
})();

/* ---------- "Ready offline" status on the homepage ---------- */
(function () {
  var el = document.getElementById('offline-status');
  if (!el || document.body.dataset.pwa !== '1' || !('serviceWorker' in navigator) || !window.caches) return;
  var cards = Array.prototype.slice.call(document.querySelectorAll('.game-card[data-src]'));
  if (!cards.length) return;
  var tries = 0;

  function ready(card) {
    return Promise.all([caches.match(card.href, { ignoreVary: true }), caches.match(card.dataset.src, { ignoreVary: true })])
      .then(function (r) { return !!(r[0] && r[1]); });
  }
  function check() {
    Promise.all(cards.map(ready)).then(function (res) {
      var n = res.filter(Boolean).length, total = cards.length;
      cards.forEach(function (c, i) { c.classList.toggle('is-offline', res[i]); });
      el.hidden = false;
      if (n === total) {
        el.className = 'offline-status ok';
        el.textContent = '✓ All ' + total + ' games work offline';
        return;
      }
      el.className = 'offline-status';
      if (!navigator.onLine) { el.textContent = '📴 ' + n + ' of ' + total + ' games saved for offline'; return; }
      el.innerHTML = '⏳ Saving games for offline… ' + n + '/' + total + ' <button type="button">Save now</button>';
      el.querySelector('button').onclick = saveNow;
      if (++tries < 40) setTimeout(check, 2500);
    });
  }
  function saveNow() {
    el.innerHTML = '⏳ Saving games for offline…';
    navigator.serviceWorker.ready.then(function (reg) {
      var urls = [];
      cards.forEach(function (c) { urls.push(new URL(c.href).pathname + new URL(c.href).search, new URL(c.dataset.src, location.href).pathname); });
      (navigator.serviceWorker.controller || reg.active).postMessage({ type: 'save', urls: urls });
      tries = 0;
      setTimeout(check, 3000);
    });
  }
  navigator.serviceWorker.addEventListener('message', function (e) { if (e.data && /saved|offline-/.test(e.data.type)) check(); });
  navigator.serviceWorker.ready.then(function () { setTimeout(check, 1500); });
})();

/* ---------- rate a game ---------- */
(function () {
  var box = document.getElementById('rate-box');
  if (!box) return;
  var btns = Array.prototype.slice.call(box.querySelectorAll('.rate-stars button'));
  var label = document.getElementById('rate-label');
  var key = 'bg-rated-' + box.dataset.g;
  var mine = +box.dataset.mine || +(localStorage.getItem(key) || 0);

  function paint(n, cls) { btns.forEach(function (b, i) { b.classList.toggle(cls, i < n); }); }
  function lock(n) {
    paint(n, 'on');
    btns.forEach(function (b) { b.disabled = true; });
    label.textContent = 'Thanks for rating!';
  }
  if (mine) { lock(mine); return; }

  btns.forEach(function (b, i) {
    b.addEventListener('mouseenter', function () { paint(i + 1, 'hover'); });
    b.addEventListener('mouseleave', function () { paint(0, 'hover'); });
    b.addEventListener('click', function () {
      var n = i + 1;
      lock(n);
      btns[i].classList.add('rate-pop');
      try { localStorage.setItem(key, n); } catch (e) {}
      var fd = new FormData();
      fd.append('g', box.dataset.g); fd.append('stars', n); fd.append('csrf', box.dataset.csrf);
      fetch(box.dataset.url, { method: 'POST', body: fd, credentials: 'same-origin' })
        .then(function (r) { return r.json(); })
        .then(function (d) {
          if (!d.ok) return;
          document.getElementById('rate-avg').textContent = d.avg.toFixed(1);
          document.getElementById('rate-count').textContent = d.countText + ' ratings';
          var on = box.querySelector('.rate-score .stars-on');
          if (on) on.style.width = (d.avg / 5 * 100) + '%';
        })
        .catch(function () { label.textContent = 'Thanks! (connect to the internet to send your rating)'; });
    });
  });
})();
