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

/** Read one data file. Returns null when it is missing or not valid. */
function store_read(string $file): ?array
{
    for ($try = 0; $try < 5; $try++) {
        if (!is_file($file)) {
            return null;
        }
        $raw = @file_get_contents($file);
        if ($raw !== false && $raw !== '') {
            $data = json_decode((string) preg_replace('/^<\?php exit;\s*\?>\s*/', '', $raw), true);
            if (is_array($data)) {
                return $data;
            }
        }
        usleep(30000); // another request may be writing right now: try again
    }
    return null;
}

function store_backup_dir(): string
{
    return DATA_DIR . '/backups';
}

/** Newest good copy: the main file, then the previous version, then the daily backups. */
function store_load(string $name, $default = [])
{
    $file = store_path($name);
    $data = store_read($file);
    if ($data !== null) {
        return $data;
    }
    $candidates = [DATA_DIR . '/' . basename($file, '.php') . '.bak.php'];
    $daily = glob(store_backup_dir() . '/' . basename($file, '.php') . '-*.php') ?: [];
    rsort($daily);
    foreach (array_merge($candidates, $daily) as $f) {
        if (($data = store_read($f)) !== null) {
            return $data;
        }
    }
    return $default;
}

/** True when there is any saved copy (so defaults must never overwrite it). */
function store_exists(string $name): bool
{
    $base = basename(store_path($name), '.php');
    return is_file(store_path($name)) || is_file(DATA_DIR . "/$base.bak.php") || (bool) glob(store_backup_dir() . "/$base-*.php");
}

/** Save safely: write a temp file and swap it in, so readers never see a half-written file. */
function store_save(string $name, $data): void
{
    if (!is_dir(DATA_DIR)) {
        mkdir(DATA_DIR, 0755, true);
    }
    $file = store_path($name);
    $base = basename($file, '.php');
    $json = json_encode($data, JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE);
    if ($json === false) {
        return;
    }
    // Keep the previous version and one copy per day (last 30 days) of the important files.
    if (in_array($name, ['games', 'pages', 'settings', 'admin', 'push_keys', 'push_subs'], true) && store_read($file) !== null) {
        @copy($file, DATA_DIR . "/$base.bak.php");
        $dir = store_backup_dir();
        if (!is_dir($dir)) {
            @mkdir($dir, 0755, true);
        }
        $today = "$dir/$base-" . date('Y-m-d') . '.php';
        if (!is_file($today)) {
            @copy($file, $today);
            $old = glob("$dir/$base-*.php") ?: [];
            sort($old);
            foreach (array_slice($old, 0, max(0, count($old) - 30)) as $f) {
                @unlink($f);
            }
        }
    }
    $tmp = $file . '.' . bin2hex(random_bytes(4)) . '.tmp';
    if (file_put_contents($tmp, "<?php exit; ?>\n" . $json, LOCK_EX) === false) {
        @unlink($tmp);
        return;
    }
    if (!@rename($tmp, $file)) { // Windows hosts: rename can't replace, fall back
        file_put_contents($file, "<?php exit; ?>\n" . $json, LOCK_EX);
        @unlink($tmp);
    }
}

/** Read-modify-write under a lock, so two visitors can't overwrite each other. */
function store_update(string $name, callable $fn, $default = [])
{
    if (!is_dir(DATA_DIR)) {
        mkdir(DATA_DIR, 0755, true);
    }
    $lock = fopen(DATA_DIR . '/.' . preg_replace('/[^a-z0-9_-]/i', '', $name) . '.lock', 'c');
    flock($lock, LOCK_EX);
    try {
        $data = $fn(store_load($name, $default));
        store_save($name, $data);
        return $data;
    } finally {
        flock($lock, LOCK_UN);
        fclose($lock);
    }
}

/* ----------------------------------------------------------------- defaults */

