<?php
// Replay deterministik urutan yang menghilangkan hitungan pada RateLimiter::hit() (key baru). Redis TESTING saja.
// Pemakaian: DB_DATABASE=audit_app_testing REDIS_DB=5 REDIS_CACHE_DB=6 php testing/load/bukti_bug02_deterministik.php
$backend = realpath(__DIR__.'/../../backend');
require $backend.'/vendor/autoload.php';
$app = require $backend.'/bootstrap/app.php';
$app->make(Illuminate\Contracts\Console\Kernel::class)->bootstrap();
if ((int) config('database.redis.cache.database') !== 6) {
    fwrite(STDERR, "DITOLAK: bukan Redis testing\n");
    exit(3);
}

$cache = new class(Illuminate\Support\Facades\Cache::store()->getStore()) extends Illuminate\Cache\Repository
{
    public ?Closure $sesudahIncrement = null;

    public function increment($key, $value = 1)
    {
        $hasil = parent::increment($key, $value);
        [$hook, $this->sesudahIncrement] = [$this->sesudahIncrement, null];
        $hook && $hook($key);

        return $hasil;
    }
};
$limiter = new Illuminate\Cache\RateLimiter($cache);
$key = 'bug02-bukti';
$cache->forget($key);
$cache->forget($key.':timer');

$cache->add($key, 0, 60);                      // permintaan A: add() berhasil (langkah pertama hit)
$cache->sesudahIncrement = function ($k) use ($cache) {
    echo "A: increment -> ".$cache->increment($k)."   (disisipkan setelah increment B, sebelum put B)\n";
};
$b = $limiter->hit($key, 60);                  // permintaan B: add() gagal, increment -> 1, lalu put(1)
echo "B: hit() mengembalikan {$b}\n";
echo "Hitungan tersimpan setelah 2 hit: ".$cache->get($key)." (seharusnya 2)\n";
$cache->forget($key);
$cache->forget($key.':timer');
