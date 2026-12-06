<?php
require __DIR__ . '/inc/app.php';

$s = settings();
$home = $s['home'];
$games = array_values(array_filter(games_all(), fn($g) => !empty($g['enabled'])));
$categories = [];
foreach ($games as $g) {
    foreach (game_cats($g) as $c) {
        $categories[strtolower($c)] ??= $c;
    }
}
$categories = array_values($categories);
$every = max(0, (int) $s['ads']['grid_every']);
$gridAd = ad_block('grid', 'ad-grid');

$listItems = [];
foreach ($games as $i => $g) {
    $listItems[] = ['@type' => 'ListItem', 'position' => $i + 1, 'url' => abs_url(game_url($g['slug'])), 'name' => $g['title']];
}
page_head($s['site']['seo_title'] ?: $s['site']['name'], $s['site']['meta_description'], 'home', [
    'canonical' => base_url(),
    'jsonld'    => [
        [
            '@context'    => 'https://schema.org',
            '@type'       => 'WebSite',
            'name'        => $s['site']['name'],
            'url'         => abs_url(base_url()),
            'description' => $s['site']['meta_description'],
        ],
        ['@context' => 'https://schema.org', '@type' => 'ItemList', 'name' => $home['grid_title'], 'itemListElement' => $listItems],
    ],
]);
?>
<main>
<?php if (!empty($home['hero_show'])): ?>
  <section class="hero">
    <div class="hero-board" aria-hidden="true">
      <?php for ($i = 0; $i < 64; $i++): ?><i></i><?php endfor; ?>
    </div>
    <div class="wrap hero-inner">
      <?php if ($home['hero_badge']): ?><span class="pill"><?= e($home['hero_badge']) ?></span><?php endif; ?>
      <h1><?= e($home['hero_title']) ?></h1>
      <?php if ($home['hero_subtitle']): ?><p class="lead"><?= e($home['hero_subtitle']) ?></p><?php endif; ?>
      <div class="hero-actions">
        <?php if ($home['hero_button']): ?><a class="btn btn-primary" href="#games"><?= e($home['hero_button']) ?></a><?php endif; ?>
        <span class="hero-count"><strong><?= count($games) ?></strong> games ready to play</span>
        <span class="offline-status" id="offline-status" hidden></span>
      </div>
    </div>
  </section>
<?php else: ?>
  <h1 class="sr-only"><?= e($s['site']['seo_title'] ?: $s['site']['name']) ?></h1>
<?php endif; ?>

  <section class="wrap section" id="games">
    <div class="section-head">
      <h2><?= e($home['grid_title']) ?></h2>
      <?php if (!empty($s['header']['show_search'])): ?>
        <label class="search">
          <svg viewBox="0 0 24 24" width="18" height="18"><path fill="currentColor" d="M10 2a8 8 0 0 1 6.32 12.9l5.39 5.4-1.41 1.4-5.4-5.39A8 8 0 1 1 10 2Zm0 2a6 6 0 1 0 0 12 6 6 0 0 0 0-12Z"/></svg>
          <input type="search" id="game-search" placeholder="Search games…" autocomplete="off">
        </label>
      <?php endif; ?>
    </div>

    <?php if (!empty($home['show_categories']) && count($categories) > 1): ?>
      <div class="chips" id="game-filters">
        <button class="chip active" data-cat="">All</button>
        <?php foreach ($categories as $c): ?>
          <button class="chip" data-cat="<?= e(strtolower($c)) ?>"><?= e($c) ?></button>
        <?php endforeach; ?>
      </div>
    <?php endif; ?>

    <?php if (!$games): ?>
      <p class="empty">No games yet. Log in to the admin panel to upload one.</p>
    <?php endif; ?>

    <div class="game-grid" id="game-grid">
      <?php foreach ($games as $i => $g):
          $thumb = thumb_url($g);
          $color = hex_color($g['color'] ?? '', '#7b61ff');
          ?>
        <a class="game-card" href="<?= e(game_url($g['slug'])) ?>" data-src="<?= e(game_src($g)) ?>"
           data-title="<?= e(strtolower($g['title'] . ' ' . $g['description'])) ?>"
           data-cat="|<?= e(strtolower(implode('|', game_cats($g)))) ?>|"
           style="--c:<?= e($color) ?>">
          <div class="game-thumb">
            <?php if ($thumb): ?>
              <img src="<?= e($thumb) ?>" alt="<?= e($g['title']) ?> online game" loading="lazy" width="400" height="300">
            <?php else: ?>
              <span class="game-emoji" aria-hidden="true"><?= e($g['emoji'] ?: '🎮') ?></span>
            <?php endif; ?>
            <?php if (!empty($g['featured'])): ?><span class="tag-hot">Featured</span><?php endif; ?>
            <span class="play-btn" aria-hidden="true"><svg viewBox="0 0 24 24" width="22" height="22"><path fill="currentColor" d="M8 5v14l11-7z"/></svg></span>
          </div>
          <div class="game-body">
            <h3><?= e($g['title']) ?></h3>
            <p><?= e($g['description']) ?></p>
            <div class="game-meta">
              <?php if ($g['category']): ?><span class="cat"><?= e($g['category']) ?></span><?php endif; ?>
              <?php [$ra, $rc] = rating($g); ?><span class="card-rating" title="<?= number_format($rc) ?> ratings">★ <?= number_format($ra, 1) ?></span>
            </div>
          </div>
        </a>
        <?php if ($every > 0 && $gridAd !== '' && ($i + 1) % $every === 0 && $i + 1 < count($games)): ?>
          <?= $gridAd ?>
        <?php endif; ?>
      <?php endforeach; ?>
    </div>
    <p class="empty" id="no-results" hidden>No games match your search.</p>
  </section>

<?php if (!empty($home['about_show']) && trim($home['about_text']) !== ''): ?>
  <section class="wrap section" id="about">
    <div class="panel about">
      <h2><?= e($home['about_title']) ?></h2>
      <div class="prose"><?= rich(fill_vars($home['about_text'])) ?></div>
    </div>
  </section>
<?php endif; ?>
</main>
<?php page_foot();
