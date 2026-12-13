<?php
/**
 * Web Push notifications (standard Web Push + VAPID, RFC 8030 / 8291 / 8292).
 * No Firebase or other outside service is needed: the browser's own push service
 * (Google for Chrome/Android, Apple for Safari/iPhone, Mozilla for Firefox) delivers them.
 * Keys are made automatically on first use and kept in data/push_keys.php.
 */

function b64u_enc(string $s): string
{
    return rtrim(strtr(base64_encode($s), '+/', '-_'), '=');
}

function b64u_dec(string $s): string
{
    return (string) base64_decode(strtr($s, '-_', '+/') . str_repeat('=', (4 - strlen($s) % 4) % 4));
}

/** Raw 65-byte public key (0x04 || X || Y) of an EC P-256 key. */
function push_raw_public($key): string
{
    $d = openssl_pkey_get_details($key);
    return "\x04" . str_pad($d['ec']['x'], 32, "\0", STR_PAD_LEFT) . str_pad($d['ec']['y'], 32, "\0", STR_PAD_LEFT);
}

/** A raw 65-byte P-256 public key as an OpenSSL key. */
function push_public_from_raw(string $raw)
{
    $der = hex2bin('3059301306072a8648ce3d020106082a8648ce3d030107034200') . $raw;
    $pem = "-----BEGIN PUBLIC KEY-----\n" . chunk_split(base64_encode($der), 64, "\n") . "-----END PUBLIC KEY-----\n";
    return openssl_pkey_get_public($pem);
}

function push_new_ec_key()
{
    $key = @openssl_pkey_new(['curve_name' => 'prime256v1', 'private_key_type' => OPENSSL_KEYTYPE_EC]);
    if (!$key) {
        throw new RuntimeException('This server cannot create notification keys (PHP OpenSSL with elliptic curves is needed).');
    }
    return $key;
}

/** This site's VAPID key pair, created once. ['public' => base64url raw key, 'private' => PEM] */
function push_keys(): array
{
    $k = store_load('push_keys', null);
    if (is_array($k) && !empty($k['public']) && !empty($k['private'])) {
        return $k;
    }
    $lock = data_lock('push_keys');
    flock($lock, LOCK_EX);
    try {
        $k = store_load('push_keys', null);
        if (!is_array($k) || empty($k['public'])) {
            $key = push_new_ec_key();
            openssl_pkey_export($key, $pem);
            $k = ['public' => b64u_enc(push_raw_public($key)), 'private' => $pem, 'created' => date('c')];
            store_save('push_keys', $k);
        }
    } finally {
        flock($lock, LOCK_UN);
        fclose($lock);
    }
    return $k;
}

function push_supported(): bool
{
    return function_exists('openssl_pkey_derive') && function_exists('curl_multi_init') && in_array('aes-128-gcm', openssl_get_cipher_methods(), true);
}

/* -------------------------------------------------------------- subscribers */

function push_subs(): array
{
    return store_load('push_subs', []);
}

/** Check and store a browser subscription. Returns the subscription id. */
function push_subscribe(array $sub, string $ua = ''): string
{
    $endpoint = (string) ($sub['endpoint'] ?? '');
    $p256 = (string) ($sub['keys']['p256dh'] ?? '');
    $auth = (string) ($sub['keys']['auth'] ?? '');
    $host = (string) parse_url($endpoint, PHP_URL_HOST);
    if (!str_starts_with($endpoint, 'https://') || strlen($endpoint) > 1000 || $host === ''
        || filter_var($host, FILTER_VALIDATE_IP) || strlen(b64u_dec($p256)) !== 65 || strlen(b64u_dec($auth)) !== 16) {
        throw new InvalidArgumentException('Not a valid push subscription.');
    }
    $id = substr(hash('sha256', $endpoint), 0, 20);
    store_update('push_subs', function ($all) use ($id, $endpoint, $p256, $auth, $ua) {
        $all[$id] = [
            'endpoint' => $endpoint, 'p256dh' => $p256, 'auth' => $auth,
            'created'  => $all[$id]['created'] ?? date('c'), 'seen' => date('c'),
            'device'   => push_device_name($ua),
        ];
        return $all;
    });
    return $id;
}