function default_settings(): array
{
    return [
        'site' => [
            'name'             => 'Board Games',
            'app_name'         => 'Board Games',
            'pwa'              => true,
            'seo_title'        => 'Board Games — Play Free Online Board Games',
            'tagline'          => 'Classic board games, free to play in your browser',
            'meta_description' => 'Play free online board games in your browser: Tic Tac Toe, Four in a Row, Reversi, Snakes & Ladders, Memory Match and more. No download, works on mobile.',
            'url'              => '',
            'pretty_urls'      => 'auto',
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
                ['label' => 'About', 'url' => './about-us'],
                ['label' => 'Contact', 'url' => './contact'],
            ],
        ],
        'home' => [
            'hero_show'       => true,
            'hero_badge'      => 'Free • No download • Mobile friendly',
            'hero_title'      => 'Pick a board. Make your move.',
            'hero_subtitle'   => 'A hand-picked collection of classic board and puzzle games. Choose any game from the grid and start playing instantly.',
            'hero_button'     => 'Browse games',
            'grid_title'      => 'All games',
            'show_categories' => true,
            'about_show'      => true,
            'about_title'     => 'Free online board games for everyone',
            'about_text'      => "Board Games is a free collection of classic board and puzzle games you can play right in your web browser. There is nothing to download or install, and every game works on phones, tablets and computers.\n\nChallenge the computer at Tic Tac Toe, Four in a Row and Reversi, play Snakes & Ladders with a friend on the same device, or train your brain with Memory Match and the Sliding Puzzle. New games are added regularly.",
            // used on the Contact page
            'contact_email'   => 'contact@example.com',
            'contact_phone'   => '',
            'contact_address' => 'Kathmandu, Nepal',
            'contact_form'    => true,
        ],
        'footer' => [
            'about'     => 'Free online board games for everyone. Play on desktop, tablet or phone.',
            'copyright' => '© {year} Board Games. All rights reserved.',
            'developer' => 'Developed by Manoj & Astha',
            'links'     => [],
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
        'push' => [
            'enabled'     => true,
            'button'      => '🔔 Get updates',
            'invite'      => true,
            'invite_text' => 'Get a notification when we add new games?',
            'invite_wait' => 40,
            'auto_new'    => true,
            'auto_app'    => true,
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

/* --------------------------------------------------------------- games */

/** SEO text ("how to play") for the built-in games. */
function builtin_game_content(string $slug): string
{
    $c = [
        'tic-tac-toe' => "<h2>How to play Tic Tac Toe</h2><p>Tic Tac Toe (also called Noughts and Crosses or X and O) is played on a 3×3 grid. You are X and the computer is O. Take turns placing your mark in an empty square. The first player to get three marks in a row — across, down or diagonally — wins. If all nine squares are filled with no line of three, the game is a draw.</p><h3>Game modes</h3><ul><li><b>Easy</b> — the computer sometimes makes mistakes, great for kids and beginners.</li><li><b>Hard</b> — the computer plays perfectly. Can you force a draw?</li><li><b>2 Players</b> — play against a friend on the same phone or computer.</li></ul><h3>Tips to win</h3><p>Start in the centre or a corner, always block your opponent's two-in-a-row, and try to create a “fork”: a move that makes two winning threats at once.</p>",
        'four-in-a-row' => "<h2>How to play Four in a Row</h2><p>Four in a Row is a classic connect-four style strategy game on a 7-column, 6-row board. You play red and the computer plays yellow. Tap a column to drop your disc; it falls to the lowest empty space. The first player to line up four discs in a row — horizontally, vertically or diagonally — wins.</p><h3>Strategy tips</h3><ul><li>Control the centre column: it is part of the most possible lines.</li><li>Watch for diagonal threats, they are the easiest to miss.</li><li>Try to build two threats at once so your opponent can only block one.</li></ul><p>Play against the computer or switch to <b>2 Players</b> mode to challenge a friend on the same device.</p>",
        'reversi' => "<h2>How to play Reversi</h2><p>Reversi is a two-player strategy board game played on an 8×8 board. You play black and the computer plays white. Place a disc so that it traps one or more of your opponent's discs in a straight line (across, down or diagonal) between your new disc and another of your discs. All trapped discs flip to your colour.</p><p>If you have no legal move you must pass. The game ends when neither player can move, and the player with the most discs wins.</p><h3>Tips to win</h3><ul><li>Corners can never be flipped — grab them whenever you can.</li><li>Avoid the squares next to corners early in the game.</li><li>Having fewer discs in the middle game often means more moves later.</li></ul><p>Turn on <b>Hints</b> to see every legal move as a small dot.</p>",
        'memory-match' => "<h2>How to play Memory Match</h2><p>Memory Match is a card matching game that trains your concentration and short-term memory. All cards start face down. Flip two cards per turn: if they show the same picture they stay open, otherwise they turn back over. Remember where each picture is and find every pair.</p><p>Try to finish in as few moves and as little time as possible. Choose <b>Easy 4×4</b> (8 pairs) or <b>Hard 6×6</b> (18 pairs). Your best score is saved on your device.</p><p>Memory games are great for kids and adults alike — a quick brain workout you can play anywhere, on mobile or desktop.</p>",
        'snakes-and-ladders' => "<h2>How to play Snakes &amp; Ladders</h2><p>Snakes and Ladders is a classic dice board game for all ages. Both players start off the board. Roll the dice and move your token forward by that number of squares. Land at the bottom of a ladder and you climb straight up; land on a snake's head and you slide down to its tail.</p><p>The first player to reach square 100 wins — but you need the exact number to land on 100.</p><p>Play against the computer, or choose <b>2 Players</b> to play with a friend or family member on the same phone, tablet or computer.</p>",
        'sliding-puzzle' => "<h2>How to play the Sliding Puzzle</h2><p>The Sliding Puzzle (also known as the 15 Puzzle) is a classic logic puzzle. Numbered tiles are mixed up on a grid with one empty space. Tap or click a tile next to the gap to slide it. Put all the tiles back in order — 1, 2, 3 … — with the gap in the bottom-right corner.</p><p>Choose 3×3 for a quick game, 4×4 for the classic 15 Puzzle, or 5×5 for a real challenge. On a computer you can also use the arrow keys.</p><h3>Tip</h3><p>Solve the puzzle row by row: finish the top row first, then the next, and solve the last two rows together.</p>",
    ];
    return $c[$slug] ?? '';
}

function default_games(): array
{
    $list = [
        ['tic-tac-toe', 'Tic Tac Toe', 'Strategy', '❌', '#ff6b6b', 'Get three in a row before the computer does. Easy and unbeatable modes.', 'Tic Tac Toe — Play Free Online vs Computer or 2 Players', 'Play Tic Tac Toe (X and O) online for free. Beat the computer on easy or hard, or play with a friend. No download, works on mobile.'],
        ['four-in-a-row', 'Four in a Row', 'Strategy', '🔴', '#4dabf7', 'Drop discs and line up four — across, down or diagonal.', 'Four in a Row — Free Online Connect 4 Game', 'Play Four in a Row online for free against the computer or a friend. Drop your discs and connect four to win. No download needed.'],
        ['reversi', 'Reversi', 'Strategy', '⚫', '#51cf66', 'Outflank and flip your opponent\'s discs to own the board.', 'Reversi — Play Free Online Against the Computer', 'Play Reversi online for free. Flip your opponent\'s discs, grab the corners and win the board. Works on phone, tablet and computer.'],
        ['memory-match', 'Memory Match', 'Puzzle', '🃏', '#cc5de8', 'Flip the cards and find every matching pair in as few moves as you can.', 'Memory Match — Free Online Card Matching Game', 'Play Memory Match online for free. Flip the cards, find all the pairs and train your brain. Easy 4×4 and hard 6×6 modes.'],
        ['snakes-and-ladders', 'Snakes & Ladders', 'Dice', '🎲', '#fcc419', 'Roll the dice, climb the ladders and dodge the snakes to reach 100.', 'Snakes and Ladders — Play Free Online Dice Game', 'Play Snakes and Ladders online for free against the computer or with a friend. Roll the dice, climb ladders, avoid snakes and reach 100.'],
        ['sliding-puzzle', 'Sliding Puzzle', 'Puzzle', '🧩', '#20c997', 'Slide the tiles back into order from 1 to 15.', 'Sliding Puzzle (15 Puzzle) — Play Free Online', 'Play the classic Sliding Puzzle / 15 Puzzle online for free. 3×3, 4×4 and 5×5 boards. Works on mobile and desktop.'],
    ];
    $games = [];
    foreach ($list as $i => [$slug, $title, $cat, $emoji, $color, $desc, $seoTitle, $seoDesc]) {
        $games[] = [
            'id'              => $slug,
            'slug'            => $slug,
            'title'           => $title,
            'category'        => $cat,
            'description'     => $desc,
            'seo_title'       => $seoTitle,
            'seo_description' => $seoDesc,
            'content'         => builtin_game_content($slug),
            'emoji'           => $emoji,
            'color'           => $color,
            'thumb'           => '',
            'entry'           => 'index.html',
            'enabled'         => true,
            'featured'        => $i < 2,
            'order'           => ($i + 1) * 10,
            'plays'           => 0,
            'created'         => date('c'),
            'updated'         => date('c'),
        ];
    }
    return $games;
}

function games_all(): array
{
    $games = store_load('games', null);
    if ($games === null) {
        $games = default_games();
        if (!store_exists('games')) { // brand-new site only: never overwrite an existing list
            store_save('games', $games);
        }
    }
    // Upgrade games saved by an older version: add the SEO fields.
    $changed = false;
    $defaults = array_column(default_games(), null, 'slug');
    foreach ($games as &$g) {
        if (!array_key_exists('content', $g)) {
            $d = $defaults[$g['slug']] ?? null;
            $g['content'] = $d['content'] ?? '';
            $g['seo_title'] = $d['seo_title'] ?? '';
            $g['seo_description'] = $d['seo_description'] ?? '';
            $g['updated'] = $g['updated'] ?? ($g['created'] ?? date('c'));
            $changed = true;
        }
    }
    unset($g);
    if ($changed && store_read(store_path('games')) !== null) {
        store_save('games', $games);
    }
    // Ready-made page text (inc/game-texts.json) for games that have not received it yet.
    foreach ($games as &$g) {
        $g = game_text_apply($g);
    }
    unset($g);
    // Play counts live in their own file (written on every visit).
    $plays = store_load('plays', []);
    foreach ($games as &$g) {
        $g['plays'] = (int) ($g['plays'] ?? 0) + (int) ($plays[$g['slug']] ?? 0);
    }
    unset($g);
    usort($games, fn($a, $b) => ($a['order'] <=> $b['order']) ?: strcmp($a['title'], $b['title']));
    return $games;
}

/* ------------------------------------------------- ready-made game page text */

/** Text library for known games, keyed by slug (inc/game-texts.json). */
function game_texts(): array
{
    static $t = null;
    if ($t === null) {
        $raw = @file_get_contents(__DIR__ . '/game-texts.json');
        $t = is_string($raw) ? (json_decode($raw, true) ?: []) : [];
    }
    return $t;
}

/** The library entry for a game: by its address (slug), or else by its name. */
function game_text_for(array $g): ?array
{
    $t = game_texts();
    $slug = (string) ($g['slug'] ?? '');
    if (isset($t[$slug])) {
        return $t[$slug];
    }
    $squash = fn($s) => preg_replace('/[^a-z0-9]/', '', strtolower((string) $s));
    $keys = array_filter([$squash($slug), $squash($g['title'] ?? '')]);
    foreach ($t as $k => $row) {
        if (in_array($squash($k), $keys, true) || in_array($squash($row['name']), $keys, true)) {
            return $row;
        }
    }
    // "chess-master" or "Chess Master" → Chess (the longest name that starts the address).
    $best = null;
    $bestLen = 0;
    foreach ([$slug, slugify((string) ($g['title'] ?? ''))] as $have) {
        foreach ($t as $k => $row) {
            foreach ([$k, slugify($row['name'])] as $want) {
                if (str_starts_with($have . '-', $want . '-') && strlen($want) > $bestLen) {
                    $best = $row;
                    $bestLen = strlen($want);
                }
            }
        }
    }
    return $best;
}

/**
 * Put the library text into a game that has not had it yet (text_v unset).
 * $onlyEmpty keeps anything the admin already typed.
 */
function game_text_apply(array $g, bool $onlyEmpty = false): array
{
    if (!empty($g['text_v'])) {
        return $g;
    }
    $row = game_text_for($g);
    if ($row) {
        foreach (['category', 'description', 'seo_title', 'seo_description', 'content'] as $k) {
            if (!$onlyEmpty || trim((string) ($g[$k] ?? '')) === '') {
                $g[$k] = $row[$k];
            }
        }
        $g['text_v'] = 1;
    }
    return $g;
}

/** Save the library text into the games file once (called from the admin). */
function game_texts_store(bool $force = false): int
{
    $n = 0;
    $raw = store_load('games', null);
    if (!is_array($raw)) {
        return 0;
    }
    $need = false;
    foreach ($raw as $g) {
        if (($force || empty($g['text_v'])) && game_text_for($g)) {
            $need = true;
        }
    }
    if (!$need) {
        return 0;
    }
    store_update('games', function ($games) use ($force, &$n) {
        foreach ($games as &$g) {
            if ($force) {
                unset($g['text_v']);
            }
            if (empty($g['text_v']) && game_text_for($g)) {
                $g = game_text_apply($g);
                $g['updated'] = date('c');
                $n++;
            }
        }
        unset($g);
        return $games;
    }, []);
    return $n;
}

/** A game's categories ("Strategy, Cards" → ['Strategy', 'Cards']). */
function game_cats(array $g): array
{
    return array_values(array_filter(array_map('trim', explode(',', (string) ($g['category'] ?? '')))));
}

function games_save(array $games): void
{
    // Totals already include the separate play counter: keep them here and reset the counter.
    $lock = data_lock('plays');
    flock($lock, LOCK_EX);
    $plays = store_load('plays', []);
    foreach ($games as &$g) {
        $g['plays'] = max((int) ($g['plays'] ?? 0), 0);
    }
    unset($g);
    store_save('games', array_values($games));
    if ($plays) {
        store_save('plays', []);
    }
    flock($lock, LOCK_UN);
    fclose($lock);
}

function data_lock(string $name)
{
    if (!is_dir(DATA_DIR)) {
        @mkdir(DATA_DIR, 0755, true);
    }
    return fopen(DATA_DIR . '/.' . $name . '.lock', 'c');
}

/* -------------------------------------------------------------- ratings */

/** Starting rating shown before visitors rate: set per game in the admin, otherwise a fixed value made from the game's name. */
function rating_base(array $g): array
{
    $h = crc32('rating-' . $g['slug']);
    $count = isset($g['rating_count']) && $g['rating_count'] !== '' ? max(0, (int) $g['rating_count']) : 500 + ($h % 2500);
    $avg = isset($g['rating_avg']) && $g['rating_avg'] !== '' ? min(5, max(1, (float) $g['rating_avg'])) : 4.1 + (($h >> 12) % 91) / 100;
    return [$avg, $count];
}

/** Ratings given by visitors: [count, average]. */
function rating_real(string $slug): array
{
    $r = store_load('ratings', [])[$slug] ?? ['sum' => 0, 'count' => 0];
    return [(int) $r['count'], $r['count'] ? $r['sum'] / $r['count'] : 0];
}

/** What visitors see: [average 1-5, number of ratings]. */
function rating(array $g): array
{
    [$bAvg, $bCount] = rating_base($g);
    [$rCount, $rAvg] = rating_real($g['slug']);
    $count = $bCount + $rCount;
    $avg = $count ? ($bAvg * $bCount + $rAvg * $rCount) / $count : 0;
    return [round($avg, 1), $count];
}

function stars_html(float $avg): string
{
    $pct = max(0, min(100, $avg / 5 * 100));
    return '<span class="stars" aria-hidden="true"><span class="stars-on" style="width:' . $pct . '%">★★★★★</span>★★★★★</span>';
}

/** Count a visit to a game. Only real visits: not the offline downloader. */
function count_play(string $slug): void
{
    $mode = $_SERVER['HTTP_SEC_FETCH_MODE'] ?? 'navigate';
    if ($mode !== 'navigate' || !empty($_SERVER['HTTP_SERVICE_WORKER'])) {
        return;
    }
    $_SESSION['played'] ??= [];
    if (!empty($_SESSION['played'][$slug])) {
        return;
    }
    $_SESSION['played'][$slug] = 1;
    $lock = data_lock('plays');
    flock($lock, LOCK_EX);
    $plays = store_load('plays', []);
    $plays[$slug] = (int) ($plays[$slug] ?? 0) + 1;
    store_save('plays', $plays);
    flock($lock, LOCK_UN);
    fclose($lock);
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

/* --------------------------------------------------------------- pages */

function default_pages(): array
{
    // Carry over text from older versions where contact/disclaimer lived on the homepage.
    $old = store_load('settings', [])['home'] ?? [];
    $contactIntro = $old['contact_text'] ?? 'Have a question, found a bug, or want your game featured here? Send us a message using the form below and we will get back to you as soon as possible.';
    $disclaimer = $old['disclaimer_text'] ?? "All games on {site} are provided for entertainment purposes only. The games are free to play and do not involve real money or gambling.\n\nSome games may be developed by third parties; all trademarks and copyrights belong to their respective owners. This website displays advertisements to keep the games free. We are not responsible for the content of external websites linked through ads.\n\nIf you believe any content here infringes your rights, please contact us and we will remove it promptly.";

    $p = fn($slug, $title, $desc, $content, $type = 'text') => [
        'slug' => $slug, 'title' => $title, 'description' => $desc, 'content' => $content,
        'type' => $type, 'footer' => true, 'enabled' => true, 'updated' => date('c'),
    ];
    return [
        $p('about-us', 'About Us', 'Learn about {site}, a free collection of online board games you can play in your browser.',
            "{site} is a free website where you can play classic board and puzzle games directly in your web browser — no downloads, no sign-ups.\n\nOur goal is simple: bring the board games everyone loves to every phone, tablet and computer, with clean design and fair computer opponents.\n\n{site} is developed by Manoj & Astha. We add new games regularly. If you have an idea for a game, we would love to hear it on our contact page."),
        $p('contact', 'Contact Us', 'Get in touch with the {site} team. Questions, bug reports and game suggestions are welcome.', $contactIntro, 'contact'),
        $p('privacy-policy', 'Privacy Policy', 'Read the privacy policy of {site}: what data we collect, how cookies and advertising work, and your choices.',
            "Last updated: {date}\n\nThis Privacy Policy explains how {site} (“we”, “us”) handles information when you use our website.\n\n<b>Information we collect.</b> We do not require you to create an account. If you send us a message through the contact form, we store your name, email address and message so we can reply. Like most websites, our server may log basic technical information such as your IP address, browser type and the pages you visit.\n\n<b>Cookies.</b> We use cookies to keep the website working (for example, game counters and form security). Some games save your best score in your browser's local storage.\n\n<b>Advertising.</b> We use Google AdSense to show ads. Google and its partners use cookies to serve ads based on your previous visits to this and other websites. Google's use of advertising cookies enables it and its partners to serve ads to you based on your visits to our site and/or other sites on the Internet. You can opt out of personalised advertising by visiting Google Ads Settings (https://www.google.com/settings/ads). You can learn more at https://policies.google.com/technologies/ads.\n\n<b>Children.</b> Our games are suitable for all ages, but we do not knowingly collect personal information from children under 13.\n\n<b>Your choices.</b> You can block or delete cookies in your browser settings. To ask us to delete a message you sent, contact us.\n\n<b>Contact.</b> If you have questions about this policy, please use our contact page or email {email}."),
        $p('terms-and-conditions', 'Terms and Conditions', 'The terms and conditions for using {site} and its free online games.',
            "Last updated: {date}\n\nBy using {site} you agree to these Terms and Conditions. If you do not agree, please do not use the website.\n\n<b>Use of the website.</b> All games are free to play for personal, non-commercial entertainment. You agree not to misuse the website, attempt to break its security, or copy its content for commercial use without permission.\n\n<b>Intellectual property.</b> The website design, text and original games belong to {site}. Third-party games and trademarks belong to their respective owners.\n\n<b>No warranty.</b> The website and games are provided “as is”. We do our best to keep everything working but do not guarantee that the website will always be available or error-free.\n\n<b>Limitation of liability.</b> {site} is not liable for any loss or damage arising from the use of this website.\n\n<b>Advertising and external links.</b> The website shows advertisements and may link to other websites. We are not responsible for their content or practices.\n\n<b>Changes.</b> We may update these terms at any time. The latest version is always on this page.\n\n<b>Contact.</b> Questions about these terms? Contact us at {email}."),
        $p('disclaimer', 'Disclaimer', 'Disclaimer for {site}: games are for entertainment only and involve no real money.', $disclaimer),
    ];
}

function pages_all(): array
{
    $pages = store_load('pages', null);
    if ($pages === null) {
        $pages = default_pages();
        if (!store_exists('pages')) {
            store_save('pages', $pages);
        }
    }
    return $pages;
}

function page_find(string $slug): ?array
{
    foreach (pages_all() as $p) {
        if ($p['slug'] === $slug) {
            return $p;
        }
    }
    return null;
}

/** Fill {site}, {email}, {year}, {date} placeholders in page text. */
function fill_vars(string $s): string
{
    $set = settings();
    return strtr($s, [
        '{site}'  => $set['site']['name'],
        '{email}' => $set['home']['contact_email'],
        '{year}'  => date('Y'),
        '{date}'  => date('j F Y'),
    ]);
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

/* ---------------------------------------------------------------- URLs */

/** Clean URLs (/game/tic-tac-toe) work when the .htaccess rewrite rules are active. */
function pretty_urls(): bool
{
    $mode = settings()['site']['pretty_urls'];
    if ($mode === 'on') {
        return true;
    }
    if ($mode === 'off') {
        return false;
    }
    foreach (['BG_PRETTY', 'REDIRECT_BG_PRETTY', 'REDIRECT_REDIRECT_BG_PRETTY'] as $k) {
        if (!empty($_SERVER[$k]) || getenv($k)) {
            return true;
        }
    }
    return false;
}

function site_origin(): string
{
    $url = rtrim(trim(settings()['site']['url']), '/');
    if (preg_match('#^https?://[^/]+#', $url, $m)) {
        return $m[0];
    }
    $https = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off')
        || (($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '') === 'https')
        || (($_SERVER['SERVER_PORT'] ?? '') == 443);
    $host = preg_replace('/[^a-z0-9.:\-\[\]]/i', '', $_SERVER['HTTP_HOST'] ?? 'localhost');
    return ($https ? 'https' : 'http') . '://' . $host;
}

function abs_url(string $path): string
{
    return preg_match('#^https?://#', $path) ? $path : site_origin() . $path;
}

function game_url(string $slug): string
{
    return pretty_urls() ? base_url() . 'game/' . rawurlencode($slug) : base_url() . 'play.php?g=' . rawurlencode($slug);
}

function page_url(string $slug): string
{
    return pretty_urls() ? base_url() . rawurlencode($slug) : base_url() . 'page.php?p=' . rawurlencode($slug);
}

/** Address of the game's own start file (loaded inside the game page). */
function game_src(array $g): string
{
    return base_url() . 'games/' . rawurlencode($g['slug']) . '/' . implode('/', array_map('rawurlencode', explode('/', $g['entry'])));
}

/** Turn a menu link typed in the admin into a working URL. */
function link_url(string $u): string
{
    $u = trim($u);
    $legacy = ['./#contact' => 'contact', '#contact' => 'contact', './#disclaimer' => 'disclaimer', '#disclaimer' => 'disclaimer'];
    if (isset($legacy[$u])) {
        return page_url($legacy[$u]);
    }
    if (str_starts_with($u, './')) {
        $rest = substr($u, 2);
        if (preg_match('/^[a-z0-9-]+$/', $rest) && page_find($rest)) {
            return page_url($rest);
        }
        return base_url() . $rest;
    }
    if (str_starts_with($u, '#')) {
        return base_url() . $u;
    }
    return $u;
}

/* ------------------------------------------------------------------ helpers */

function e($s): string
{
    return htmlspecialchars((string) $s, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
}

/** Admin-written text: plain text gets paragraphs/line breaks, HTML is kept as-is. */
function rich(string $s): string
{
    // Paragraphs are made from blank lines unless the text already uses block HTML.
    if (!preg_match('/<(p|div|h[1-6]|ul|ol|table|section|br)\b/i', $s)) {
        $paras = preg_split('/\n\s*\n/', trim($s));
        return implode('', array_map(fn($p) => '<p>' . nl2br($p === strip_tags($p) ? e($p) : $p) . '</p>', $paras));
    }
    return $s;
}

function plain(string $s, int $len = 160): string
{
    $t = trim(preg_replace('/\s+/', ' ', html_entity_decode(strip_tags($s), ENT_QUOTES, 'UTF-8')));
    return mb_strlen($t) > $len ? rtrim(mb_substr($t, 0, $len - 1)) . '…' : $t;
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

function redirect(string $url, int $code = 302): void
{
    header('Location: ' . $url, true, $code);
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

/** Picture for Google / social sharing: card picture, else the game's cover.png, else the logo. */
function share_image(?array $g = null): string
{
    if ($g) {
        if ($t = thumb_url($g)) {
            return abs_url($t);
        }
        foreach (['cover.jpg', 'cover.png', 'thumbnail.png', 'thumbnail.jpg'] as $f) {
            if (is_file(GAMES_DIR . '/' . $g['slug'] . '/' . $f)) {
                return abs_url(base_url() . 'games/' . rawurlencode($g['slug']) . '/' . $f);
            }
        }
    }
    $logo = settings()['site']['logo'];
    if ($logo) {
        return abs_url(base_url() . ltrim($logo, '/'));
    }
    if ($g === null) {
        foreach (games_all() as $first) {
            if (!empty($first['enabled']) && ($img = share_image($first))) {
                return $img;
            }
        }
    }
    return '';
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

/**
 * $seo: canonical (path or URL), image, type (website|article), jsonld (list of arrays), noindex (bool)
 */
function page_head(string $title, string $description = '', string $bodyClass = '', array $seo = []): void
{
    $s = settings();
    $site = $s['site'];
    $primary = hex_color($site['primary'], '#f6b73c');
    $accent = hex_color($site['accent'], '#7b61ff');
    $theme = $site['theme'] === 'light' ? 'light' : 'dark';
    $description = plain($description ?: $site['meta_description'], 300);
    $canonical = isset($seo['canonical']) ? abs_url($seo['canonical']) : '';
    $image = $seo['image'] ?? share_image();
    ?>
<!DOCTYPE html>
<html lang="en" data-theme="<?= $theme ?>">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title><?= e($title) ?></title>
<meta name="description" content="<?= e($description) ?>">
<?php if (!empty($seo['noindex'])): ?><meta name="robots" content="noindex, follow">
<?php else: ?><meta name="robots" content="index, follow, max-image-preview:large">
<?php endif; ?>
<?php if ($canonical): ?><link rel="canonical" href="<?= e($canonical) ?>">
<meta property="og:url" content="<?= e($canonical) ?>">
<?php endif; ?>
<meta property="og:site_name" content="<?= e($site['name']) ?>">
<meta property="og:type" content="<?= e($seo['type'] ?? 'website') ?>">
<meta property="og:title" content="<?= e($title) ?>">
<meta property="og:description" content="<?= e($description) ?>">
<?php if ($image): ?><meta property="og:image" content="<?= e($image) ?>">
<meta name="twitter:image" content="<?= e($image) ?>">
<?php endif; ?>
<meta name="twitter:card" content="<?= $image ? 'summary_large_image' : 'summary' ?>">
<meta name="twitter:title" content="<?= e($title) ?>">
<meta name="twitter:description" content="<?= e($description) ?>">
<meta name="theme-color" content="<?= $theme === 'light' ? '#f6f4ef' : '#0e1020' ?>">
<?php if (!empty($site['pwa'])): ?>
<link rel="manifest" href="<?= e(base_url()) ?>manifest.php">
<link rel="apple-touch-icon" href="<?= e(base_url()) ?>assets/icons/apple-touch-icon.png">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">
<meta name="apple-mobile-web-app-title" content="<?= e($site['app_name'] ?: $site['name']) ?>">
<?php endif; ?>
<link rel="icon" href="data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'><text y='.9em' font-size='90'><?= rawurlencode($site['logo_emoji'] ?: '🎲') ?></text></svg>">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Fredoka:wght@500;600;700&family=Inter:wght@400;500;600&display=swap" rel="stylesheet">
<link rel="stylesheet" href="<?= e(asset('assets/style.css')) ?>">
<style>:root{--primary:<?= $primary ?>;--accent:<?= $accent ?>}</style>
<?php foreach ($seo['jsonld'] ?? [] as $ld): ?>
<script type="application/ld+json"><?= json_encode($ld, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE | JSON_HEX_TAG) ?></script>
<?php endforeach; ?>
<?= $site['head_code'] /* AdSense auto-ads / verification code, entered by the admin */ ?>
</head>
<body class="<?= e($bodyClass) ?>" data-base="<?= e(base_url()) ?>" data-pwa="<?= !empty($site['pwa']) ? '1' : '0' ?>"<?php if (!empty($s['push']['enabled'])): ?> data-push="<?= e(base_url()) ?>push-subscribe.php"<?php if (!empty($s['push']['auto_app'])): ?> data-push-auto="1"<?php endif; ?><?php if (!empty($s['push']['invite'])): ?> data-push-invite="<?= e($s['push']['invite_text']) ?>" data-push-wait="<?= (int) $s['push']['invite_wait'] ?>"<?php endif; endif; ?>>
<?php
    $h = $s['header'];
    $logo = $site['logo'] ? base_url() . ltrim($site['logo'], '/') : '';
    ?>
<?php if (trim($h['announcement']) !== ''): ?>
<div class="announce"><?= rich($h['announcement']) ?></div>
<?php endif; ?>
<header class="site-header">
  <div class="wrap header-row">
    <a class="brand" href="<?= e(base_url()) ?>" aria-label="<?= e($site['name']) ?> home">
      <?php if ($logo): ?>
        <img src="<?= e($logo) ?>" alt="<?= e($site['name']) ?>" class="brand-logo">
      <?php else: ?>
        <span class="brand-mark" aria-hidden="true"><?= e($site['logo_emoji']) ?></span>
      <?php endif; ?>
      <span class="brand-text">
        <span class="brand-title"><?= e($h['title']) ?></span>
        <?php if ($site['tagline']): ?><span class="brand-tag"><?= e($site['tagline']) ?></span><?php endif; ?>
      </span>
    </a>
    <button class="nav-toggle" aria-label="Menu" onclick="document.body.classList.toggle('nav-open')"><span></span><span></span><span></span></button>
    <nav class="main-nav" aria-label="Main">
      <?php foreach ($h['nav'] as $n): if (in_array(trim($n['url']), ['./#disclaimer', '#disclaimer'], true)) { continue; } // legacy: now a footer page ?>
        <a href="<?= e(link_url($n['url'])) ?>"><?= e($n['label']) ?></a>
      <?php endforeach; ?>
      <button type="button" class="install-btn" id="install-btn" hidden>📲 Install app</button>
      <?php if (!empty($s['push']['enabled'])): ?><button type="button" class="install-btn push-btn" id="push-btn" hidden data-label="<?= e($s['push']['button']) ?>"><?= e($s['push']['button']) ?></button><?php endif; ?>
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
    $links = [];
    foreach (pages_all() as $p) {
        if (!empty($p['enabled']) && !empty($p['footer'])) {
            $links[] = ['label' => $p['title'], 'url' => page_url($p['slug'])];
        }
    }
    foreach ($f['links'] as $l) {
        // links to the old homepage sections are now pages (already listed above)
        if (in_array(trim($l['url']), ['./#contact', '#contact', './#disclaimer', '#disclaimer'], true)) {
            continue;
        }
        $links[] = ['label' => $l['label'], 'url' => link_url($l['url'])];
    }
    ?>
<footer class="site-footer">
  <div class="wrap"><?= ad_block('footer', 'ad-banner') ?></div>
  <div class="wrap footer-grid">
    <div>
      <div class="footer-brand"><span class="brand-mark sm" aria-hidden="true"><?= e($s['site']['logo_emoji']) ?></span> <?= e($s['header']['title']) ?></div>
      <?php if ($f['about']): ?><p class="muted"><?= e($f['about']) ?></p><?php endif; ?>
    </div>
    <nav class="footer-links" aria-label="Footer">
      <?php foreach ($links as $l): ?>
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
