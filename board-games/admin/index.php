<?php
require __DIR__ . '/inc.php';
require_login();
// Fill in the ready-made page text (category, descriptions, Google title, how to play) once.
if (($n = game_texts_store()) > 0) {
    flash('Page text added to ' . $n . ' game' . ($n > 1 ? 's' : '') . ': category, short description, Google title, Google description and How to play.');
}

/* ------------------------------------------------------------ form schema */
// Each settings tab: [section.key, label, type, help]
$SCHEMA = [
    'site' => [
        ['site.name', 'Website name', 'text', 'Used in page titles, e.g. “Tic Tac Toe — Play Free Online | <b>Board Games</b>”.'],
        ['site.seo_title', 'Homepage title for Google', 'text', 'The blue headline Google shows for your homepage. Keep it under 60 characters.'],
        ['site.tagline', 'Tagline', 'text', 'Small line under the header title.'],
        ['site.meta_description', 'Homepage description for Google', 'textarea', 'The text Google shows under your homepage title. 120–160 characters works best.'],
        ['site.url', 'Website address', 'text', 'Optional, e.g. <code>https://boardgamess.com</code>. Used in the sitemap and Google links. Leave empty to detect it automatically.'],
        ['site.pretty_urls', 'Clean game links', 'select:auto=Automatic (recommended),on=Always on,off=Off', 'Clean links look like <code>/game/tic-tac-toe</code> instead of <code>/play.php?g=tic-tac-toe</code>. They need the included <code>.htaccess</code> file (Apache / LiteSpeed hosting).'],
        ['site.logo_emoji', 'Logo emoji', 'text', 'Used when no logo image is uploaded.'],
        ['site.pwa', 'Installable app + offline play', 'bool', 'Visitors can add the site to their home screen like an app, and saved games keep working without internet. The app icon is <code>assets/icons/</code> — replace those PNG files to change it.'],
        ['site.app_name', 'App name on the home screen', 'text', 'Short name under the icon (max ~12 characters).'],
        ['site.logo', 'Logo image', 'image', 'Optional. PNG/JPG/WEBP, about 200×200 or a wide logo.'],
        ['site.primary', 'Primary colour', 'color', 'Buttons and highlights.'],
        ['site.accent', 'Accent colour', 'color', 'Glows, chips and categories.'],
        ['site.theme', 'Theme', 'select:dark=Dark,light=Light', ''],
        ['site.head_code', 'Code inside &lt;head&gt;', 'code', 'Paste your AdSense <b>auto ads / site verification</b> script here (e.g. &lt;script async src="https://pagead2.googlesyndication.com/…"&gt;). Also works for Google Analytics.'],
    ],
    'header' => [
        ['header.title', 'Header title', 'text', 'The big title in the header.'],
        ['header.announcement', 'Announcement bar', 'textarea', 'Optional coloured strip above the header. Leave empty to hide. HTML allowed.'],
        ['header.show_search', 'Show game search box', 'bool', ''],
        ['header.nav', 'Menu links', 'links', 'One link per line: <code>Label | URL</code>. Use <code>./</code> for home, <code>./#games</code> for the game grid, and <code>./contact</code>, <code>./about-us</code> etc. for your <a href="?tab=pages">pages</a>.'],
    ],
    'home' => [
        ['home.hero_show', 'Show the hero banner', 'bool', ''],
        ['home.hero_badge', 'Hero badge', 'text', 'Small pill above the headline.'],
        ['home.hero_title', 'Hero headline', 'text', ''],
        ['home.hero_subtitle', 'Hero text', 'textarea', ''],
        ['home.hero_button', 'Hero button label', 'text', 'Leave empty to hide the button.'],
        ['home.grid_title', 'Game grid title', 'text', ''],
        ['home.show_categories', 'Show category filter buttons', 'bool', 'Built from the categories of your games.'],
        ['home.about_show', 'Show the text block below the games', 'bool', 'A short introduction helps Google understand your site.'],
        ['home.about_title', 'Text block title', 'text', ''],
        ['home.about_text', 'Text block', 'textarea-lg', 'Plain text (blank line = new paragraph) or HTML. Mention the games you have — people search for them by name.'],
    ],
    'contact' => [
        ['home.contact_email', 'Email', 'text', 'Shown on the Contact page.'],
        ['home.contact_phone', 'Phone', 'text', ''],
        ['home.contact_address', 'Address', 'text', ''],
        ['home.contact_form', 'Show contact form on the Contact page', 'bool', 'Messages arrive in the <a href="?tab=messages">Messages</a> tab. The Contact page text is edited under <a href="?tab=pages">Pages</a>.'],
    ],
    'footer' => [
        ['footer.about', 'Footer about text', 'textarea', ''],
        ['footer.copyright', 'Copyright line', 'text', '<code>{year}</code> becomes the current year.'],
        ['footer.developer', 'Developer credit', 'text', ''],
        ['footer.links', 'Extra footer links', 'links', 'Your <a href="?tab=pages">pages</a> (About, Contact, Privacy Policy, Terms and Conditions, Disclaimer) are linked in the footer automatically. Add any other links here, one per line: <code>Label | URL</code>'],
    ],
    'ads' => [
        ['ads.show_placeholders', 'Show “Advertisement” placeholder boxes when a slot is empty', 'bool', 'Turn this off once your ads are live.'],
        ['ads.header', 'Header banner (below the menu, every page)', 'code', 'Recommended: responsive display ad or 728×90.'],
        ['ads.footer', 'Footer banner (every page)', 'code', ''],
        ['ads.grid', 'In-grid ad block (between game cards)', 'code', 'Recommended: in-feed or 300×250 ad.'],
        ['ads.grid_every', 'Show the in-grid ad after every … games', 'number', '0 = never.'],
        ['ads.play_top', 'Game page — above the game', 'code', ''],
        ['ads.play_side', 'Game page — sidebar', 'code', 'Recommended: 300×250 or 300×600.'],
        ['ads.play_bottom', 'Game page — below the game', 'code', ''],
    ],
    'push' => [
        ['push.enabled', 'Let visitors sign up for notifications', 'bool', 'Adds a button to the menu. Visitors tap it once and allow notifications. Works on Chrome, Edge, Firefox, Android, Mac Safari, and on iPhone/iPad when the site is added to the home screen (iOS 16.4 or newer).'],
        ['push.button', 'Button text in the menu', 'text', ''],
        ['push.auto_app', 'Installed app: ask everyone automatically on their first tap', 'bool', 'People who added the site to their home screen (or installed it) get the “Allow notifications?” question on their first tap — no button or pop-up needed. Phones and browsers do not allow notifications without the person tapping Allow once, so this is as automatic as it can be.'],
        ['push.invite', 'Also ask visitors with a small pop-up (once)', 'bool', 'A friendly question at the bottom of the screen. Visitors who say no are not asked again.'],
        ['push.invite_text', 'Pop-up question', 'text', ''],
        ['push.invite_wait', 'Show the pop-up after … seconds on the site', 'number', 'Asking after people have played a little works better than asking straight away.'],
        ['push.auto_new', 'When I add a new game, tick “Notify subscribers” for me', 'bool', 'You can still untick it on the game form before publishing.'],
    ],
];

function get_path(array $arr, string $path)
{
    foreach (explode('.', $path) as $k) {
        $arr = $arr[$k] ?? null;
    }
    return $arr;
}

function set_path(array &$arr, string $path, $value): void
{
    $ref = &$arr;
    foreach (explode('.', $path) as $k) {
        $ref = &$ref[$k];
    }
    $ref = $value;
}

$tab = preg_replace('/[^a-z]/', '', (string) ($_GET['tab'] ?? 'dashboard'));

