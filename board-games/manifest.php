<?php
require __DIR__ . '/inc/app.php';

header('Content-Type: application/manifest+json; charset=utf-8');
header('Cache-Control: no-cache');

$s = settings();
$base = base_url();
$theme = $s['site']['theme'] === 'light' ? '#f6f4ef' : '#0e1020';
$icon = fn($f, $size, $purpose = 'any') => ['src' => $base . 'assets/icons/' . $f, 'sizes' => "{$size}x{$size}", 'type' => 'image/png', 'purpose' => $purpose];

echo json_encode([
    'id'               => $base,
    'name'             => $s['site']['name'],
    'short_name'       => $s['site']['app_name'] ?: $s['site']['name'],
    'description'      => plain($s['site']['meta_description'], 300),
    'start_url'        => $base,
    'scope'            => $base,
    'display'          => 'standalone',
    'orientation'      => 'any',
    'background_color' => $theme,
    'theme_color'      => $theme,
    'categories'       => ['games', 'entertainment'],
    'icons'            => [
        $icon('icon-192.png', 192),
        $icon('icon-512.png', 512),
        $icon('icon-maskable-512.png', 512, 'maskable'),
    ],
], JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE);
