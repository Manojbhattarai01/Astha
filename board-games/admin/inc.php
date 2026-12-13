<?php
require dirname(__DIR__) . '/inc/app.php';
require dirname(__DIR__) . '/inc/push.php';

header('X-Frame-Options: SAMEORIGIN');
header('X-Robots-Tag: noindex, nofollow');

function is_logged_in(): bool
{
    return !empty($_SESSION['admin']) && ($_SESSION['admin'] === admin_account()['username']);
}

function require_login(): void
{
    if (!is_logged_in()) {
        redirect('login.php');
    }
}

/* ------------------------------------------------------- login throttling */

function login_locked(): int
{
    $ip = $_SERVER['REMOTE_ADDR'] ?? 'x';
    $rec = store_load('login_attempts', [])[$ip] ?? null;
    if ($rec && $rec['count'] >= 5 && time() - $rec['time'] < 600) {
        return 600 - (time() - $rec['time']);
    }
    return 0;
}

function login_record(bool $ok): void
{
    $ip = $_SERVER['REMOTE_ADDR'] ?? 'x';
    $all = store_load('login_attempts', []);
    if ($ok) {
        unset($all[$ip]);
    } else {
        $rec = $all[$ip] ?? ['count' => 0, 'time' => time()];
        if (time() - $rec['time'] > 600) {
            $rec = ['count' => 0, 'time' => time()];
        }
        $rec['count']++;
        $rec['time'] = time();
        $all[$ip] = $rec;
    }
    // keep file small
    $all = array_filter($all, fn($r) => time() - $r['time'] < 3600);
    store_save('login_attempts', $all);
}

/* ----------------------------------------------------------- file helpers */

function remove_dir(string $dir): void
{
    if (!is_dir($dir)) {
        return;
    }
    $it = new RecursiveIteratorIterator(
        new RecursiveDirectoryIterator($dir, FilesystemIterator::SKIP_DOTS),
        RecursiveIteratorIterator::CHILD_FIRST
    );
    foreach ($it as $f) {
        $f->isDir() && !$f->isLink() ? rmdir($f->getPathname()) : unlink($f->getPathname());
    }
    rmdir($dir);
}

function upload_error(int $code): string
{
    return match ($code) {
        UPLOAD_ERR_INI_SIZE, UPLOAD_ERR_FORM_SIZE => 'The file is larger than the server allows (upload_max_filesize = ' . ini_get('upload_max_filesize') . ').',
        UPLOAD_ERR_PARTIAL => 'The file was only partly uploaded. Please try again.',
        UPLOAD_ERR_NO_FILE => 'No file was chosen.',
        default            => 'Upload failed (error ' . $code . ').',
    };
}

/** File types that a web server could execute. Never extracted from a zip. */
const BLOCKED_EXT = ['php', 'php3', 'php4', 'php5', 'php7', 'php8', 'phtml', 'pht', 'phps', 'phar', 'cgi', 'pl', 'py', 'sh', 'asp', 'aspx', 'jsp', 'shtml', 'htaccess', 'htpasswd', 'ini'];

/**
 * Extract an uploaded zip into games/<slug>/ and return the entry HTML file
 * (relative path). Throws RuntimeException with a friendly message on problems.
 */
