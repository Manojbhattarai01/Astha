<?php
require __DIR__ . '/inc/app.php';

$slug = (string) ($_GET['g'] ?? '');
$game = $slug !== '' ? game_find($slug) : null;
$s = settings();

if (!$game || empty($game['enabled']) || !is_file(GAMES_DIR . '/' . $game['slug'] . '/' . $game['entry'])) {
    http_response_code(404);
    page_head('Game not found — ' . $s['site']['name'], '', '', ['noindex' => true]);
    echo '<main class="wrap section"><div class="panel center"><h1>Game not found</h1><p class="muted">This game is not available right now.</p><a class="btn btn-primary" href="' . e(base_url()) . '">Back to all games</a></div></main>';
    page_foot();
    exit;
}

// Old-style link (play.php?g=…) → clean URL, so Google only sees one address per game.
if (pretty_urls() && str_contains($_SERVER['REQUEST_URI'] ?? '', 'play.php')) {
    redirect(game_url($game['slug']), 301);
}

$src = game_src($game);
[$avg, $count] = rating($game);
$myRating = (int) ($_SESSION['rated'][$game['slug']] ?? $_COOKIE['bg_rated_' . $game['slug']] ?? 0);
$others = array_values(array_filter(games_all(), fn($g) => !empty($g['enabled']) && $g['slug'] !== $game['slug']));
$more = array_slice($others, 0, 6);

$siteName = $s['site']['name'];
$title = trim($game['seo_title'] ?? '') ?: $game['title'] . ' — Play Free Online';
if (stripos($title, $siteName) === false) {
    $title .= ' | ' . $siteName;
}
$cats = game_cats($game);
$category = $cats[0] ?? 'Board';
$desc = trim($game['seo_description'] ?? '') ?: 'Play ' . $game['title'] . ' online for free. ' . $game['description'] . ' No download, works on mobile and desktop.';
$content = trim($game['content'] ?? '');
$url = game_url($game['slug']);
$image = share_image($game);

$ld = [
    '@context'            => 'https://schema.org',
    '@type'               => 'VideoGame',
    'name'                => $game['title'],
    'url'                 => abs_url($url),
    'description'         => plain($desc, 300),
    'genre'               => $category,
    'gamePlatform'        => ['Web browser', 'Mobile', 'Desktop'],
    'applicationCategory' => 'Game',
    'operatingSystem'     => 'Any',
    'playMode'            => 'SinglePlayer',
    'isAccessibleForFree' => true,
    'inLanguage'          => 'en',
    'publisher'           => ['@type' => 'Organization', 'name' => $siteName, 'url' => abs_url(base_url())],
    'offers'              => ['@type' => 'Offer', 'price' => '0', 'priceCurrency' => 'USD', 'availability' => 'https://schema.org/InStock'],
];
if ($image) {
    $ld['image'] = $image;
}
if (!empty($game['updated'])) {
    $ld['dateModified'] = $game['updated'];
}