/* --------------------------------------------------------------- actions */
if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    csrf_check();
    $action = (string) ($_POST['action'] ?? '');

    try {
        switch ($action) {
            case 'settings':
                $section = (string) ($_POST['section'] ?? '');
                if (!isset($SCHEMA[$section])) {
                    break;
                }
                $all = settings();
                foreach ($SCHEMA[$section] as [$path, $label, $type]) {
                    $field = str_replace('.', '__', $path);
                    if ($type === 'bool') {
                        $val = !empty($_POST[$field]);
                    } elseif ($type === 'number') {
                        $val = max(0, (int) ($_POST[$field] ?? 0));
                    } elseif ($type === 'links') {
                        $val = parse_links((string) ($_POST[$field] ?? ''));
                    } elseif ($type === 'color') {
                        $val = hex_color((string) ($_POST[$field] ?? ''), (string) get_path(default_settings(), $path));
                    } elseif ($type === 'image') {
                        $val = (string) get_path($all, $path);
                        if (!empty($_POST[$field . '_remove'])) {
                            delete_upload($val);
                            $val = '';
                        }
                        if (!empty($_FILES[$field]) && $_FILES[$field]['error'] !== UPLOAD_ERR_NO_FILE) {
                            $new = save_image_upload($_FILES[$field], 'logo');
                            delete_upload($val);
                            $val = $new;
                        }
                    } else {
                        $val = str_replace("\r\n", "\n", (string) ($_POST[$field] ?? ''));
                    }
                    set_path($all, $path, $val);
                }
                store_save('settings', $all);
                flash('Saved. Changes are live on the website.');
                break;

            case 'ads_txt':
                $txt = str_replace("\r\n", "\n", trim((string) ($_POST['ads_txt'] ?? '')));
                if ($txt === '') {
                    @unlink(APP_ROOT . '/ads.txt');
                } elseif (file_put_contents(APP_ROOT . '/ads.txt', $txt . "\n") === false) {
                    throw new RuntimeException('Could not write ads.txt — check folder permissions.');
                }
                flash('ads.txt saved.');
                break;

            case 'game_save':
                $games = games_all();
                $origSlug = (string) ($_POST['orig_slug'] ?? '');
                $idx = null;
                foreach ($games as $i => $g) {
                    if ($g['slug'] === $origSlug) {
                        $idx = $i;
                    }
                }
                $title = trim((string) ($_POST['title'] ?? ''));
                if ($title === '') {
                    throw new RuntimeException('Please give the game a title.');
                }
                $isNew = $idx === null;
                if ($isNew) {
                    $slug = slugify((string) ($_POST['slug'] ?? '') ?: $title);
                    $base = $slug;
                    $n = 2;
                    while (game_find($slug) || is_dir(GAMES_DIR . '/' . $slug)) {
                        $slug = $base . '-' . $n++;
                    }
                    $game = ['id' => $slug, 'slug' => $slug, 'plays' => 0, 'created' => date('c'), 'thumb' => '', 'entry' => '', 'content' => ''];
                } else {
                    $game = $games[$idx];
                    $slug = $game['slug'];
                }

                $game['title'] = mb_substr($title, 0, 80);
                $game['category'] = mb_substr(trim((string) ($_POST['category'] ?? '')), 0, 40);
                $game['description'] = mb_substr(trim((string) ($_POST['description'] ?? '')), 0, 300);
                $game['seo_title'] = mb_substr(trim((string) ($_POST['seo_title'] ?? '')), 0, 120);
                $game['seo_description'] = mb_substr(trim((string) ($_POST['seo_description'] ?? '')), 0, 320);
                $game['content'] = str_replace("\r\n", "\n", trim((string) ($_POST['content'] ?? '')));
                $game['updated'] = date('c');
                $game['rating_avg'] = round(min(5, max(1, (float) ($_POST['rating_avg'] ?? 4.5))), 1);
                $game['rating_count'] = max(0, (int) ($_POST['rating_count'] ?? 0));
                $game['emoji'] = mb_substr(trim((string) ($_POST['emoji'] ?? '')), 0, 8);
                $game['color'] = hex_color((string) ($_POST['color'] ?? ''), '#7b61ff');
                $game['order'] = (int) ($_POST['order'] ?? 100);
                $game['enabled'] = !empty($_POST['enabled']);
                $game['featured'] = !empty($_POST['featured']);
                // New game with a known name: fill any empty text box from the text library.
                $game = $isNew ? game_text_apply($game, true) : $game;
                $game['text_v'] = 1;

                $zip = $_FILES['zip'] ?? null;
                $hasZip = $zip && $zip['error'] !== UPLOAD_ERR_NO_FILE;
                if ($isNew && !$hasZip) {
                    throw new RuntimeException('Please choose the game .zip file to upload.');
                }
                $msg = $isNew ? 'Game added and live on the homepage.' : 'Game updated.';
                if ($hasZip) {
                    if ($zip['error'] !== UPLOAD_ERR_OK) {
                        throw new RuntimeException(upload_error($zip['error']));
                    }
                    if (strtolower(pathinfo($zip['name'], PATHINFO_EXTENSION)) !== 'zip') {
                        throw new RuntimeException('The game file must be a .zip');
                    }
                    $res = install_game_zip($zip['tmp_name'], $slug);
                    $game['entry'] = $res['entry'];
                    if ($res['thumb'] && (empty($game['thumb']) || str_starts_with($game['thumb'], 'games/'))) {
                        $game['thumb'] = $res['thumb'];
                    }
                    $msg .= ' Game files installed (start page: ' . $res['entry'] . ').';
                    if ($res['skipped']) {
                        $msg .= ' ' . $res['skipped'] . ' server-side file(s) were skipped for safety.';
                    }
                }
                if (!empty($_POST['thumb_remove'])) {
                    delete_upload($game['thumb']);
                    $game['thumb'] = '';
                }
                $thumbUrl = trim((string) ($_POST['thumb_url'] ?? ''));
                if ($thumbUrl !== '' && preg_match('#^https?://#', $thumbUrl)) {
                    $game['thumb'] = $thumbUrl;
                }
                if (!empty($_FILES['thumb']) && $_FILES['thumb']['error'] !== UPLOAD_ERR_NO_FILE) {
                    $new = save_image_upload($_FILES['thumb'], 'thumb-' . $slug);
                    delete_upload($game['thumb']);
                    $game['thumb'] = $new;
                }

                if ($isNew) {
                    $games[] = $game;
                } else {
                    $games[$idx] = $game;
                }
                games_save($games);
                if (!empty($_POST['notify']) && !empty($game['enabled']) && push_supported() && push_subs()) {
                    try {
                        $r = push_notify(($isNew ? 'New game: ' : 'Updated: ') . $game['title'],
                            $game['description'] !== '' ? $game['description'] : 'Play it free now.', game_url($slug), thumb_url($game));
                        $msg .= ' Notification sent to ' . $r['sent'] . ' device' . ($r['sent'] === 1 ? '' : 's') . '.'
                            . ($r['errors'] ? ' Some failed: ' . implode(' · ', $r['errors']) : '');
                    } catch (Throwable $e) {
                        $msg .= ' (The notification could not be sent: ' . $e->getMessage() . ')';
                    }
                }
                flash($msg);
                redirect('?tab=games');

            case 'games_recover':
                $games = games_all();
                $order = (count($games) + 1) * 10;
                $n = 0;
                foreach (orphan_game_folders() as $slug => $entry) {
                    $games[] = recover_game($slug, $entry, $order);
                    $order += 10;
                    $n++;
                }
                games_save($games);
                flash($n . ' game(s) restored and live again. Open each one with Edit to set its category, description and picture.');
                redirect('?tab=games');

            case 'push_send':
                if (!push_supported()) {
                    throw new RuntimeException('This web server cannot send notifications (PHP needs the OpenSSL and cURL extensions).');
                }
                $link = (string) ($_POST['link'] ?? '');
                $url = base_url();
                $image = '';
                if (str_starts_with($link, 'game:') && ($lg = game_find(substr($link, 5)))) {
                    $url = game_url($lg['slug']);
                    $image = !empty($_POST['with_image']) ? thumb_url($lg) : '';
                } elseif ($link === 'custom') {
                    $url = trim((string) ($_POST['custom_url'] ?? ''));
                    if (!preg_match('#^(https?://|/)#', $url)) {
                        throw new RuntimeException('The custom link must start with https:// or /');
                    }
                }
                if (!push_subs()) {
                    throw new RuntimeException('Nobody has signed up for notifications yet.');
                }
                $_SESSION['push_form'] = $_POST;
                $r = push_notify((string) ($_POST['title'] ?? ''), (string) ($_POST['body'] ?? ''), $url, $image);
                unset($_SESSION['push_form']);
                flash('Notification sent to ' . $r['sent'] . ' device' . ($r['sent'] === 1 ? '' : 's') . '.'
                    . ($r['removed'] ? ' ' . $r['removed'] . ' device(s) that turned notifications off were removed.' : '')
                    . ($r['errors'] ? ' Some failed: ' . implode(' · ', $r['errors']) : ''), $r['sent'] || !$r['failed'] ? 'ok' : 'err');
                redirect('?tab=push');

            case 'push_log_clear':
                store_save('push_log', []);
                flash('History cleared.');
                redirect('?tab=push');

            case 'games_texts':
                $n = game_texts_store(true);
                flash($n ? 'Ready-made text put back on ' . $n . ' game(s).' : 'None of your games match the text library.');
                redirect('?tab=games');

            case 'games_restore_backup':
                $file = (string) ($_POST['backup'] ?? '');
                $backups = games_backups();
                if (!isset($backups[$file]) || ($list = store_read($file)) === null) {
                    throw new RuntimeException('That backup could not be read.');
                }
                $list = array_values(array_filter($list, fn($g) => is_dir(GAMES_DIR . '/' . $g['slug'])));
                games_save($list);
                flash('Games list restored from backup (' . count($list) . ' games).');
                redirect('?tab=games');

            case 'game_delete':
                $slug = (string) ($_POST['slug'] ?? '');
                $games = games_all();
                foreach ($games as $i => $g) {
                    if ($g['slug'] === $slug) {
                        delete_upload($g['thumb']);
                        if (preg_match('/^[a-z0-9-]+$/', $slug)) {
                            remove_dir(GAMES_DIR . '/' . $slug);
                        }
                        unset($games[$i]);
                        flash('“' . $g['title'] . '” was deleted.');
                    }
                }
                games_save($games);
                redirect('?tab=games');

            case 'game_toggle':
                $games = games_all();
                foreach ($games as &$g) {
                    if ($g['slug'] === ($_POST['slug'] ?? '')) {
                        $g['enabled'] = empty($g['enabled']);
                    }
                }
                unset($g);
                games_save($games);
                redirect('?tab=games');

            case 'game_move':
                $games = games_all(); // already sorted by order
                $slug = (string) ($_POST['slug'] ?? '');
                $dir = ($_POST['dir'] ?? '') === 'up' ? -1 : 1;
                foreach ($games as $i => $g) {
                    if ($g['slug'] === $slug && isset($games[$i + $dir])) {
                        [$games[$i], $games[$i + $dir]] = [$games[$i + $dir], $games[$i]];
                        break;
                    }
                }
                foreach ($games as $i => &$g) {
                    $g['order'] = ($i + 1) * 10;
                }
                unset($g);
                games_save($games);
                redirect('?tab=games');

            case 'page_save':
                $pages = pages_all();
                $orig = (string) ($_POST['orig_slug'] ?? '');
                $idx = null;
                foreach ($pages as $i => $p) {
                    if ($p['slug'] === $orig) {
                        $idx = $i;
                    }
                }
                $title = trim((string) ($_POST['title'] ?? ''));
                if ($title === '') {
                    throw new RuntimeException('Please give the page a title.');
                }
                $slug = slugify((string) ($_POST['slug'] ?? '') ?: $title);
                $reserved = ['admin', 'assets', 'data', 'games', 'game', 'uploads', 'inc', 'index', 'play', 'page', 'contact-php', 'sitemap', 'robots'];
                if (in_array($slug, $reserved, true)) {
                    throw new RuntimeException('“' . $slug . '” is reserved. Please choose another web address.');
                }
                foreach ($pages as $i => $p) {
                    if ($p['slug'] === $slug && $i !== $idx) {
                        throw new RuntimeException('Another page already uses the address “' . $slug . '”.');
                    }
                }
                $page = $idx !== null ? $pages[$idx] : ['type' => 'text'];
                if (($page['type'] ?? '') === 'contact') {
                    $slug = 'contact'; // the contact form posts back to this page
                }
                $page['slug'] = $slug;
                $page['title'] = mb_substr($title, 0, 100);
                $page['description'] = mb_substr(trim((string) ($_POST['description'] ?? '')), 0, 320);
                $page['content'] = str_replace("\r\n", "\n", (string) ($_POST['content'] ?? ''));
                $page['footer'] = !empty($_POST['footer']);
                $page['enabled'] = !empty($_POST['enabled']);
                $page['updated'] = date('c');
                if ($idx === null) {
                    $pages[] = $page;
                } else {
                    $pages[$idx] = $page;
                }
                store_save('pages', array_values($pages));
                flash('Page saved.');
                redirect('?tab=pages');

            case 'page_delete':
                $slug = (string) ($_POST['slug'] ?? '');
                store_save('pages', array_values(array_filter(pages_all(), fn($p) => $p['slug'] !== $slug || ($p['type'] ?? '') === 'contact')));
                flash('Page deleted.');
                redirect('?tab=pages');

            case 'msg_delete':
                $id = (string) ($_POST['id'] ?? '');
                store_save('messages', array_values(array_filter(store_load('messages', []), fn($m) => $m['id'] !== $id)));
                flash('Message deleted.');
                redirect('?tab=messages');

            case 'account':
                $acc = admin_account();
                if (!password_verify((string) ($_POST['current'] ?? ''), $acc['password'])) {
                    throw new RuntimeException('Your current password is not correct.');
                }
                $user = trim((string) ($_POST['username'] ?? ''));
                $new = (string) ($_POST['new'] ?? '');
                if (!preg_match('/^[A-Za-z0-9_.@-]{3,40}$/', $user)) {
                    throw new RuntimeException('Username must be 3–40 letters, numbers or _ . @ -');
                }
                $acc['username'] = $user;
                if ($new !== '') {
                    if (strlen($new) < 5) {
                        throw new RuntimeException('The new password must be at least 5 characters.');
                    }
                    if ($new !== (string) ($_POST['confirm'] ?? '')) {
                        throw new RuntimeException('The two new passwords do not match.');
                    }
                    $acc['password'] = password_hash($new, PASSWORD_DEFAULT);
                }
                store_save('admin', $acc);
                $_SESSION['admin'] = $user;
                flash('Login details updated.');
                break;
        }
    } catch (RuntimeException $ex) {
        flash($ex->getMessage(), 'err');
        if ($action === 'game_save') {
            $_SESSION['game_form'] = $_POST;
            redirect('?tab=games&edit=' . urlencode((string) ($_POST['orig_slug'] ?? '')) . (($_POST['orig_slug'] ?? '') === '' ? '&new=1' : ''));
        }
        if ($action === 'page_save') {
            $_SESSION['page_form'] = $_POST;
            redirect('?tab=pages&edit=' . urlencode((string) ($_POST['orig_slug'] ?? '')) . (($_POST['orig_slug'] ?? '') === '' ? '&new=1' : ''));
        }
    }
    redirect('?tab=' . urlencode($tab));
}

