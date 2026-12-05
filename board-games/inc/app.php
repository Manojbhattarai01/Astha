<?php
/**
 * Board Games — core bootstrap.
 * Flat-file storage (no database needed). Data lives in /data as PHP files that
 * start with an exit guard, so they can never be downloaded through the web.
 */

declare(strict_types=1);

define('APP_ROOT', dirname(__DIR__));
define('DATA_DIR', APP_ROOT . '/data');
define('GAMES_DIR', APP_ROOT . '/games');
define('UPLOADS_DIR', APP_ROOT . '/uploads');

if (session_status() !== PHP_SESSION_ACTIVE) {
    session_set_cookie_params([
        'httponly' => true,
        'samesite' => 'Lax',
        'secure'   => !empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off',
    ]);
    session_name('bgsess');
    session_start();
}

/* ------------------------------------------------------------------ storage */

function store_path(string $name): string
{
    return DATA_DIR . '/' . preg_replace('/[^a-z0-9_-]/i', '', $name) . '.php';
}

function store_load(string $name, $default = [])
{
    $file = store_path($name);
    if (!is_file($file)) {
        return $default;
    }
    $raw = (string) file_get_contents($file);
    $raw = preg_replace('/^<\?php exit;\s*\?>\s*/', '', $raw);
    $data = json_decode($raw, true);
    return is_array($data) ? $data : $default;
}

function store_save(string $name, $data): void
{
    if (!is_dir(DATA_DIR)) {
        mkdir(DATA_DIR, 0755, true);
    }
    $json = json_encode($data, JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE);
    file_put_contents(store_path($name), "<?php exit; ?>\n" . $json, LOCK_EX);
}

/* ----------------------------------------------------------------- defaults */

function default_settings(): array
{
    return [
        'site' => [
            'name'             => 'Board Games',
            'tagline'          => 'Classic board games, free to play in your browser',
            'meta_description' => 'Play free online board games: Tic Tac Toe, Four in a Row, Reversi, Memory Match and more. No download needed.',
            'logo'             => '',
            'logo_emoji'       => '🎲',
            'primary'          => '#f6b73c',
            'accent'           => '#7b61ff',
            'theme'            => 'dark',
            'head_code'        => '',
        ],
        'header' => [
            'title'        => 'Board Games',
            'show_search'  => true,
            'announcement' => '',
            'nav'          => [
                ['label' => 'Home', 'url' => './'],
                ['label' => 'Games', 'url' => './#games'],
                ['label' => 'Contact', 'url' => './#contact'],
                ['label' => 'Disclaimer', 'url' => './#disclaimer'],
            ],
        ],
        'home' => [
            'hero_show'        => true,
            'hero_badge'       => 'Free • No download • Mobile friendly',
            'hero_title'       => 'Pick a board. Make your move.',
            'hero_subtitle'    => 'A hand-picked collection of classic board and puzzle games. Choose any game from the grid and start playing instantly.',
            'hero_button'      => 'Browse games',
            'grid_title'       => 'All games',
            'show_categories'  => true,
            'contact_show'     => true,
            'contact_title'    => 'Contact us',
            'contact_text'     => 'Have a question, found a bug, or want your game featured here? Send us a message and we will get back to you.',
            'contact_email'    => 'contact@example.com',
            'contact_phone'    => '',
            'contact_address'  => 'Kathmandu, Nepal',
            'contact_form'     => true,
            'disclaimer_show'  => true,
            'disclaimer_title' => 'Disclaimer',
            'disclaimer_text'  => "All games on this website are provided for entertainment purposes only. Games are free to play and do not involve real money or gambling.\n\nSome games may be developed by third parties; all trademarks and copyrights belong to their respective owners. This website displays advertisements to keep the games free. We are not responsible for the content of external websites linked through ads.\n\nIf you believe any content here infringes your rights, please contact us and we will remove it promptly.",
        ],
        'footer' => [
            'about'     => 'Free online board games for everyone. Play on desktop, tablet or phone.',
            'copyright' => '© {year} Board Games. All rights reserved.',
            'developer' => 'Developed by Manoj & Astha',
            'links'     => [
                ['label' => 'Contact', 'url' => './#contact'],
                ['label' => 'Disclaimer', 'url' => './#disclaimer'],
            ],
        ],
        'ads' => [
            'header'            => '',
            'footer'            => '',
            'grid'              => '',
            'grid_every'        => 8,
            'play_top'          => '',
            'play_side'         => '',
            'play_bottom'       => '',
            'show_placeholders' => true,
        ],
    ];
}

/** Merge saved settings over defaults so new keys always exist. */
function merge_defaults(array $defaults, array $saved): array
{
    foreach ($defaults as $k => $v) {
        if (!array_key_exists($k, $saved)) {
            $saved[$k] = $v;
        } elseif (is_array($v) && is_array($saved[$k]) && !array_is_list($v)) {
            $saved[$k] = merge_defaults($v, $saved[$k]);
        }
    }
    return $saved;
}

