<?php
require __DIR__ . '/inc/app.php';

$slug = (string) ($_GET['p'] ?? '');
$page = $slug !== '' ? page_find($slug) : null;

if (!$page || empty($page['enabled'])) {
    http_response_code(404);
    page_head('Page not found — ' . settings()['site']['name'], '', '', ['noindex' => true]);
    echo '<main class="wrap section"><div class="panel center"><h1>Page not found</h1><p class="muted">Sorry, this page does not exist.</p><a class="btn btn-primary" href="' . e(base_url()) . '">Back to all games</a></div></main>';
    page_foot();
    exit;
}

// Old-style link (page.php?p=…) → clean URL when available.
if (pretty_urls() && str_contains($_SERVER['REQUEST_URI'] ?? '', 'page.php')) {
    redirect(page_url($page['slug']), 301);
}

$s = settings();
$home = $s['home'];
$desc = fill_vars($page['description'] ?: plain(fill_vars($page['content'])));

page_head($page['title'] . ' — ' . $s['site']['name'], $desc, 'page', [
    'canonical' => page_url($page['slug']),
    'jsonld'    => [[
        '@context'        => 'https://schema.org',
        '@type'           => 'BreadcrumbList',
        'itemListElement' => [
            ['@type' => 'ListItem', 'position' => 1, 'name' => 'Home', 'item' => abs_url(base_url())],
            ['@type' => 'ListItem', 'position' => 2, 'name' => $page['title'], 'item' => abs_url(page_url($page['slug']))],
        ],
    ]],
]);
?>
<main class="wrap section">
  <nav class="crumbs" aria-label="Breadcrumb"><a href="<?= e(base_url()) ?>">Home</a> <span>›</span> <?= e($page['title']) ?></nav>
  <article class="panel page-body<?= $page['type'] === 'contact' ? ' contact' : '' ?>">
    <div>
      <h1><?= e($page['title']) ?></h1>
      <div class="prose"><?= rich(fill_vars($page['content'])) ?></div>
      <?php if ($page['type'] === 'contact'): ?>
        <ul class="contact-list">
          <?php if ($home['contact_email']): ?><li><span>✉️</span><a href="mailto:<?= e($home['contact_email']) ?>"><?= e($home['contact_email']) ?></a></li><?php endif; ?>
          <?php if ($home['contact_phone']): ?><li><span>📞</span><a href="tel:<?= e(preg_replace('/[^0-9+]/', '', $home['contact_phone'])) ?>"><?= e($home['contact_phone']) ?></a></li><?php endif; ?>
          <?php if ($home['contact_address']): ?><li><span>📍</span><?= e($home['contact_address']) ?></li><?php endif; ?>
        </ul>
      <?php endif; ?>
    </div>
    <?php if ($page['type'] === 'contact' && !empty($home['contact_form'])): ?>
      <form class="contact-form" method="post" action="<?= e(base_url()) ?>contact.php">
        <?= csrf_field() ?>
        <?php foreach (flash() as [$type, $msg]): ?>
          <div class="notice <?= e($type) ?>"><?= e($msg) ?></div>
        <?php endforeach; ?>
        <input type="text" name="website" class="hp" tabindex="-1" autocomplete="off" aria-hidden="true">
        <div class="row2">
          <label>Name<input name="name" required maxlength="80" autocomplete="name"></label>
          <label>Email<input type="email" name="email" required maxlength="120" autocomplete="email"></label>
        </div>
        <label>Message<textarea name="message" rows="5" required maxlength="3000"></textarea></label>
        <button class="btn btn-primary" type="submit">Send message</button>
      </form>
    <?php endif; ?>
  </article>
</main>
<?php page_foot();
