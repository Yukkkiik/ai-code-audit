<?php
// Membuat user uji + sesi di DB/Redis TESTING tanpa Google. Pemakaian: php make_session.php <email> [nama]
// Keluaran JSON: nama cookie session, nilai cookie (terenkripsi seperti Laravel), nilai XSRF-TOKEN, user id.
$backend = realpath(__DIR__.'/../../backend');
require $backend.'/vendor/autoload.php';
$app = require $backend.'/bootstrap/app.php';
$app->make(Illuminate\Contracts\Console\Kernel::class)->bootstrap();

$db = config('database.connections.'.config('database.default').'.database');
if (! str_ends_with((string) $db, '_testing') || (int) config('database.redis.default.database') === 0) {
    fwrite(STDERR, "DITOLAK: bukan lingkungan testing (db=$db)\n");
    exit(3);
}

$email = $argv[1] ?? 'uji@example.test';
$user = App\Models\User::firstOrCreate(['email' => $email], ['google_id' => 'uji-'.md5($email), 'name' => $argv[2] ?? 'Pengguna Uji']);

$session = app('session')->driver();
$session->setId(Illuminate\Support\Str::random(40));
$session->start();
$session->put(Auth::guard('web')->getName(), $user->id);
$session->regenerateToken();
$session->save();

$key = config('app.key');
$enc = app('encrypter');
$cookie = fn (string $name, string $value) => $enc->encrypt(Illuminate\Cookie\CookieValuePrefix::create($name, $enc->getKey()).$value, false);

echo json_encode([
    'user_id' => $user->id,
    'session_id' => $session->getId(),
    'session_cookie_name' => config('session.cookie'),
    'session_cookie' => $cookie(config('session.cookie'), $session->getId()),
    'xsrf_cookie' => $cookie('XSRF-TOKEN', $session->token()),
], JSON_UNESCAPED_SLASHES)."\n";
