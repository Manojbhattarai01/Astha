<?php
require __DIR__ . '/inc/app.php';

$slug = (string) ($_GET['g'] ?? '');
$game = $slug !== '' ? game_find($slug) : null;

if (!$game || empty($game['enabled']) || !is_file(GAMES_DIR . '/' . $game['slug'] . '/' . $game['entry'])) {
    http_response_code(404);
    page_head('Game not found — ' . settings()['site']['name']);
    echo '<main class="wrap section"><div class="panel center"><h1>Game not found</h1><p class="muted">This game is not available right now.</p><a class="btn btn-primary" href="' . e(base_url()) . '">Back to all games</a></div></main>';
    page_foot();
    exit;
}

// Count one play per game per visitor session.
$_SESSION['played'] ??= [];
if (empty($_SESSION['played'][$game['slug']])) {
    $_SESSION['played'][$game['slug']] = 1;
    $all = store_load('games', []);
    foreach ($all as &$g) {
        if ($g['slug'] === $game['slug']) {
            $g['plays'] = (int) $g['plays'] + 1;
        }
    }
    unset($g);
    games_save($all);
}

$src = base_url() . 'games/' . rawurlencode($game['slug']) . '/' . implode('/', array_map('rawurlencode', explode('/', $game['entry'])));
$more = array_slice(array_values(array_filter(games_all(), fn($g) => !empty($g['enabled']) && $g['slug'] !== $game['slug'])), 0, 6);

page_head($game['title'] . ' — ' . settings()['site']['name'], $game['description'], 'play');
?>
<main class="wrap section">
  <div class="play-head">
    <a class="back" href="<?= e(base_url()) ?>#games">← All games</a>
    <div>
      <h1><?= e($game['title']) ?></h1>
      <?php if ($game['category']): ?><span class="cat"><?= e($game['category']) ?></span><?php endif; ?>
    </div>
  </div>

  <?= ad_block('play_top', 'ad-banner') ?>

  <div class="play-layout">
    <div class="play-main">
      <div class="game-frame" id="game-frame">
        <iframe src="<?= e($src) ?>" title="<?= e($game['title']) ?>" allow="fullscreen; autoplay; gamepad" allowfullscreen></iframe>
      </div>
      <div class="play-bar">
        <p><?= e($game['description']) ?></p>
        <div class="play-actions">
          <button class="btn btn-ghost" onclick="document.querySelector('#game-frame iframe').src=document.querySelector('#game-frame iframe').src">↻ Restart</button>
          <button class="btn btn-primary" onclick="bgFullscreen()">⛶ Fullscreen</button>
        </div>
      </div>
      <?= ad_block('play_bottom', 'ad-banner') ?>
    </div>
    <aside class="play-side">
      <?= ad_block('play_side', 'ad-side') ?>
      <?php if ($more): ?>
        <h3>More games</h3>
        <div class="mini-list">
          <?php foreach ($more as $m): $t = thumb_url($m); ?>
            <a class="mini" href="play.php?g=<?= e(urlencode($m['slug'])) ?>" style="--c:<?= e(hex_color($m['color'] ?? '', '#7b61ff')) ?>">
              <span class="mini-thumb"><?php if ($t): ?><img src="<?= e($t) ?>" alt="" loading="lazy"><?php else: ?><?= e($m['emoji'] ?: '🎮') ?><?php endif; ?></span>
              <span><strong><?= e($m['title']) ?></strong><small><?= e($m['category']) ?></small></span>
            </a>
          <?php endforeach; ?>
        </div>
      <?php endif; ?>
    </aside>
  </div>
</main>
<?php page_foot();
