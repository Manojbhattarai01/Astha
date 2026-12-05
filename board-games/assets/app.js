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
        var ok = (!q || card.dataset.title.indexOf(q) !== -1) && (!cat || card.dataset.cat === cat);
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