/* -------------------------------------------------------------- view data */
$s = settings();
$games = games_all();
$messages = store_load('messages', []);
$unread = count(array_filter($messages, fn($m) => empty($m['read'])));

if ($tab === 'messages' && $unread) {
    foreach ($messages as &$m) {
        $m['read'] = true;
    }
    unset($m);
    store_save('messages', $messages);
}

$TABS = [
    'dashboard' => ['🏠', 'Dashboard'],
    'games'     => ['🎮', 'Games'],
    'ads'       => ['📢', 'Ads'],
    'site'      => ['🎨', 'Site & Branding'],
    'header'    => ['🔝', 'Header'],
    'home'      => ['📄', 'Homepage'],
    'pages'     => ['📑', 'Pages'],
    'contact'   => ['✉️', 'Contact details'],
    'seo'       => ['🔎', 'Google / SEO'],
    'footer'    => ['🔚', 'Footer'],
    'push'      => ['🔔', 'Notifications'],
    'messages'  => ['💬', 'Messages'],
    'account'   => ['🔐', 'Login & Password'],
];
if (!isset($TABS[$tab])) {
    $tab = 'dashboard';
}

function render_field(array $f, array $s): void
{
    [$path, $label, $type, $help] = $f + [3 => ''];
    $name = str_replace('.', '__', $path);
    $val = get_path($s, $path);
    echo '<div class="field">';
    if ($type === 'bool') {
        echo '<label class="switch"><input type="checkbox" name="' . e($name) . '" value="1"' . ($val ? ' checked' : '') . '><span></span>' . $label . '</label>';
    } else {
        echo '<label class="lbl" for="' . e($name) . '">' . $label . '</label>';
        if ($type === 'text') {
            echo '<input id="' . e($name) . '" name="' . e($name) . '" value="' . e($val) . '">';
        } elseif ($type === 'number') {
            echo '<input type="number" min="0" id="' . e($name) . '" name="' . e($name) . '" value="' . e($val) . '" class="short">';
        } elseif ($type === 'color') {
            echo '<div class="color-row"><input type="color" id="' . e($name) . '" name="' . e($name) . '" value="' . e($val) . '"><code>' . e($val) . '</code></div>';
        } elseif ($type === 'textarea' || $type === 'textarea-lg') {
            echo '<textarea id="' . e($name) . '" name="' . e($name) . '" rows="' . ($type === 'textarea-lg' ? 10 : 3) . '">' . e($val) . '</textarea>';
        } elseif ($type === 'code') {
            echo '<textarea class="code" spellcheck="false" id="' . e($name) . '" name="' . e($name) . '" rows="5" placeholder="Paste ad code here…">' . e($val) . '</textarea>';
        } elseif ($type === 'links') {
            echo '<textarea class="code" id="' . e($name) . '" name="' . e($name) . '" rows="5">' . e(links_text((array) $val)) . '</textarea>';
        } elseif ($type === 'image') {
            if ($val) {
                echo '<div class="img-row"><img src="../' . e($val) . '" alt=""><label class="check"><input type="checkbox" name="' . e($name) . '_remove" value="1"> Remove</label></div>';
            }
            echo '<input type="file" accept="image/*" id="' . e($name) . '" name="' . e($name) . '">';
        } elseif (str_starts_with($type, 'select:')) {
            echo '<select id="' . e($name) . '" name="' . e($name) . '">';
            foreach (explode(',', substr($type, 7)) as $opt) {
                [$v, $l] = explode('=', $opt);
                echo '<option value="' . e($v) . '"' . ($val === $v ? ' selected' : '') . '>' . e($l) . '</option>';
            }
            echo '</select>';
        }
    }
    if ($help) {
        echo '<p class="help">' . $help . '</p>';
    }
    echo '</div>';
}

