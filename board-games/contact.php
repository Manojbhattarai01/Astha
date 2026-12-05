<?php
require __DIR__ . '/inc/app.php';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    redirect(base_url() . '#contact');
}
csrf_check();

$back = base_url() . '#contact';

// Honeypot: bots fill the hidden "website" field.
if (!empty($_POST['website'])) {
    redirect($back);
}
if (time() - (int) ($_SESSION['last_contact'] ?? 0) < 30) {
    flash('Please wait a few seconds before sending another message.', 'err');
    redirect($back);
}

$name = trim(mb_substr((string) ($_POST['name'] ?? ''), 0, 80));
$email = trim(mb_substr((string) ($_POST['email'] ?? ''), 0, 120));
$message = trim(mb_substr((string) ($_POST['message'] ?? ''), 0, 3000));

if ($name === '' || $message === '' || !filter_var($email, FILTER_VALIDATE_EMAIL)) {
    flash('Please fill in your name, a valid email and a message.', 'err');
    redirect($back);
}

$messages = store_load('messages', []);
array_unshift($messages, [
    'id'      => bin2hex(random_bytes(6)),
    'name'    => $name,
    'email'   => $email,
    'message' => $message,
    'date'    => date('c'),
    'read'    => false,
]);
store_save('messages', array_slice($messages, 0, 500));
$_SESSION['last_contact'] = time();

flash('Thank you! Your message has been sent.');
redirect($back);