function settings(): array
{
    static $cache = null;
    if ($cache === null) {
        $cache = merge_defaults(default_settings(), store_load('settings', []));
    }
    return $cache;
}

function default_games(): array
{
    $list = [
        ['tic-tac-toe', 'Tic Tac Toe', 'Strategy', '❌', '#ff6b6b', 'Get three in a row before the computer does. Easy and unbeatable modes.'],
        ['four-in-a-row', 'Four in a Row', 'Strategy', '🔴', '#4dabf7', 'Drop discs and line up four — across, down or diagonal.'],
        ['reversi', 'Reversi', 'Strategy', '⚫', '#51cf66', 'Outflank and flip your opponent\'s discs to own the board.'],
        ['memory-match', 'Memory Match', 'Puzzle', '🃏', '#cc5de8', 'Flip the cards and find every matching pair in as few moves as you can.'],
        ['snakes-and-ladders', 'Snakes & Ladders', 'Dice', '🎲', '#fcc419', 'Roll the dice, climb the ladders and dodge the snakes to reach 100.'],
        ['sliding-puzzle', 'Sliding Puzzle', 'Puzzle', '🧩', '#20c997', 'Slide the tiles back into order from 1 to 15.'],
    ];
    $games = [];
    foreach ($list as $i => [$slug, $title, $cat, $emoji, $color, $desc]) {
        $games[] = [
            'id'          => $slug,
            'slug'        => $slug,
            'title'       => $title,
            'category'    => $cat,
            'description' => $desc,
            'emoji'       => $emoji,
            'color'       => $color,
            'thumb'       => '',
            'entry'       => 'index.html',
            'enabled'     => true,
            'featured'    => $i < 2,
            'order'       => ($i + 1) * 10,
            'plays'       => 0,
            'created'     => date('c'),
        ];
    }
    return $games;
}

function games_all(): array
{
    $games = store_load('games', null);
    if ($games === null) {
        $games = default_games();
        store_save('games', $games);
    }
    usort($games, fn($a, $b) => ($a['order'] <=> $b['order']) ?: strcmp($a['title'], $b['title']));
    return $games;
}

function games_save(array $games): void
{
    store_save('games', array_values($games));
}

function game_find(string $slug): ?array
{
    foreach (games_all() as $g) {
        if ($g['slug'] === $slug) {
            return $g;
        }
    }
    return null;
}

function admin_account(): array
{
    $acc = store_load('admin', []);
    if (empty($acc['username']) || empty($acc['password'])) {
        $acc = ['username' => 'manoj', 'password' => password_hash('12345', PASSWORD_DEFAULT)];
        store_save('admin', $acc);
    }
    return $acc;
}

/* ------------------------------------------------------------------ helpers */