$siteUrl = '../';
?>
<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<title><?= e($TABS[$tab][1]) ?> — Admin — <?= e($s['site']['name']) ?></title>
<link rel="stylesheet" href="<?= e(asset('assets/admin.css')) ?>">
</head>
<body>
<div class="admin">
  <aside class="sidebar" id="sidebar">
    <div class="side-brand"><span><?= e($s['site']['logo_emoji']) ?></span> <?= e($s['site']['name']) ?></div>
    <nav>
      <?php foreach ($TABS as $k => [$icon, $label]): ?>
        <a href="?tab=<?= $k ?>" class="<?= $k === $tab ? 'active' : '' ?>"><span><?= $icon ?></span><?= e($label) ?>
          <?php if ($k === 'messages' && $unread): ?><b class="badge"><?= $unread ?></b><?php endif; ?></a>
      <?php endforeach; ?>
    </nav>
    <div class="side-foot">
      <a href="<?= e($siteUrl) ?>" target="_blank">↗ View website</a>
      <a href="logout.php">⎋ Log out</a>
    </div>
  </aside>

  <main class="content">
    <div class="topbar">
      <button class="menu-btn" onclick="document.getElementById('sidebar').classList.toggle('open')">☰</button>
      <h1><?= $TABS[$tab][0] ?> <?= e($TABS[$tab][1]) ?></h1>
      <span class="who">Signed in as <b><?= e($_SESSION['admin']) ?></b></span>
    </div>

    <?php foreach (flash() as [$type, $msg]): ?>
      <div class="alert <?= e($type) ?>"><?= e($msg) ?></div>
    <?php endforeach; ?>

<?php if ($tab === 'dashboard'):
    $realRatings = array_sum(array_map(fn($r) => (int) $r['count'], store_load('ratings', [])));
    $live = count(array_filter($games, fn($g) => !empty($g['enabled'])));
    $adSlots = ['header', 'footer', 'grid', 'play_top', 'play_side', 'play_bottom'];
    $adsOn = count(array_filter($adSlots, fn($k) => trim($s['ads'][$k]) !== ''));
    ?>
    <div class="stats">
      <div class="stat"><b><?= $live ?></b><span>Live games</span></div>
      <div class="stat"><b><?= number_format($realRatings) ?></b><span>Ratings from visitors</span></div>
      <div class="stat"><b><?= $adsOn ?>/<?= count($adSlots) ?></b><span>Ad slots filled</span></div>
      <div class="stat"><b><?= $unread ?></b><span>Unread messages</span></div>
    </div>

    <div class="grid2">
      <section class="card">
        <h2>Homepage layout</h2>
        <p class="help">Click any block to edit it.</p>
        <div class="layout-map">
          <a href="?tab=header" class="blk">Header — <?= e($s['header']['title']) ?></a>
          <a href="?tab=ads" class="blk ad <?= trim($s['ads']['header']) ? 'on' : '' ?>">📢 Header ad</a>
          <?php if ($s['home']['hero_show']): ?><a href="?tab=home" class="blk tall">Hero banner</a><?php endif; ?>
          <div class="blk-grid">
            <?php $every = (int) $s['ads']['grid_every']; $shown = array_values(array_filter($games, fn($g) => !empty($g['enabled'])));
            foreach (array_slice($shown, 0, 12) as $i => $g): ?>
              <a href="?tab=games&edit=<?= e(urlencode($g['slug'])) ?>" class="blk game" title="<?= e($g['title']) ?>"><?= e($g['emoji'] ?: '🎮') ?></a>
              <?php if ($every && ($i + 1) % $every === 0 && $i + 1 < count($shown)): ?><a href="?tab=ads" class="blk ad <?= trim($s['ads']['grid']) ? 'on' : '' ?>">📢</a><?php endif; ?>
            <?php endforeach; ?>
            <a href="?tab=games&new=1" class="blk game add">＋</a>
          </div>
          <?php if ($s['home']['about_show']): ?><a href="?tab=home" class="blk">Text block — <?= e($s['home']['about_title']) ?></a><?php endif; ?>
          <a href="?tab=ads" class="blk ad <?= trim($s['ads']['footer']) ? 'on' : '' ?>">📢 Footer ad</a>
          <a href="?tab=footer" class="blk">Footer — © &amp; developer credit</a>
          <a href="?tab=pages" class="blk">Footer links — <?= e(implode(' · ', array_map(fn($p) => $p['title'], array_filter(pages_all(), fn($p) => !empty($p['enabled']) && !empty($p['footer']))))) ?></a>
        </div>
      </section>
      <section class="card">
        <h2>Quick start</h2>
        <ol class="steps">
          <li><a href="?tab=games&new=1">Upload a game</a> as a .zip with an <code>index.html</code> inside.</li>
          <li>Paste your AdSense code into the <a href="?tab=ads">ad slots</a>, and your auto-ads script into <a href="?tab=site">Site → head code</a>.</li>
          <li>Add your publisher line to <a href="?tab=ads#adstxt">ads.txt</a>.</li>
          <li>Check your <a href="?tab=pages">pages</a> (About, Contact, Privacy Policy, Terms, Disclaimer) and <a href="?tab=contact">contact email</a>.</li>
          <li>Submit your sitemap to Google — see <a href="?tab=seo">Google / SEO</a>.</li>
          <li><a href="?tab=account">Change your password</a> from the default.</li>
        </ol>
        <?php if (password_verify('12345', admin_account()['password'])): ?>
          <div class="alert err">You are still using the default password <b>12345</b>. Please change it.</div>
        <?php endif; ?>
      </section>
    </div>

