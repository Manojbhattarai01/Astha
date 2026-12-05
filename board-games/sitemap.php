<?php
require __DIR__ . '/inc/app.php';

header('Content-Type: application/xml; charset=utf-8');

$urls = [[abs_url(base_url()), date('c'), '1.0']];
foreach (games_all() as $g) {
    if (!empty($g['enabled'])) {
        $urls[] = [abs_url(game_url($g['slug'])), $g['updated'] ?? $g['created'] ?? date('c'), '0.9'];
    }
}
foreach (pages_all() as $p) {
    if (!empty($p['enabled'])) {
        $urls[] = [abs_url(page_url($p['slug'])), $p['updated'] ?? date('c'), '0.3'];
    }
}

echo '<?xml version="1.0" encoding="UTF-8"?>' . "\n";
echo '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' . "\n";
foreach ($urls as [$loc, $mod, $prio]) {
    echo '  <url><loc>' . e($loc) . '</loc><lastmod>' . e(date('Y-m-d', strtotime((string) $mod) ?: time())) . '</lastmod><priority>' . $prio . '</priority></url>' . "\n";
}
echo '</urlset>' . "\n";
