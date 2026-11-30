<?php

namespace Tests\Feature\Access;

use App\Models\AiUsageLog;
use App\Models\User;
use Illuminate\Foundation\Testing\DatabaseTruncation;
use Illuminate\Support\Facades\DB;
use Symfony\Component\Process\Process;
use Tests\TestCase;

/**
 * Bukti atomisitas kuota dengan proses PHP sungguhan yang berebut jatah bersamaan.
 * Memakai DatabaseTruncation (bukan transaksi) agar proses anak melihat data yang sama.
 */
class AiQuotaConcurrencyTest extends TestCase
{
    use DatabaseTruncation;

    protected function tearDown(): void
    {
        // Data di-commit agar terlihat proses anak; hapus (cascade ke ai_usage_logs) supaya tidak bocor ke test lain.
        DB::table('users')->delete();

        parent::tearDown();
    }

    public function test_parallel_reservations_never_exceed_the_daily_limit(): void
    {
        $user = User::factory()->create();
        $startAt = microtime(true) + 3.0;

        $processes = [];
        for ($i = 0; $i < 15; $i++) {
            $process = new Process(
                [PHP_BINARY, base_path('tests/Support/reserve-ai-quota.php'), (string) $user->id, (string) $startAt],
                base_path(),
                // Environment eksplisit: .env dev tidak boleh menentukan database yang dipakai anak.
                ['APP_ENV' => 'testing', 'DB_DATABASE' => (string) config('database.connections.mysql.database'), 'DB_URL' => '', 'CACHE_STORE' => 'array', 'SESSION_DRIVER' => 'array'],
            );
            $process->setTimeout(60);
            $process->start();
            $processes[] = $process;
        }

        $results = [];
        foreach ($processes as $process) {
            $process->wait();
            $this->assertSame(0, $process->getExitCode(), $process->getErrorOutput());
            $results[] = $process->getOutput();
        }

        $this->assertSame(10, count(array_keys($results, 'ok', true)));
        $this->assertSame(5, count(array_keys($results, 'full', true)));
        $this->assertSame(10, AiUsageLog::query()->where('user_id', $user->id)->value('request_count'));
    }
}
