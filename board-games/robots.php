<?php
require __DIR__ . '/inc/app.php';

header('Content-Type: text/plain; charset=utf-8');
$base = base_url();
echo "User-agent: *\n";
echo "Allow: /\n";
echo "Disallow: {$base}admin/\n";
echo "Disallow: {$base}data/\n";
echo "\nSitemap: " . abs_url($base . (pretty_urls() ? 'sitemap.xml' : 'sitemap.php')) . "\n";