<?php elseif ($tab === 'games'):
    $editing = null;
    if (isset($_GET['new']) || isset($_GET['edit'])) {
        $editing = isset($_GET['edit']) && $_GET['edit'] !== '' ? game_find((string) $_GET['edit']) : null;
        $form = $_SESSION['game_form'] ?? null;
        unset($_SESSION['game_form']);
        $g = $editing ?? ['slug' => '', 'title' => '', 'seo_title' => '', 'seo_description' => '', 'content' => '', 'category' => '', 'description' => '', 'emoji' => '🎮', 'color' => '#7b61ff', 'order' => (count($games) + 1) * 10, 'enabled' => true, 'featured' => false, 'thumb' => '', 'entry' => ''];
        if ($form) {
            foreach (['title', 'category', 'description', 'emoji', 'color', 'order', 'seo_title', 'seo_description', 'content'] as $k) {
                $g[$k] = $form[$k] ?? $g[$k];
            }
        }
        $cats = array_values(array_unique(array_filter(array_map(fn($x) => $x['category'], $games))));
        ?>
    <section class="card">
      <h2><?= $editing ? 'Edit “' . e($editing['title']) . '”' : 'Add a new game' ?></h2>
      <form method="post" enctype="multipart/form-data" class="form">
        <?= csrf_field() ?>
        <input type="hidden" name="action" value="game_save">
        <input type="hidden" name="orig_slug" value="<?= e($editing['slug'] ?? '') ?>">
        <div class="cols">
          <div>
            <div class="field"><label class="lbl">Title *</label><input name="title" required maxlength="80" value="<?= e($g['title']) ?>"></div>
            <?php if (!$editing): ?>
              <div class="field"><label class="lbl">Web address (optional)</label><input name="slug" placeholder="auto from title, e.g. chess-master" pattern="[a-zA-Z0-9- ]*"><p class="help">The game will open at <code><?= e(abs_url(base_url())) ?>game/<i>this-name</i></code>. Use the words people search for, e.g. <code>chess-online</code>.</p></div>
            <?php else: ?>
              <div class="field"><label class="lbl">Web address</label><input value="<?= e(abs_url(game_url($g['slug']))) ?>" readonly></div>
            <?php endif; ?>
            <div class="field"><label class="lbl">Category</label><input name="category" list="cats" maxlength="40" value="<?= e($g['category']) ?>" placeholder="e.g. Strategy, Puzzle, Cards">
              <datalist id="cats"><?php foreach ($cats as $c): ?><option value="<?= e($c) ?>"><?php endforeach; ?></datalist></div>
            <div class="field"><label class="lbl">Short description</label><textarea name="description" rows="3" maxlength="300"><?= e($g['description']) ?></textarea><p class="help">Shown on the game card.</p></div>
            <div class="row3">
              <div class="field"><label class="lbl">Icon emoji</label><input name="emoji" maxlength="8" value="<?= e($g['emoji']) ?>"></div>
              <div class="field"><label class="lbl">Card colour</label><input type="color" name="color" value="<?= e(hex_color((string) $g['color'], '#7b61ff')) ?>"></div>
              <div class="field"><label class="lbl">Grid position</label><input type="number" name="order" value="<?= e($g['order']) ?>"><p class="help">Lower = first</p></div>
            </div>
            <?php [$bAvg, $bCount] = rating_base($editing ? $g : ['slug' => bin2hex(random_bytes(4))]); [$vCount, $vAvg] = $editing ? rating_real($g['slug']) : [0, 0]; ?>
            <div class="row3">
              <div class="field"><label class="lbl">Starting stars</label><input type="number" name="rating_avg" min="1" max="5" step="0.1" value="<?= e(number_format($bAvg, 1, '.', '')) ?>"></div>
              <div class="field"><label class="lbl">Starting ratings</label><input type="number" name="rating_count" min="0" step="1" value="<?= e($bCount) ?>"></div>
              <div class="field"><label class="lbl">From visitors</label><input value="<?= $vCount ? $vCount . ' × ' . number_format($vAvg, 1) . '★' : 'none yet' ?>" readonly></div>
            </div>
            <p class="help" style="margin-top:-8px">Shown under the game together with real visitor ratings. Set “Starting ratings” to 0 to show only real ones.</p>
            <div class="field"><label class="switch"><input type="checkbox" name="enabled" value="1" <?= !empty($g['enabled']) ? 'checked' : '' ?>><span></span>Live on website</label></div>
            <div class="field"><label class="switch"><input type="checkbox" name="featured" value="1" <?= !empty($g['featured']) ? 'checked' : '' ?>><span></span>Show “Featured” badge</label></div>
            <?php if (!empty($s['push']['enabled'])): $subsN = count(push_subs()); ?>
            <div class="field"><label class="switch"><input type="checkbox" name="notify" value="1" <?= !$editing && !empty($s['push']['auto_new']) && $subsN ? 'checked' : '' ?>><span></span>🔔 Notify subscribers about this game</label>
              <p class="help"><?= $subsN ? 'Sends “' . ($editing ? 'Updated' : 'New game') . ': <i>title</i>” with the short description and picture to ' . $subsN . ' device' . ($subsN === 1 ? '' : 's') . ' when you save.' : 'Nobody has signed up for <a href="?tab=push">notifications</a> yet.' ?></p></div>
            <?php endif; ?>
          </div>
          <div>
            <div class="field drop">
              <label class="lbl">Game files (.zip) <?= $editing ? '— upload only to replace' : '*' ?></label>
              <input type="file" name="zip" accept=".zip,application/zip" <?= $editing ? '' : 'required' ?>>
              <p class="help">Zip your game folder. It must contain an <code>index.html</code> (HTML5 / JavaScript game). Images, sounds, JS and CSS files are all fine. Include <code>thumbnail.png</code> to use it as the card picture automatically. Max upload size on this server: <b><?= e(ini_get('upload_max_filesize')) ?></b>.</p>
              <?php if ($editing): ?><p class="help">Current start page: <code><?= e($g['entry']) ?></code> · <a href="<?= e(game_url($g['slug'])) ?>" target="_blank">Open game ↗</a></p><?php endif; ?>
            </div>
            <div class="field">
              <label class="lbl">Card picture (optional)</label>
              <?php if (!empty($g['thumb'])): ?>
                <div class="img-row"><img src="<?= e(preg_match('#^https?://#', $g['thumb']) ? $g['thumb'] : '../' . $g['thumb']) ?>" alt=""><label class="check"><input type="checkbox" name="thumb_remove" value="1"> Remove picture</label></div>
              <?php endif; ?>
              <input type="file" name="thumb" accept="image/*">
              <input name="thumb_url" placeholder="…or paste an image URL (https://…)" style="margin-top:8px">
              <p class="help">Best size 800×600. Without a picture the card shows the emoji on the colour.</p>
            </div>
          </div>
        </div>
        <h3 class="sub">Google / SEO</h3>
        <div class="cols">
          <div>
            <div class="field"><label class="lbl">Google title</label><input name="seo_title" maxlength="120" value="<?= e($g['seo_title'] ?? '') ?>" placeholder="e.g. Chess — Play Free Online vs Computer"><p class="help">Leave empty for “<i>Title</i> — Play Free Online”. The site name is added automatically.</p></div>
            <div class="field"><label class="lbl">Google description</label><textarea name="seo_description" rows="3" maxlength="320" placeholder="Play … online for free. …"><?= e($g['seo_description'] ?? '') ?></textarea><p class="help">The text under the title in Google results. 120–160 characters.</p></div>
          </div>
          <div>
            <div class="field"><label class="lbl">About / How to play (shown below the game)</label><textarea name="content" rows="8"><?= e($g['content'] ?? '') ?></textarea><p class="help">Explain the rules and tips in your own words — this text is what helps people find the game on Google. Plain text (blank line = new paragraph) or HTML such as <code>&lt;h2&gt;How to play&lt;/h2&gt;</code>.</p></div>
          </div>
        </div>
        <div class="actions">
          <button class="btn primary" type="submit"><?= $editing ? 'Save changes' : 'Upload &amp; publish' ?></button>
          <a class="btn" href="?tab=games">Cancel</a>
        </div>
      </form>
    </section>
    <?php } else { ?>
    <?php $orphans = orphan_game_folders(); if ($orphans): ?>
      <div class="alert info recover">
        <div><b><?= count($orphans) ?> game<?= count($orphans) > 1 ? 's are' : ' is' ?> on your server but missing from this list:</b>
          <?= e(implode(', ', array_keys($orphans))) ?></div>
        <form method="post"><?= csrf_field() ?><input type="hidden" name="action" value="games_recover"><button class="btn primary">Restore <?= count($orphans) > 1 ? 'them' : 'it' ?></button></form>
      </div>
    <?php endif; ?>
    <?php $backups = games_backups(); if ($backups): ?>
      <details class="card backups"><summary>Restore the games list from a backup</summary>
        <form method="post" class="form" onsubmit="return confirm('Replace the current games list with this backup?')">
          <?= csrf_field() ?><input type="hidden" name="action" value="games_restore_backup">
          <p class="help">A copy of your games list is kept every day for 30 days. Game files are never deleted by this.</p>
          <select name="backup"><?php foreach ($backups as $f => $label): ?><option value="<?= e($f) ?>"><?= e($label) ?></option><?php endforeach; ?></select>
          <div class="actions"><button class="btn">Restore this backup</button></div>
        </form>
      </details>
    <?php endif; ?>
    <?php $withText = array_filter($games, fn($g) => game_text_for($g)); if ($withText): ?>
      <details class="card backups"><summary>Ready-made page text (<?= count($withText) ?> of your games)</summary>
        <form method="post" class="form" onsubmit="return confirm('Replace the text of these games with the ready-made text? Anything you changed by hand in them is overwritten.')">
          <?= csrf_field() ?><input type="hidden" name="action" value="games_texts">
          <p class="help">These games have ready-made category, short description, Google title, Google description and How to play text: <?= e(implode(', ', array_map(fn($g) => $g['title'], $withText))) ?>. It was filled in automatically. Use this to put it back if you changed it.</p>
          <div class="actions"><button class="btn">Put the ready-made text back</button></div>
        </form>
      </details>
    <?php endif; ?>
    <div class="toolbar">
      <p class="help">Games appear in the homepage grid in this order. Use the arrows to move them.</p>
      <a class="btn primary" href="?tab=games&new=1">＋ Add game</a>
    </div>
    <section class="card flush">
      <table class="table">
        <thead><tr><th></th><th>Game</th><th>Category</th><th>Rating</th><th>Status</th><th>Order</th><th></th></tr></thead>
        <tbody>
        <?php foreach ($games as $i => $g): $t = thumb_url($g); ?>
          <tr>
            <td><div class="thumb" style="background:<?= e(hex_color($g['color'] ?? '', '#7b61ff')) ?>"><?php if ($t): ?><img src="<?= e($t) ?>" alt=""><?php else: ?><?= e($g['emoji'] ?: '🎮') ?><?php endif; ?></div></td>
            <td><b><?= e($g['title']) ?></b><?= !empty($g['featured']) ? ' <span class="tag">Featured</span>' : '' ?><br><small class="muted"><?= e(mb_strimwidth($g['description'], 0, 70, '…')) ?></small></td>
            <td><?= e($g['category']) ?></td>
            <td class="nowrap"><?php [$ra, $rc] = rating($g); [$vc] = rating_real($g['slug']); ?>★ <?= number_format($ra, 1) ?> <small class="muted">(<?= number_format($rc) ?>)</small><?php if ($vc): ?><br><small class="muted"><?= $vc ?> from visitors</small><?php endif; ?></td>
            <td>
              <form method="post"><?= csrf_field() ?><input type="hidden" name="action" value="game_toggle"><input type="hidden" name="slug" value="<?= e($g['slug']) ?>">
                <button class="status <?= !empty($g['enabled']) ? 'on' : 'off' ?>" title="Click to switch"><?= !empty($g['enabled']) ? 'Live' : 'Hidden' ?></button></form>
            </td>
            <td class="nowrap">
              <?php foreach (['up' => '▲', 'down' => '▼'] as $dir => $sym): ?>
                <form method="post" class="inline"><?= csrf_field() ?><input type="hidden" name="action" value="game_move"><input type="hidden" name="slug" value="<?= e($g['slug']) ?>"><input type="hidden" name="dir" value="<?= $dir ?>">
                  <button class="icon-btn" <?= ($dir === 'up' && $i === 0) || ($dir === 'down' && $i === count($games) - 1) ? 'disabled' : '' ?>><?= $sym ?></button></form>
              <?php endforeach; ?>
            </td>
            <td class="nowrap right">
              <a class="btn sm" href="<?= e(game_url($g['slug'])) ?>" target="_blank">Play</a>
              <a class="btn sm" href="?tab=games&edit=<?= e(urlencode($g['slug'])) ?>">Edit</a>
              <form method="post" class="inline" onsubmit="return confirm('Delete “<?= e(addslashes($g['title'])) ?>” and all its files?')"><?= csrf_field() ?><input type="hidden" name="action" value="game_delete"><input type="hidden" name="slug" value="<?= e($g['slug']) ?>">
                <button class="btn sm danger">Delete</button></form>
            </td>
          </tr>
        <?php endforeach; ?>
        <?php if (!$games): ?><tr><td colspan="7" class="center muted">No games yet.</td></tr><?php endif; ?>
        </tbody>
      </table>
    </section>
    <?php } ?>

