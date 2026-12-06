<?php
require __DIR__ . '/inc/app.php';

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');

$slug = (string) ($_POST['g'] ?? '');
$stars = (int) ($_POST['stars'] ?? 0);
$game = $slug !== '' ? game_find($slug) : null;

if ($_SERVER['REQUEST_METHOD'] !== 'POST' || !$game || empty($game['enabled']) || $stars < 1 || $stars > 5
    || !hash_equals(csrf_token(), (string) ($_POST['csrf'] ?? ''))) {
    http_response_code(400);
    echo json_encode(['ok' => false]);
    exit;
}

// One rating per game per visitor (session + cookie).
$cookie = 'bg_rated_' . $game['slug'];
$_SESSION['rated'] ??= [];
if (empty($_SESSION['rated'][$game['slug']]) && empty($_COOKIE[$cookie])) {
    $_SESSION['rated'][$game['slug']] = $stars;
    setcookie($cookie, (string) $stars, ['expires' => time() + 31536000, 'path' => base_url(), 'samesite' => 'Lax', 'httponly' => true]);
    store_update('ratings', function ($all) use ($game, $stars) {
        $r = $all[$game['slug']] ?? ['sum' => 0, 'count' => 0];
        $r['sum'] += $stars;
        $r['count']++;
        $all[$game['slug']] = $r;
        return $all;
    });
}

[$avg, $count] = rating($game);
echo json_encode(['ok' => true, 'avg' => $avg, 'count' => $count, 'countText' => number_format($count)]);
