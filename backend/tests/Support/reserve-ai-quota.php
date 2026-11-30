<?php

/**
 * Proses anak untuk AiQuotaConcurrencyTest: menunggu waktu mulai bersama lalu mengambil satu jatah AI.
 * Argumen: <user_id> <waktu_mulai_microtime>. Mencetak "ok" atau "full".
 */

use App\Exceptions\AiQuotaExceededException;
use App\Models\User;
use App\Services\Access\AiQuota;
use Illuminate\Contracts\Console\Kernel;

require __DIR__.'/../../vendor/autoload.php';

$app = require __DIR__.'/../../bootstrap/app.php';
$app->make(Kernel::class)->bootstrap();

// Pengaman: skrip ini tidak boleh menyentuh database selain database test.
if (! str_ends_with((string) config('database.connections.mysql.database'), '_testing')) {
    fwrite(STDERR, "Bukan database test.\n");
    exit(2);
}

$user = User::query()->findOrFail((int) $argv[1]);
$quota = $app->make(AiQuota::class);

while (microtime(true) < (float) $argv[2]) {
    usleep(200);
}

try {
    $quota->reserve($user);
    echo 'ok';
} catch (AiQuotaExceededException) {
    echo 'full';
}