function install_game_zip(string $zipPath, string $slug): array
{
    if (!class_exists('ZipArchive')) {
        throw new RuntimeException('The PHP "zip" extension is not enabled on this server. Ask your host to enable it.');
    }
    $zip = new ZipArchive();
    if ($zip->open($zipPath) !== true) {
        throw new RuntimeException('That file is not a valid .zip archive.');
    }

    $files = [];
    $total = 0;
    $skipped = 0;
    for ($i = 0; $i < $zip->numFiles; $i++) {
        $st = $zip->statIndex($i);
        $name = str_replace('\\', '/', $st['name']);
        if (str_ends_with($name, '/')) {
            continue; // directory entry
        }
        if (str_starts_with($name, '__MACOSX/') || basename($name) === '.DS_Store' || basename($name) === 'Thumbs.db') {
            continue;
        }
        $parts = explode('/', $name);
        if ($name[0] === '/' || str_contains($name, ':') || in_array('..', $parts, true) || in_array('', $parts, true)) {
            throw new RuntimeException('The zip contains an unsafe file path: ' . $name);
        }
        $ext = strtolower(pathinfo($name, PATHINFO_EXTENSION));
        if (in_array($ext, BLOCKED_EXT, true) || str_starts_with(basename($name), '.ht')) {
            $skipped++;
            continue;
        }
        $total += $st['size'];
        $files[$i] = $name;
    }
    if (!$files) {
        $zip->close();
        throw new RuntimeException('The zip is empty (or only had server-side files, which are not allowed).');
    }
    if (count($files) > 5000 || $total > 300 * 1024 * 1024) {
        $zip->close();
        throw new RuntimeException('The zip is too large (max 5000 files / 300 MB unpacked).');
    }

    // If everything sits inside one folder (e.g. "my-game/index.html"), strip that folder.
    $tops = array_unique(array_map(fn($n) => explode('/', $n)[0], $files));
    $prefix = '';
    if (count($tops) === 1 && count(array_filter($files, fn($n) => !str_contains($n, '/'))) === 0) {
        $prefix = reset($tops) . '/';
    }

    $rel = [];
    foreach ($files as $i => $n) {
        $rel[$i] = substr($n, strlen($prefix));
    }

    // Find the entry page.
    $entry = null;
    foreach (['index.html', 'index.htm'] as $cand) {
        if (in_array($cand, $rel, true)) {
            $entry = $cand;
            break;
        }
    }
    if ($entry === null) {
        $html = array_values(array_filter($rel, fn($n) => preg_match('/\.html?$/i', $n)));
        usort($html, fn($a, $b) => (substr_count($a, '/') <=> substr_count($b, '/')) ?: (str_contains(strtolower($b), 'index') <=> str_contains(strtolower($a), 'index')));
        $entry = $html[0] ?? null;
    }
    if ($entry === null) {
        $zip->close();
        throw new RuntimeException('No index.html (or any .html page) was found in the zip.');
    }

    // Extract into a temp folder, then swap it in.
    $tmp = GAMES_DIR . '/.tmp-' . bin2hex(random_bytes(4));
    mkdir($tmp, 0755, true);
    foreach ($rel as $i => $n) {
        $dest = $tmp . '/' . $n;
        if (!is_dir(dirname($dest))) {
            mkdir(dirname($dest), 0755, true);
        }
        $in = $zip->getStream($files[$i]);
        if ($in === false) {
            continue;
        }
        $out = fopen($dest, 'wb');
        stream_copy_to_stream($in, $out);
        fclose($in);
        fclose($out);
    }
    $zip->close();

    $final = GAMES_DIR . '/' . $slug;
    $old = null;
    if (is_dir($final)) {
        $old = GAMES_DIR . '/.old-' . bin2hex(random_bytes(4));
        rename($final, $old);
    }
    rename($tmp, $final);
    if ($old) {
        remove_dir($old);
    }

    // Use a thumbnail bundled in the zip if there is one.
    $thumb = '';
    foreach (['thumbnail', 'thumb', 'cover', 'icon', 'screenshot'] as $base) {
        foreach (['png', 'jpg', 'jpeg', 'webp', 'gif'] as $ext) {
            if (in_array("$base.$ext", $rel, true)) {
                $thumb = "games/$slug/$base.$ext";
                break 2;
            }
        }
    }

    return ['entry' => $entry, 'thumb' => $thumb, 'skipped' => $skipped];
}

/** Save an uploaded image into /uploads and return its relative path. */
function save_image_upload(array $file, string $prefix): string
{
    if ($file['error'] !== UPLOAD_ERR_OK) {
        throw new RuntimeException(upload_error($file['error']));
    }
    $info = @getimagesize($file['tmp_name']);
    $types = [IMAGETYPE_PNG => 'png', IMAGETYPE_JPEG => 'jpg', IMAGETYPE_GIF => 'gif', IMAGETYPE_WEBP => 'webp'];
    if (!$info || !isset($types[$info[2]])) {
        throw new RuntimeException('Images must be PNG, JPG, GIF or WEBP.');
    }
    if ($file['size'] > 5 * 1024 * 1024) {
        throw new RuntimeException('Images must be under 5 MB.');
    }
    if (!is_dir(UPLOADS_DIR)) {
        mkdir(UPLOADS_DIR, 0755, true);
    }
    $name = $prefix . '-' . bin2hex(random_bytes(4)) . '.' . $types[$info[2]];
    if (!move_uploaded_file($file['tmp_name'], UPLOADS_DIR . '/' . $name)) {
        throw new RuntimeException('Could not save the image. Check that the uploads folder is writable.');
    }
    return 'uploads/' . $name;
}