function push_unsubscribe(string $endpoint): void
{
    $id = substr(hash('sha256', $endpoint), 0, 20);
    store_update('push_subs', function ($all) use ($id) {
        unset($all[$id]);
        return $all;
    });
}

function push_device_name(string $ua): string
{
    $os = preg_match('/iPhone|iPad/i', $ua) ? 'iPhone/iPad' : (preg_match('/Android/i', $ua) ? 'Android'
        : (preg_match('/Windows/i', $ua) ? 'Windows' : (preg_match('/Mac OS/i', $ua) ? 'Mac' : (preg_match('/Linux/i', $ua) ? 'Linux' : 'Other'))));
    $br = preg_match('/Edg\//', $ua) ? 'Edge' : (preg_match('/Firefox\//', $ua) ? 'Firefox'
        : (preg_match('/Chrome\//', $ua) ? 'Chrome' : (preg_match('/Safari\//', $ua) ? 'Safari' : 'Browser')));
    return $os . ' · ' . $br;
}

/* ------------------------------------------------------------------ sending */

/** ES256 JWT for the push service (RFC 8292). */
function push_vapid_header(string $endpoint, array $keys, string $subject): string
{
    $p = parse_url($endpoint);
    $aud = $p['scheme'] . '://' . $p['host'] . (isset($p['port']) ? ':' . $p['port'] : '');
    $head = b64u_enc(json_encode(['typ' => 'JWT', 'alg' => 'ES256']));
    $claims = b64u_enc(json_encode(['aud' => $aud, 'exp' => time() + 12 * 3600, 'sub' => $subject], JSON_UNESCAPED_SLASHES));
    $input = $head . '.' . $claims;
    if (!openssl_sign($input, $der, $keys['private'], OPENSSL_ALGO_SHA256)) {
        throw new RuntimeException('Could not sign the notification.');
    }
    // DER (SEQUENCE of two INTEGERs) → raw 64-byte r||s.
    $pos = 2 + (ord($der[1]) & 0x80 ? (ord($der[1]) & 0x7f) : 0);
    $raw = '';
    for ($i = 0; $i < 2; $i++) {
        $len = ord($der[$pos + 1]);
        $int = ltrim(substr($der, $pos + 2, $len), "\0");
        $raw .= str_pad($int, 32, "\0", STR_PAD_LEFT);
        $pos += 2 + $len;
    }
    return 'vapid t=' . $input . '.' . b64u_enc($raw) . ', k=' . $keys['public'];
}

/** Encrypt a message for one subscriber (RFC 8291, aes128gcm). */
function push_encrypt(string $payload, string $p256dh, string $auth): string
{
    $uaPublic = b64u_dec($p256dh);
    $authSecret = b64u_dec($auth);
    $local = push_new_ec_key();
    $asPublic = push_raw_public($local);
    $shared = openssl_pkey_derive(push_public_from_raw($uaPublic), $local, 32);
    if ($shared === false) {
        throw new RuntimeException('Bad subscriber key.');
    }
    $ikm = hash_hkdf('sha256', $shared, 32, "WebPush: info\0" . $uaPublic . $asPublic, $authSecret);
    $salt = random_bytes(16);
    $cek = hash_hkdf('sha256', $ikm, 16, "Content-Encoding: aes128gcm\0", $salt);
    $nonce = hash_hkdf('sha256', $ikm, 12, "Content-Encoding: nonce\0", $salt);
    $cipher = openssl_encrypt($payload . "\x02", 'aes-128-gcm', $cek, OPENSSL_RAW_DATA, $nonce, $tag);
    return $salt . pack('N', 4096) . chr(65) . $asPublic . $cipher . $tag;
}

/**
 * Send one notification to every subscriber (or the ones given).
 * Returns ['sent' => n, 'failed' => n, 'removed' => n, 'errors' => [..]].
 * Subscriptions the push service says are gone (404/410) are removed.
 */