page_head($title, $desc, 'play', [
    'canonical' => $url,
    'image'     => $image,
    'jsonld'    => [$ld, [
        '@context'        => 'https://schema.org',
        '@type'           => 'BreadcrumbList',
        'itemListElement' => [
            ['@type' => 'ListItem', 'position' => 1, 'name' => 'Home', 'item' => abs_url(base_url())],
            ['@type' => 'ListItem', 'position' => 2, 'name' => $category . ' games', 'item' => abs_url(base_url() . '#games')],
            ['@type' => 'ListItem', 'position' => 3, 'name' => $game['title'], 'item' => abs_url($url)],
        ],
    ]],
]);
?>
<main class="wrap section">
  <nav class="crumbs" aria-label="Breadcrumb"><a href="<?= e(base_url()) ?>">Home</a> <span>›</span> <a href="<?= e(base_url()) ?>#games"><?= e($category) ?> games</a> <span>›</span> <?= e($game['title']) ?></nav>
  <div class="play-head">
    <h1><?= e($game['title']) ?></h1>
    <?php if ($game['category']): ?><span class="cat"><?= e($game['category']) ?></span><?php endif; ?>
    <button class="btn btn-primary fs-top" type="button" onclick="bgFullscreen()" aria-label="Play fullscreen">⛶ Fullscreen</button>
  </div>

  <?= ad_block('play_top', 'ad-banner') ?>

  <div class="play-layout">
    <div class="play-main">
      <div class="game-frame" id="game-frame">
        <iframe src="<?= e($src) ?>" title="Play <?= e($game['title']) ?>" allow="fullscreen; autoplay; gamepad" allowfullscreen></iframe>
        <button class="fs-close" type="button" onclick="bgFullscreen()" aria-label="Exit fullscreen" title="Exit fullscreen">✕</button>
      </div>
      <div class="play-bar">
        <p><?= e($game['description']) ?></p>
        <div class="play-actions">
          <button class="btn btn-ghost" type="button" onclick="bgRestart()">↻ Restart</button>
          <button class="btn btn-primary" type="button" onclick="bgFullscreen()">⛶ Fullscreen</button>
        </div>
      </div>
      <div class="rate-box" id="rate-box" data-g="<?= e($game['slug']) ?>" data-csrf="<?= e(csrf_token()) ?>" data-url="<?= e(base_url()) ?>rate.php" data-mine="<?= (int) ($myRating ?? 0) ?>">
        <div class="rate-now">
          <span class="rate-label" id="rate-label"><?= $myRating ? 'Thanks for rating!' : 'Rate this game' ?></span>
          <div class="rate-stars" role="radiogroup" aria-label="Rate <?= e($game['title']) ?>">
            <?php for ($i = 1; $i <= 5; $i++): ?><button type="button" role="radio" data-v="<?= $i ?>" aria-label="<?= $i ?> star<?= $i > 1 ? 's' : '' ?>" class="<?= $myRating >= $i ? 'on' : '' ?>"<?= $myRating ? ' disabled' : '' ?>>★</button><?php endfor; ?>
          </div>
        </div>
        <div class="rate-score">
          <b id="rate-avg"><?= number_format($avg, 1) ?></b>
          <?= stars_html($avg) ?>
          <span class="muted" id="rate-count"><?= number_format($count) ?> ratings</span>
        </div>
      </div>
      <?= ad_block('play_bottom', 'ad-banner') ?>

      <article class="panel game-about">
        <?php if ($content !== ''): ?>
          <?php if (!preg_match('/<h[12]\b/i', $content)): ?><h2>About <?= e($game['title']) ?></h2><?php endif; ?>
          <div class="prose"><?= rich(fill_vars($content)) ?></div>
        <?php else: ?>
          <h2>About <?= e($game['title']) ?></h2>
          <div class="prose">
            <p><?= e($game['title']) ?> is a free online <?= e(strtolower($category)) ?> game you can play instantly in your web browser. <?= e($game['description']) ?></p>
            <p>No download or sign-up is needed, and it works on phones, tablets and computers. Press <b>Fullscreen</b> for the best experience.</p>
          </div>
        <?php endif; ?>
        <ul class="facts">
          <li><b>Category</b><?= e($cats ? implode(', ', $cats) : $category) ?></li>
          <li><b>Price</b>Free</li>
          <li><b>Works on</b>Mobile, tablet &amp; desktop</li>
          <li><b>Rating</b><?= number_format($avg, 1) ?> / 5</li>
        </ul>
      </article>
    </div>
    <aside class="play-side">
      <?= ad_block('play_side', 'ad-side') ?>
      <?php if ($more): ?>
        <h2 class="side-title">More free games</h2>
        <div class="mini-list">
          <?php foreach ($more as $m): $t = thumb_url($m); ?>
            <a class="mini" href="<?= e(game_url($m['slug'])) ?>" style="--c:<?= e(hex_color($m['color'] ?? '', '#7b61ff')) ?>">
              <span class="mini-thumb"><?php if ($t): ?><img src="<?= e($t) ?>" alt="<?= e($m['title']) ?>" loading="lazy"><?php else: ?><?= e($m['emoji'] ?: '🎮') ?><?php endif; ?></span>
              <span><strong><?= e($m['title']) ?></strong><small><?= e($m['category']) ?></small></span>
            </a>
          <?php endforeach; ?>
        </div>
      <?php endif; ?>
    </aside>
  </div>
</main>
<?php page_foot();
