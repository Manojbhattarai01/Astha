<?php
require __DIR__ . '/inc.php';

if (is_logged_in()) {
    redirect('index.php');
}

$error = '';
if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    csrf_check();
    if ($wait = login_locked()) {
        $error = 'Too many failed attempts. Try again in ' . ceil($wait / 60) . ' minute(s).';
    } else {
        $acc = admin_account();
        $user = trim((string) ($_POST['username'] ?? ''));
        $pass = (string) ($_POST['password'] ?? '');
        if (hash_equals($acc['username'], $user) && password_verify($pass, $acc['password'])) {
            login_record(true);
            session_regenerate_id(true);
            $_SESSION['admin'] = $acc['username'];
            redirect('index.php');
        }
        login_record(false);
        $error = 'Wrong username or password.';
    }
}
$site = settings()['site'];
?>
<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<title>Admin login — <?= e($site['name']) ?></title>
<link rel="stylesheet" href="<?= e(asset('assets/admin.css')) ?>">
</head>
<body class="login-page">
  <form class="login-card" method="post" autocomplete="on">
    <?= csrf_field() ?>
    <div class="login-mark"><?= e($site['logo_emoji']) ?></div>
    <h1><?= e($site['name']) ?></h1>
    <p class="muted">Sign in to the admin panel</p>
    <?php if ($error): ?><div class="alert err"><?= e($error) ?></div><?php endif; ?>
    <label>Username<input name="username" required autofocus autocomplete="username" value="<?= e($_POST['username'] ?? '') ?>"></label>
    <label>Password<input type="password" name="password" required autocomplete="current-password"></label>
    <button class="btn primary block" type="submit">Sign in</button>
    <a class="muted small" href="../">← Back to website</a>
  </form>
</body>
</html>
