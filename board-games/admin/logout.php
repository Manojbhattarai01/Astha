<?php
require __DIR__ . '/inc.php';
$_SESSION = [];
session_destroy();
redirect('login.php');