function e($s): string
{
    return htmlspecialchars((string) $s, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
}

/** Admin-written text: plain text gets paragraphs/line breaks, HTML is kept as-is. */
function rich(string $s): string
{
    if ($s === strip_tags($s)) {
        $paras = preg_split('/\n\s*\n/', trim($s));
        return implode('', array_map(fn($p) => '<p>' . nl2br(e($p)) . '</p>', $paras));
    }
    return $s;
}

function slugify(string $s): string
{
    $s = strtolower(trim($s));
    $s = preg_replace('/[^a-z0-9]+/', '-', $s);
    $s = trim((string) $s, '-');
    return $s !== '' ? substr($s, 0, 60) : 'game-' . substr(bin2hex(random_bytes(3)), 0, 6);
}

function hex_color(string $c, string $fallback): string
{
    return preg_match('/^#[0-9a-f]{6}$/i', $c) ? $c : $fallback;
}

function base_url(): string
{
    // URL path to the app root, works in a sub-folder too.
    $script = str_replace('\\', '/', $_SERVER['SCRIPT_NAME'] ?? '/index.php');
    $dir = rtrim(dirname($script), '/');
    if (str_ends_with($dir, '/admin')) {
        $dir = substr($dir, 0, -6);
    }
    return $dir . '/';
}

function asset(string $path): string
{
    $file = APP_ROOT . '/' . $path;
    $v = is_file($file) ? filemtime($file) : 1;
    return base_url() . $path . '?v=' . $v;
}

function csrf_token(): string
{
    if (empty($_SESSION['csrf'])) {
        $_SESSION['csrf'] = bin2hex(random_bytes(16));
    }
    return $_SESSION['csrf'];
}

function csrf_field(): string
{
    return '<input type="hidden" name="csrf" value="' . e(csrf_token()) . '">';
}

function csrf_check(): void
{
    if (!hash_equals(csrf_token(), (string) ($_POST['csrf'] ?? ''))) {
        http_response_code(400);
        exit('Session expired. Go back, refresh the page and try again.');
    }
}

function flash(?string $msg = null, string $type = 'ok')
{
    if ($msg !== null) {
        $_SESSION['flash'][] = [$type, $msg];
        return null;
    }
    $out = $_SESSION['flash'] ?? [];
    unset($_SESSION['flash']);
    return $out;
}

function redirect(string $url): void
{
    header('Location: ' . $url);
    exit;
}

function thumb_url(array $g): string
{
    if (empty($g['thumb'])) {
        return '';
    }
    if (preg_match('#^https?://#', $g['thumb'])) {
        return $g['thumb'];
    }
    return base_url() . ltrim($g['thumb'], '/');
}

/* --------------------------------------------------------------- ad blocks */

function ad_block(string $slot, string $class = ''): string
{
    $ads = settings()['ads'];
    $code = trim((string) ($ads[$slot] ?? ''));
    if ($code === '') {
        if (empty($ads['show_placeholders'])) {
            return '';
        }
        return '<div class="ad-box ad-empty ' . e($class) . '" data-slot="' . e($slot) . '"><span>Advertisement</span></div>';
    }
    return '<div class="ad-box ' . e($class) . '" data-slot="' . e($slot) . '"><div class="ad-label">Advertisement</div>' . $code . '</div>';
}

/* ---------------------------------------------------------------- layout */

function page_head(string $title, string $description = '', string $bodyClass = ''): void
{
    $s = settings();
    $site = $s['site'];
    $primary = hex_color($site['primary'], '#f6b73c');
    $accent = hex_color($site['accent'], '#7b61ff');
    $theme = $site['theme'] === 'light' ? 'light' : 'dark';
    $description = $description ?: $site['meta_description'];
    ?>
<!DOCTYPE html>
<html lang="en" data-theme="<?= $theme ?>">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title><?= e($title) ?></title>
<meta name="description" content="<?= e($description) ?>">
<meta property="og:title" content="<?= e($title) ?>">
<meta property="og:description" content="<?= e($description) ?>">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Fredoka:wght@500;600;700&family=Inter:wght@400;500;600&display=swap" rel="stylesheet">
<link rel="stylesheet" href="<?= e(asset('assets/style.css')) ?>">
<style>:root{--primary:<?= $primary ?>;--accent:<?= $accent ?>}</style>
<?= $site['head_code'] /* AdSense auto-ads / verification code, entered by the admin */ ?>
</head>
<body class="<?= e($bodyClass) ?>">
<?php
    $h = $s['header'];
    $logo = $site['logo'] ? base_url() . ltrim($site['logo'], '/') : '';
    ?>
<?php if (trim($h['announcement']) !== ''): ?>
<div class="announce"><?= rich($h['announcement']) ?></div>
<?php endif; ?>
<header class="site-header">
  <div class="wrap header-row">
    <a class="brand" href="<?= e(base_url()) ?>">
      <?php if ($logo): ?>
        <img src="<?= e($logo) ?>" alt="" class="brand-logo">
      <?php else: ?>
        <span class="brand-mark"><?= e($site['logo_emoji']) ?></span>
      <?php endif; ?>
      <span class="brand-text">
        <span class="brand-title"><?= e($h['title']) ?></span>
        <?php if ($site['tagline']): ?><span class="brand-tag"><?= e($site['tagline']) ?></span><?php endif; ?>
      </span>
    </a>
    <button class="nav-toggle" aria-label="Menu" onclick="document.body.classList.toggle('nav-open')"><span></span><span></span><span></span></button>
    <nav class="main-nav">
      <?php foreach ($h['nav'] as $n): ?>
        <a href="<?= e($n['url']) ?>"><?= e($n['label']) ?></a>
      <?php endforeach; ?>
    </nav>
  </div>
</header>
<div class="wrap header-ad"><?= ad_block('header', 'ad-banner') ?></div>
<?php
}

function page_foot(): void
{
    $s = settings();
    $f = $s['footer'];
    $copy = str_replace('{year}', date('Y'), $f['copyright']);
    ?>
<footer class="site-footer">
  <div class="wrap"><?= ad_block('footer', 'ad-banner') ?></div>
  <div class="wrap footer-grid">
    <div>
      <div class="footer-brand"><span class="brand-mark sm"><?= e($s['site']['logo_emoji']) ?></span> <?= e($s['header']['title']) ?></div>
      <?php if ($f['about']): ?><p class="muted"><?= e($f['about']) ?></p><?php endif; ?>
    </div>
    <nav class="footer-links">
      <?php foreach ($f['links'] as $l): ?>
        <a href="<?= e($l['url']) ?>"><?= e($l['label']) ?></a>
      <?php endforeach; ?>
    </nav>
  </div>
  <div class="footer-bottom">
    <div class="wrap footer-bottom-row">
      <span><?= e($copy) ?></span>
      <?php if ($f['developer']): ?><span class="dev"><?= e($f['developer']) ?></span><?php endif; ?>
    </div>
  </div>
</footer>
<script src="<?= e(asset('assets/app.js')) ?>"></script>
</body>
</html>
<?php
}