function delete_upload(string $path): void
{
    if (str_starts_with($path, 'uploads/') && !str_contains($path, '..')) {
        @unlink(APP_ROOT . '/' . $path);
    }
}

/** Parse "Label | URL" lines into a link list. */
function parse_links(string $text): array
{
    $out = [];
    foreach (preg_split('/\R/', $text) as $line) {
        if (trim($line) === '') {
            continue;
        }
        [$label, $url] = array_pad(array_map('trim', explode('|', $line, 2)), 2, '');
        if ($label !== '') {
            $out[] = ['label' => $label, 'url' => $url !== '' ? $url : '#'];
        }
    }
    return $out;
}

function links_text(array $links): string
{
    return implode("\n", array_map(fn($l) => $l['label'] . ' | ' . $l['url'], $links));
}

/* --------------------------------------------------------- game recovery */

/** Game folders on the server that are not in the games list (e.g. after the list was lost). */
function orphan_game_folders(): array
{
    $known = array_column(games_all(), 'slug');
    $out = [];
    foreach (glob(GAMES_DIR . '/*', GLOB_ONLYDIR) ?: [] as $dir) {
        $slug = basename($dir);
        if ($slug[0] === '.' || in_array($slug, $known, true) || !preg_match('/^[a-z0-9-]+$/', $slug)) {
            continue;
        }
        $entry = is_file("$dir/index.html") ? 'index.html' : (is_file("$dir/index.htm") ? 'index.htm' : '');
        if ($entry === '') {
            $html = glob("$dir/*.htm*") ?: [];
            $entry = $html ? basename($html[0]) : '';
        }
        if ($entry !== '') {
            $out[$slug] = $entry;
        }
    }
    return $out;
}

function recover_game(string $slug, string $entry, int $order): array
{
    $dir = GAMES_DIR . '/' . $slug;
    $title = '';
    if (preg_match('#<title[^>]*>(.*?)</title>#is', (string) @file_get_contents("$dir/$entry"), $m)) {
        $title = trim(html_entity_decode(strip_tags($m[1]), ENT_QUOTES, 'UTF-8'));
    }
    if ($title === '') {
        $title = ucwords(str_replace('-', ' ', $slug));
    }
    $thumb = '';
    foreach (['thumbnail', 'thumb', 'cover', 'icon', 'screenshot'] as $b) {
        foreach (['png', 'jpg', 'jpeg', 'webp', 'gif'] as $x) {
            if (!$thumb && is_file("$dir/$b.$x")) {
                $thumb = "games/$slug/$b.$x";
            }
        }
    }
    if (!$thumb) { // picture uploaded in the admin panel earlier
        $up = glob(UPLOADS_DIR . '/thumb-' . $slug . '-*.*') ?: [];
        usort($up, fn($a, $b) => filemtime($b) <=> filemtime($a));
        if ($up) {
            $thumb = 'uploads/' . basename($up[0]);
        }
    }
    return [
        'id' => $slug, 'slug' => $slug, 'title' => mb_substr($title, 0, 80), 'category' => 'Games',
        'description' => '', 'seo_title' => '', 'seo_description' => '', 'content' => '',
        'emoji' => '🎮', 'color' => '#7b61ff', 'thumb' => $thumb, 'entry' => $entry,
        'enabled' => true, 'featured' => false, 'order' => $order, 'plays' => 0,
        'created' => date('c', filemtime($dir)), 'updated' => date('c'),
    ];
}

/** Saved copies of the games list, newest first: [file => label]. */
function games_backups(): array
{
    $out = [];
    $files = glob(store_backup_dir() . '/games-*.php') ?: [];
    rsort($files);
    foreach ($files as $f) {
        $list = store_read($f);
        if ($list !== null) {
            $out[$f] = substr(basename($f, '.php'), 6) . ' — ' . count($list) . ' games';
        }
    }
    $bak = DATA_DIR . '/games.bak.php';
    if (($list = store_read($bak)) !== null) {
        $out = [$bak => 'Previous version (' . date('Y-m-d H:i', filemtime($bak)) . ') — ' . count($list) . ' games'] + $out;
    }
    return $out;
}