<?php elseif (isset($SCHEMA[$tab])): ?>
    <?php if ($tab === 'push'):
        $subs = push_subs();
        $log = store_load('push_log', []);
        $pf = $_SESSION['push_form'] ?? [];
        unset($_SESSION['push_form']);
        $devices = array_count_values(array_map(fn($x) => explode(' · ', $x['device'] ?? 'Other')[0], $subs));
        arsort($devices);
        $week = count(array_filter($subs, fn($x) => strtotime($x['created']) > time() - 7 * 86400));
        ?>
      <?php if (!push_supported()): ?>
        <div class="alert err">This web server is missing what PHP needs to send notifications (the <b>OpenSSL</b> and <b>cURL</b> extensions). Ask your hosting company to turn them on.</div>
      <?php elseif (empty($s['push']['enabled'])): ?>
        <div class="alert info">Notifications are switched off. Turn on “Let visitors sign up for notifications” below.</div>
      <?php endif; ?>
      <div class="stats">
        <div class="stat"><b><?= count($subs) ?></b><span>Subscribed devices</span></div>
        <div class="stat"><b><?= $week ?></b><span>New this week</span></div>
        <div class="stat"><b><?= count($log) ?></b><span>Notifications sent</span></div>
        <div class="stat"><b><?= $devices ? e(array_key_first($devices)) : '—' ?></b><span>Most common device</span></div>
      </div>
      <section class="card">
        <h2>Send a notification</h2>
        <form method="post" class="form" onsubmit="return confirm('Send this notification to <?= count($subs) ?> device(s) now?')">
          <?= csrf_field() ?><input type="hidden" name="action" value="push_send">
          <div class="field"><label class="lbl">Title *</label><input name="title" maxlength="80" required value="<?= e($pf['title'] ?? '') ?>" placeholder="e.g. New game: Chess 🎉"></div>
          <div class="field"><label class="lbl">Message</label><textarea name="body" rows="2" maxlength="240" placeholder="e.g. Can you beat the computer? Play free now."><?= e($pf['body'] ?? '') ?></textarea><p class="help">Keep it short: phones show about 2 lines.</p></div>
          <div class="row3">
            <div class="field"><label class="lbl">When tapped, open</label>
              <select name="link" onchange="this.form.custom_url.parentNode.hidden = this.value !== 'custom'">
                <option value="">Homepage</option>
                <?php foreach ($games as $g): if (empty($g['enabled'])) continue; ?>
                  <option value="game:<?= e($g['slug']) ?>" <?= ($pf['link'] ?? '') === 'game:' . $g['slug'] ? 'selected' : '' ?>>Game: <?= e($g['title']) ?></option>
                <?php endforeach; ?>
                <option value="custom" <?= ($pf['link'] ?? '') === 'custom' ? 'selected' : '' ?>>Other link…</option>
              </select></div>
            <div class="field" <?= ($pf['link'] ?? '') === 'custom' ? '' : 'hidden' ?>><label class="lbl">Link</label><input name="custom_url" value="<?= e($pf['custom_url'] ?? '') ?>" placeholder="https://… or /about-us"></div>
          </div>
          <div class="field"><label class="switch"><input type="checkbox" name="with_image" value="1" <?= empty($pf) || !empty($pf['with_image']) ? 'checked' : '' ?>><span></span>Show the game's picture (when a game is chosen)</label><p class="help">Large pictures show on Android and Windows; iPhone shows the icon only.</p></div>
          <div class="actions"><button class="btn primary" type="submit" <?= $subs && push_supported() ? '' : 'disabled' ?>>🔔 Send to <?= count($subs) ?> device<?= count($subs) === 1 ? '' : 's' ?></button></div>
          <?php if (!$subs): ?><p class="help">Nobody has signed up yet. Open your website, tap <b><?= e($s['push']['button']) ?></b> in the menu and allow notifications to try it on your own phone.</p><?php endif; ?>
        </form>
      </section>
      <?php if ($log): ?>
      <section class="card flush">
        <table class="table">
          <thead><tr><th>Sent</th><th>Notification</th><th>Delivered</th></tr></thead>
          <tbody>
          <?php foreach ($log as $l): ?>
            <tr><td class="small muted"><?= e(date('d M Y, H:i', strtotime($l['date']))) ?></td>
              <td><b><?= e($l['title']) ?></b><br><small class="muted"><?= e(mb_strimwidth($l['body'], 0, 90, '…')) ?></small></td>
              <td><?= (int) $l['sent'] ?><?= $l['failed'] ? ' <small class="muted">(' . (int) $l['failed'] . ' failed)</small>' : '' ?></td></tr>
          <?php endforeach; ?>
          </tbody>
        </table>
      </section>
      <form method="post" class="inline" onsubmit="return confirm('Clear the history?')"><?= csrf_field() ?><input type="hidden" name="action" value="push_log_clear"><button class="btn sm">Clear history</button></form>
      <?php endif; ?>
      <?php if ($devices): ?><p class="help">Devices: <?= e(implode(' · ', array_map(fn($k, $v) => "$k $v", array_keys($devices), $devices))) ?>. Devices that turn notifications off are removed automatically the next time you send.</p><?php endif; ?>
      <h2 style="margin-top:28px">Settings</h2>
    <?php endif; ?>
    <?php if ($tab === 'ads'): ?>
      <div class="alert info">Paste the full ad unit code from Google AdSense (the <code>&lt;script&gt;…&lt;ins class="adsbygoogle"…&gt;…&lt;/script&gt;</code> block) into any slot below. Leave a slot empty to hide it.</div>
    <?php endif; ?>
    <section class="card">
      <form method="post" enctype="multipart/form-data" class="form">
        <?= csrf_field() ?>
        <input type="hidden" name="action" value="settings">
        <input type="hidden" name="section" value="<?= e($tab) ?>">
        <?php foreach ($SCHEMA[$tab] as $f) { render_field($f, $s); } ?>
        <div class="actions"><button class="btn primary" type="submit">Save changes</button>
          <a class="btn" href="../" target="_blank">View website ↗</a></div>
      </form>
    </section>
    <?php if ($tab === 'ads'): $adsTxt = is_file(APP_ROOT . '/ads.txt') ? file_get_contents(APP_ROOT . '/ads.txt') : ''; ?>
    <section class="card" id="adstxt">
      <h2>ads.txt</h2>
      <p class="help">AdSense asks for an <code>ads.txt</code> file. Paste the line from AdSense (e.g. <code>google.com, pub-0000000000000000, DIRECT, f08c47fec0942fa0</code>). It is served at <code><?= e(base_url()) ?>ads.txt</code> — it must be at your domain root, so install this site in the root folder of your domain.</p>
      <form method="post" class="form">
        <?= csrf_field() ?>
        <input type="hidden" name="action" value="ads_txt">
        <textarea class="code" name="ads_txt" rows="4" spellcheck="false"><?= e($adsTxt) ?></textarea>
        <div class="actions"><button class="btn primary" type="submit">Save ads.txt</button></div>
      </form>
    </section>
    <?php endif; ?>

