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
    // Save (or finish saving) the games in the background.
    navigator.serviceWorker.ready.then(function (reg) { if (reg.active) reg.active.postMessage({ type: 'save-all' }); });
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

/* ---------- Push notifications: "🔔 Get updates" ---------- */
(function () {
  var body = document.body, api = body.dataset.push, btn = document.getElementById('push-btn');
  if (!api || !btn) return;
  var base = body.dataset.base || '/';
  var ls = { get: function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
             set: function (k, v) { try { localStorage.setItem(k, v); } catch (e) {} } };
  var ios = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  var standalone = window.navigator.standalone || window.matchMedia('(display-mode: standalone)').matches;
  var supported = 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;

  function say(html, ms, actions) {
    var old = document.querySelector('.app-toast.push-toast');
    if (old) old.remove();
    var t = document.createElement('div');
    t.className = 'app-toast push-toast';
    t.setAttribute('role', 'status');
    t.innerHTML = '<span>' + html + (actions ? '<span class="toast-actions"></span>' : '') + '</span><button type="button" aria-label="Close">✕</button>';
    t.lastChild.onclick = function () { t.remove(); if (actions && actions.close) actions.close(); };
    if (actions) {
      var row = t.querySelector('.toast-actions');
      actions.buttons.forEach(function (b) {
        var el = document.createElement('button');
        el.type = 'button'; el.textContent = b[0]; if (b[2]) el.className = b[2];
        el.onclick = function () { t.remove(); b[1](); };
        row.appendChild(el);
      });
    }
    document.body.appendChild(t);
    if (ms) setTimeout(function () { t.remove(); }, ms);
  }

  if (!supported) {
    // iPhone/iPad: notifications only work in the app added to the home screen (iOS 16.4+).
    if (ios && !standalone) {
      btn.hidden = false;
      btn.onclick = function () {
        say('🔔 On iPhone and iPad: tap <b>Share</b> then <b>Add to Home Screen</b>. Open Board Games from your home screen and tap this button there to get notifications.');
      };
    }
    return;
  }

  function keyBytes(s) {
    var b = atob((s + '==='.slice((s.length + 3) % 4)).replace(/-/g, '+').replace(/_/g, '/'));
    var a = new Uint8Array(b.length);
    for (var i = 0; i < b.length; i++) a[i] = b.charCodeAt(i);
    return a;
  }
  function post(data) {
    return fetch(api, { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) })
      .then(function (r) { return r.json(); });
  }
  function ready() {
    return navigator.serviceWorker.register(base + 'sw.php', { scope: base }).then(function () { return navigator.serviceWorker.ready; });
  }
  function current() {
    return navigator.serviceWorker.getRegistration(base).then(function (r) { return r ? r.pushManager.getSubscription() : null; });
  }
  function show(on) {
    btn.hidden = false;
    btn.classList.toggle('on', on);
    btn.setAttribute('aria-pressed', on ? 'true' : 'false');
    btn.textContent = on ? '🔔 Notifications on' : btn.dataset.label;
  }

  function subscribe(quiet) {
    // Must be asked straight from the tap.
    return Notification.requestPermission().then(function (p) {
      if (p !== 'granted') {
        if (!quiet) say(p === 'denied' ? 'Notifications are blocked for this site. Allow them in your browser\'s site settings, then try again.' : 'No problem — tap the bell any time.', 7000);
        throw null;
      }
      btn.disabled = true;
      return Promise.all([ready(), fetch(api, { credentials: 'same-origin' }).then(function (r) { return r.json(); })]);
    }).then(function (r) {
      if (!r[1].ok) throw new Error('off');
      var opts = { userVisibleOnly: true, applicationServerKey: keyBytes(r[1].key) };
      return r[0].pushManager.subscribe(opts).catch(function () {
        // Subscribed earlier with an old key: start again.
        return r[0].pushManager.getSubscription().then(function (old) { return old && old.unsubscribe(); })
          .then(function () { return r[0].pushManager.subscribe(opts); });
      });
    }).then(function (sub) {
      return post({ subscription: sub.toJSON() });
    }).then(function (res) {
      if (!res.ok) throw new Error('server');
      ls.set('bg-push-sync', String(Date.now()));
      show(true);
      say('✓ You\'re in! We\'ll let you know when new games arrive.', 6000);
    }).catch(function (e) {
      if (e) say('Sorry, notifications could not be turned on right now. Please try again later.', 7000);
    }).finally(function () { btn.disabled = false; });
  }

  function unsubscribe() {
    return current().then(function (sub) {
      if (!sub) return;
      var endpoint = sub.endpoint;
      ls.set('bg-push-off', '1'); // turned off on purpose: never sign up again by itself
      return sub.unsubscribe().then(function () { return post({ action: 'unsubscribe', endpoint: endpoint }); });
    }).then(function () { show(false); say('Notifications turned off.', 4000); }).catch(function () {});
  }

  btn.addEventListener('click', function () {
    if (btn.classList.contains('on')) {
      if (confirm('Turn off notifications from this site?')) unsubscribe();
    } else {
      ls.set('bg-push-invite', '1');
      try { localStorage.removeItem('bg-push-off'); } catch (e) {}
      subscribe();
    }
  });

  current().then(function (sub) {
    var on = !!sub && Notification.permission === 'granted';
    show(on);
    // Re-send now and then, so the site still knows this device after a server move.
    if (on && Date.now() - Number(ls.get('bg-push-sync') || 0) > 7 * 864e5) {
      post({ subscription: sub.toJSON() }).then(function (r) { if (r.ok) ls.set('bg-push-sync', String(Date.now())); }).catch(function () {});
    }
    if (on || ls.get('bg-push-off')) return;
    // Allowed before (e.g. the app was reinstalled): sign up again without asking.
    if (Notification.permission === 'granted') { subscribe(true); return; }
    // Installed app (home screen): ask on the very first tap, no button needed.
    // Browsers only allow the question right after a tap, so it cannot be fully automatic.
    if (standalone && body.dataset.pushAuto && Notification.permission === 'default') {
      var asked = false;
      document.addEventListener('click', function first(e) {
        if (asked) return;
        asked = true;
        document.removeEventListener('click', first, true);
        ls.set('bg-push-invite', '1');
        if (btn.contains(e.target)) return; // the bell itself asks
        var a = e.target.closest && e.target.closest('a[href]');
        if (a && !a.target && a.origin === location.origin && !e.defaultPrevented) {
          // Opening a page would hide the question: ask first, then go.
          e.preventDefault();
          subscribe(true).finally(function () { location.href = a.href; });
        } else {
          subscribe(true);
        }
      }, true);
      return;
    }
    // In the browser: a friendly invitation (once) before the browser's own question.
    var text = body.dataset.pushInvite;
    if (!on && text && Notification.permission === 'default' && !ls.get('bg-push-invite')) {
      setTimeout(function invite() {
        if (btn.classList.contains('on') || ls.get('bg-push-invite')) return;
        if (document.querySelector('.app-toast')) { setTimeout(invite, 5000); return; } // wait for the other message to go
        var esc = document.createElement('i'); esc.textContent = text;
        say('🔔 ' + esc.innerHTML, 0, {
          buttons: [['Yes, notify me', function () { ls.set('bg-push-invite', '1'); subscribe(); }, 'yes'],
                    ['No thanks', function () { ls.set('bg-push-invite', '1'); }]],
          close: function () { ls.set('bg-push-invite', '1'); }
        });
      }, Math.max(5, Number(body.dataset.pushWait) || 40) * 1000);
    }
  }).catch(function () { show(false); });
})();
