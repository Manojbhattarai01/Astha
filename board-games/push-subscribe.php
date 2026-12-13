<?php
/** Visitors' browsers register (or cancel) notifications here. */
require __DIR__ . '/inc/app.php';
require __DIR__ . '/inc/push.php';

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');

$s = settings();
if ($_SERVER['REQUEST_METHOD'] === 'GET') {
    // The page asks for the site's public key before subscribing.
    if (empty($s['push']['enabled']) || !push_supported()) {
        echo json_encode(['ok' => false]);
        exit;
    }
    echo json_encode(['ok' => true, 'key' => push_keys()['public']]);
    exit;
}

$in = json_decode((string) file_get_contents('php://input', false, null, 0, 8192), true);
if ($_SERVER['REQUEST_METHOD'] !== 'POST' || !is_array($in) || empty($s['push']['enabled'])) {
    http_response_code(400);
    echo json_encode(['ok' => false]);
    exit;
}

// Same-site requests only, and not too many from one visitor.
$origin = (string) ($_SERVER['HTTP_ORIGIN'] ?? '');
if ($origin !== '' && parse_url($origin, PHP_URL_HOST) !== parse_url('http://' . ($_SERVER['HTTP_HOST'] ?? ''), PHP_URL_HOST)) {
    http_response_code(403);
    echo json_encode(['ok' => false]);
    exit;
}
$_SESSION['push_calls'] = array_values(array_filter($_SESSION['push_calls'] ?? [], fn($t) => $t > time() - 3600));
if (count($_SESSION['push_calls']) >= 20) {
    http_response_code(429);
    echo json_encode(['ok' => false]);
    exit;
}
$_SESSION['push_calls'][] = time();

try {
    if (($in['action'] ?? '') === 'unsubscribe') {
        push_unsubscribe((string) ($in['endpoint'] ?? ''));
    } else {
        push_subscribe((array) ($in['subscription'] ?? []), (string) ($_SERVER['HTTP_USER_AGENT'] ?? ''));
    }
    echo json_encode(['ok' => true]);
} catch (Throwable $e) {
    http_response_code(400);
    echo json_encode(['ok' => false]);
}