<?php elseif ($tab === 'pages'):
    $pages = pages_all();
    if (isset($_GET['new']) || isset($_GET['edit'])) {
        $editing = isset($_GET['edit']) && $_GET['edit'] !== '' ? page_find((string) $_GET['edit']) : null;
        $pg = $editing ?? ['slug' => '', 'title' => '', 'description' => '', 'content' => '', 'footer' => true, 'enabled' => true, 'type' => 'text'];
        if (!empty($_SESSION['page_form'])) {
            foreach (['slug', 'title', 'description', 'content'] as $k) {
                $pg[$k] = $_SESSION['page_form'][$k] ?? $pg[$k];
            }
            unset($_SESSION['page_form']);
        }
        ?>
    <section class="card">
      <h2><?= $editing ? 'Edit “' . e($editing['title']) . '”' : 'New page' ?></h2>
      <form method="post" class="form">
        <?= csrf_field() ?>
        <input type="hidden" name="action" value="page_save">
        <input type="hidden" name="orig_slug" value="<?= e($editing['slug'] ?? '') ?>">
        <div class="cols">
          <div class="field"><label class="lbl">Title *</label><input name="title" required maxlength="100" value="<?= e($pg['title']) ?>"></div>
          <div class="field"><label class="lbl">Web address</label>
            <?php if (($pg['type'] ?? '') === 'contact'): ?>
              <input value="<?= e(abs_url(page_url('contact'))) ?>" readonly><input type="hidden" name="slug" value="contact">
            <?php else: ?>
              <input name="slug" value="<?= e($pg['slug']) ?>" placeholder="auto from title, e.g. cookie-policy" pattern="[a-zA-Z0-9- ]*">
            <?php endif; ?>
            <p class="help">Page opens at <code><?= e(abs_url(base_url())) ?><i>web-address</i></code></p></div>
        </div>
        <div class="field"><label class="lbl">Google description</label><textarea name="description" rows="2" maxlength="320"><?= e($pg['description']) ?></textarea><p class="help">Short summary shown in Google results.</p></div>
        <div class="field"><label class="lbl">Page text</label><textarea name="content" rows="16"><?= e($pg['content']) ?></textarea>
          <p class="help">Plain text: a blank line starts a new paragraph. HTML is allowed (e.g. <code>&lt;b&gt;bold&lt;/b&gt;</code>, <code>&lt;h2&gt;Heading&lt;/h2&gt;</code>). Placeholders: <code>{site}</code> site name, <code>{email}</code> contact email, <code>{date}</code> today's date, <code>{year}</code>.<?= ($pg['type'] ?? '') === 'contact' ? ' Your email, phone, address and the contact form are added below this text automatically.' : '' ?></p></div>
        <div class="field"><label class="switch"><input type="checkbox" name="enabled" value="1" <?= !empty($pg['enabled']) ? 'checked' : '' ?>><span></span>Published</label></div>
        <div class="field"><label class="switch"><input type="checkbox" name="footer" value="1" <?= !empty($pg['footer']) ? 'checked' : '' ?>><span></span>Show link in footer</label></div>
        <div class="actions"><button class="btn primary" type="submit">Save page</button><a class="btn" href="?tab=pages">Cancel</a>
          <?php if ($editing): ?><a class="btn" href="<?= e(page_url($editing['slug'])) ?>" target="_blank">View page ↗</a><?php endif; ?></div>
      </form>
    </section>
    <?php } else { ?>
    <div class="toolbar">
      <p class="help">Pages are linked in the footer. Google AdSense expects About, Contact and Privacy Policy pages.</p>
      <a class="btn primary" href="?tab=pages&new=1">＋ Add page</a>
    </div>
    <section class="card flush">
      <table class="table">
        <thead><tr><th>Page</th><th>Address</th><th>Footer</th><th>Status</th><th></th></tr></thead>
        <tbody>
        <?php foreach ($pages as $p): ?>
          <tr>
            <td><b><?= e($p['title']) ?></b></td>
            <td><code>/<?= e($p['slug']) ?></code></td>
            <td><?= !empty($p['footer']) ? '✓' : '–' ?></td>
            <td><span class="status <?= !empty($p['enabled']) ? 'on' : 'off' ?>"><?= !empty($p['enabled']) ? 'Published' : 'Hidden' ?></span></td>
            <td class="nowrap right">
              <a class="btn sm" href="<?= e(page_url($p['slug'])) ?>" target="_blank">View</a>
              <a class="btn sm" href="?tab=pages&edit=<?= e(urlencode($p['slug'])) ?>">Edit</a>
              <?php if (($p['type'] ?? '') !== 'contact'): ?>
              <form method="post" class="inline" onsubmit="return confirm('Delete this page?')"><?= csrf_field() ?><input type="hidden" name="action" value="page_delete"><input type="hidden" name="slug" value="<?= e($p['slug']) ?>"><button class="btn sm danger">Delete</button></form>
              <?php endif; ?>
            </td>
          </tr>
        <?php endforeach; ?>
        </tbody>
      </table>
    </section>
    <?php } ?>

