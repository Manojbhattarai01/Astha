<?php
require __DIR__ . '/inc/app.php';

$s = settings();
$home = $s['home'];
$games = array_values(array_filter(games_all(), fn($g) => !empty($g['enabled'])));
$categories = array_values(array_unique(array_filter(array_map(fn($g) => trim($g['category']), $games))));
$every = max(0, (int) $s['ads']['grid_every']);
$gridAd = ad_block('grid', 'ad-grid');

page_head($s['site']['name'] . ' — ' . $s['site']['tagline'], '', 'home');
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
      </div>
    </div>
  </section>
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
        <a class="game-card" href="play.php?g=<?= e(urlencode($g['slug'])) ?>"
           data-title="<?= e(strtolower($g['title'] . ' ' . $g['description'])) ?>"
           data-cat="<?= e(strtolower(trim($g['category']))) ?>"
           style="--c:<?= e($color) ?>">
          <div class="game-thumb">
            <?php if ($thumb): ?>
              <img src="<?= e($thumb) ?>" alt="<?= e($g['title']) ?>" loading="lazy">
            <?php else: ?>
              <span class="game-emoji"><?= e($g['emoji'] ?: '🎮') ?></span>
            <?php endif; ?>
            <?php if (!empty($g['featured'])): ?><span class="tag-hot">Featured</span><?php endif; ?>
            <span class="play-btn" aria-hidden="true"><svg viewBox="0 0 24 24" width="22" height="22"><path fill="currentColor" d="M8 5v14l11-7z"/></svg></span>
          </div>
          <div class="game-body">
            <h3><?= e($g['title']) ?></h3>
            <p><?= e($g['description']) ?></p>
            <div class="game-meta">
              <?php if ($g['category']): ?><span class="cat"><?= e($g['category']) ?></span><?php endif; ?>
              <span class="plays"><?= number_format((int) $g['plays']) ?> plays</span>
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

<?php if (!empty($home['contact_show'])): ?>
  <section class="wrap section" id="contact">
    <div class="panel contact">
      <div class="contact-info">
        <h2><?= e($home['contact_title']) ?></h2>
        <div class="prose"><?= rich($home['contact_text']) ?></div>
        <ul class="contact-list">
          <?php if ($home['contact_email']): ?><li><span>✉️</span><a href="mailto:<?= e($home['contact_email']) ?>"><?= e($home['contact_email']) ?></a></li><?php endif; ?>
          <?php if ($home['contact_phone']): ?><li><span>📞</span><a href="tel:<?= e(preg_replace('/[^0-9+]/', '', $home['contact_phone'])) ?>"><?= e($home['contact_phone']) ?></a></li><?php endif; ?>
          <?php if ($home['contact_address']): ?><li><span>📍</span><?= e($home['contact_address']) ?></li><?php endif; ?>
        </ul>
      </div>
      <?php if (!empty($home['contact_form'])): ?>
        <form class="contact-form" method="post" action="contact.php">
          <?= csrf_field() ?>
          <?php foreach (flash() as [$type, $msg]): ?>
            <div class="notice <?= e($type) ?>"><?= e($msg) ?></div>
          <?php endforeach; ?>
          <input type="text" name="website" class="hp" tabindex="-1" autocomplete="off" aria-hidden="true">
          <div class="row2">
            <label>Name<input name="name" required maxlength="80"></label>
            <label>Email<input type="email" name="email" required maxlength="120"></label>
          </div>
          <label>Message<textarea name="message" rows="4" required maxlength="3000"></textarea></label>
          <button class="btn btn-primary" type="submit">Send message</button>
        </form>
      <?php endif; ?>
    </div>
  </section>
<?php endif; ?>

<?php if (!empty($home['disclaimer_show'])): ?>
  <section class="wrap section" id="disclaimer">
    <div class="panel disclaimer">
      <h2><?= e($home['disclaimer_title']) ?></h2>
      <div class="prose"><?= rich($home['disclaimer_text']) ?></div>
    </div>
  </section>
<?php endif; ?>
</main>
<?php page_foot();
