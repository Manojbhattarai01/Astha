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

function bgFullscreen() {
  var el = document.getElementById('game-frame');
  if (!el) return;
  if (document.fullscreenElement) document.exitFullscreen();
  else if (el.requestFullscreen) el.requestFullscreen();
  else if (el.webkitRequestFullscreen) el.webkitRequestFullscreen();
}