<?php elseif ($tab === 'seo'):
    $sitemap = abs_url(base_url() . (pretty_urls() ? 'sitemap.xml' : 'sitemap.php'));
    $missing = array_filter($games, fn($g) => !empty($g['enabled']) && trim($g['content'] ?? '') === '');
    ?>
    <section class="card">
      <h2>Get your games on Google</h2>
      <ol class="steps">
        <li>Open <a href="https://search.google.com/search-console" target="_blank" rel="noopener">Google Search Console</a> and add your website (choose “URL prefix” and enter <code><?= e(abs_url(base_url())) ?></code>).</li>
        <li>Choose the <b>HTML tag</b> verification method, copy the <code>&lt;meta name="google-site-verification" …&gt;</code> tag and paste it into <a href="?tab=site">Site &amp; Branding → Code inside &lt;head&gt;</a>. Save, then click Verify in Search Console.</li>
        <li>In Search Console go to <b>Sitemaps</b> and submit: <code><?= e($sitemap) ?></code></li>
        <li>Google usually starts showing new pages within a few days to a few weeks. Each game has its own page with its own title, description and how-to-play text.</li>
      </ol>
    </section>
    <section class="card">
      <h2>Status</h2>
      <ul class="checks">
        <li class="<?= pretty_urls() ? 'ok' : 'warn' ?>"><?= pretty_urls() ? '✓ Clean game links are on, e.g. <code>' . e(abs_url(game_url($games[0]['slug'] ?? 'tic-tac-toe'))) . '</code>' : '! Clean links are off. Make sure the <code>.htaccess</code> file was uploaded (it is a hidden file), or set “Clean game links” to “Always on” in Site &amp; Branding if your host supports rewrites.' ?></li>
        <li class="ok">✓ Sitemap: <a href="<?= e($sitemap) ?>" target="_blank"><?= e($sitemap) ?></a></li>
        <li class="ok">✓ robots.txt: <a href="<?= e(abs_url(base_url() . (pretty_urls() ? 'robots.txt' : 'robots.php'))) ?>" target="_blank">view</a></li>
        <li class="ok">✓ Each game page has its own title, description, Google “VideoGame” data and share picture.</li>
        <li class="<?= $missing ? 'warn' : 'ok' ?>"><?= $missing ? '! These games have no “How to play” text yet (Google likes it): ' . implode(', ', array_map(fn($g) => '<a href="?tab=games&edit=' . e(urlencode($g['slug'])) . '">' . e($g['title']) . '</a>', $missing)) : '✓ Every game has “How to play” text.' ?></li>
        <li class="<?= trim($s['site']['head_code']) !== '' ? 'ok' : 'warn' ?>"><?= trim($s['site']['head_code']) !== '' ? '✓ &lt;head&gt; code is set (verification / AdSense).' : '! No verification or AdSense code in <a href="?tab=site">&lt;head&gt; code</a> yet.' ?></li>
      </ul>
    </section>

<?php elseif ($tab === 'messages'): ?>
    <?php if (!$messages): ?>
      <section class="card center muted">No messages yet. Messages sent from the contact form on your homepage show up here.</section>
    <?php endif; ?>
    <?php foreach ($messages as $m): ?>
      <section class="card msg">
        <div class="msg-head">
          <div><b><?= e($m['name']) ?></b> · <a href="mailto:<?= e($m['email']) ?>"><?= e($m['email']) ?></a><?= empty($m['read']) ? ' <span class="tag">New</span>' : '' ?></div>
          <div class="muted small"><?= e(date('d M Y, H:i', strtotime($m['date']))) ?>
            <form method="post" class="inline" onsubmit="return confirm('Delete this message?')"><?= csrf_field() ?><input type="hidden" name="action" value="msg_delete"><input type="hidden" name="id" value="<?= e($m['id']) ?>"><button class="btn sm danger">Delete</button></form>
          </div>
        </div>
        <p class="msg-body"><?= nl2br(e($m['message'])) ?></p>
      </section>
    <?php endforeach; ?>

<?php elseif ($tab === 'account'): ?>
    <section class="card narrow">
      <form method="post" class="form" autocomplete="off">
        <?= csrf_field() ?>
        <input type="hidden" name="action" value="account">
        <div class="field"><label class="lbl">Username (login ID)</label><input name="username" required value="<?= e(admin_account()['username']) ?>" autocomplete="username"></div>
        <div class="field"><label class="lbl">New password</label><input type="password" name="new" autocomplete="new-password"><p class="help">Leave empty to keep the current password.</p></div>
        <div class="field"><label class="lbl">Confirm new password</label><input type="password" name="confirm" autocomplete="new-password"></div>
        <hr>
        <div class="field"><label class="lbl">Current password *</label><input type="password" name="current" required autocomplete="current-password"><p class="help">Needed to confirm any change.</p></div>
        <div class="actions"><button class="btn primary" type="submit">Update login</button></div>
      </form>
    </section>
<?php endif; ?>
  </main>
</div>
<script>
document.querySelectorAll('input[type=color]').forEach(function (i) {
  i.addEventListener('input', function () { var c = i.parentNode.querySelector('code'); if (c) c.textContent = i.value; });
});
</script>
</body>
</html>