function push_send_all(array $msg, ?array $subs = null): array
{
    @set_time_limit(300);
    $keys = push_keys();
    $subs ??= push_subs();
    $subject = push_subject();
    $payload = json_encode($msg, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE);
    if (strlen($payload) > 3000) {
        throw new RuntimeException('The notification is too long. Please shorten the text.');
    }
    $out = ['sent' => 0, 'failed' => 0, 'removed' => 0, 'errors' => []];
    $gone = [];
    foreach (array_chunk($subs, 50, true) as $batch) {
        $mh = curl_multi_init();
        $handles = [];
        foreach ($batch as $id => $sub) {
            try {
                $body = push_encrypt($payload, $sub['p256dh'], $sub['auth']);
                $ch = curl_init($sub['endpoint']);
                curl_setopt_array($ch, [
                    CURLOPT_POST           => true,
                    CURLOPT_POSTFIELDS     => $body,
                    CURLOPT_RETURNTRANSFER => true,
                    CURLOPT_TIMEOUT        => 20,
                    CURLOPT_HTTPHEADER     => [
                        'Content-Type: application/octet-stream',
                        'Content-Encoding: aes128gcm',
                        'TTL: 172800',
                        'Urgency: normal',
                        'Authorization: ' . push_vapid_header($sub['endpoint'], $keys, $subject),
                    ],
                ]);
                curl_multi_add_handle($mh, $ch);
                $handles[$id] = $ch;
            } catch (Throwable $e) {
                $out['failed']++;
                $gone[] = $id; // a key we cannot use will never work
            }
        }
        do {
            $st = curl_multi_exec($mh, $running);
            if ($running) {
                curl_multi_select($mh, 1.0);
            }
        } while ($running && $st === CURLM_OK);
        $netErr = [];
        while ($info = curl_multi_info_read($mh)) {
            if ($info['result'] !== CURLE_OK) {
                $netErr[spl_object_id($info['handle'])] = curl_strerror($info['result']);
            }
        }
        foreach ($handles as $id => $ch) {
            $code = (int) curl_getinfo($ch, CURLINFO_HTTP_CODE);
            if ($code >= 200 && $code < 300) {
                $out['sent']++;
            } else {
                $out['failed']++;
                if ($code === 404 || $code === 410) {
                    $gone[] = $id;
                } elseif (count($out['errors']) < 5) {
                    $out['errors'][] = ($code ?: 'no answer') . ' from ' . parse_url($batch[$id]['endpoint'], PHP_URL_HOST)
                        . ($code ? ': ' . mb_substr(trim(strip_tags((string) curl_multi_getcontent($ch))), 0, 140) : ': ' . ($netErr[spl_object_id($ch)] ?? 'could not connect'));
                }
            }
            curl_multi_remove_handle($mh, $ch);
            curl_close($ch);
        }
        curl_multi_close($mh);
    }
    if ($gone) {
        store_update('push_subs', function ($all) use ($gone) {
            foreach ($gone as $id) {
                unset($all[$id]);
            }
            return $all;
        });
        $out['removed'] = count($gone);
    }
    return $out;
}

/** Who the push services can contact about this site (required by VAPID). */
function push_subject(): string
{
    $s = settings();
    $mail = trim((string) ($s['home']['contact_email'] ?? ''));
    if (filter_var($mail, FILTER_VALIDATE_EMAIL)) {
        return 'mailto:' . $mail;
    }
    $origin = site_origin();
    return str_starts_with($origin, 'https://') ? $origin : 'mailto:admin@example.com';
}

/** Build the message the service worker shows, and send it. Logged in data/push_log.php. */
function push_notify(string $title, string $body, string $url = '', string $image = '', string $by = 'admin'): array
{
    $title = mb_substr(trim($title), 0, 80);
    $body = mb_substr(trim($body), 0, 240);
    if ($title === '') {
        throw new RuntimeException('Please write a title for the notification.');
    }
    $base = base_url();
    $msg = [
        'title' => $title,
        'body'  => $body,
        'url'   => $url !== '' ? $url : $base,
        'icon'  => $base . 'assets/icons/icon-192.png',
        'badge' => $base . 'assets/icons/icon-192.png',
        'tag'   => 'bg-' . substr(md5($title . $body . $url), 0, 8),
    ];
    if ($image !== '') {
        $msg['image'] = abs_url($image); // a full address, or a path such as thumb_url() gives
    }
    $res = push_send_all($msg);
    store_update('push_log', function ($log) use ($msg, $res, $by) {
        array_unshift($log, ['date' => date('c'), 'title' => $msg['title'], 'body' => $msg['body'], 'url' => $msg['url'],
            'sent' => $res['sent'], 'failed' => $res['failed'], 'removed' => $res['removed'], 'by' => $by]);
        return array_slice($log, 0, 50);
    });
    return $res;
}
