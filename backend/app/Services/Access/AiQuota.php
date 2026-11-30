<?php

namespace App\Services\Access;

use App\Exceptions\AiQuotaExceededException;
use App\Models\User;
use Illuminate\Database\Query\Builder;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;

/**
 * Kuota AI harian user terdaftar (D-03, D-04, D-12). Guest tidak punya kuota karena hanya `User` yang diterima.
 *
 * `request_count` = jatah terpakai hari itu (berhasil + sedang berjalan). Panggilan gagal atau fallback
 * ke static template mengembalikan jatah. Reset 00:00 pada `audit.rate_limits.timezone`.
 */
class AiQuota
{
    /**
     * Mengambil satu jatah secara atomik; panggil SEBELUM memanggil LLM dan selesaikan lewat
     * succeeded()/failed()/fellBack() (di `finally`, agar jatah tidak tertahan bila proses error).
     *
     * @throws AiQuotaExceededException jika jatah hari ini habis
     */
    public function reserve(User $user): AiQuotaReservation
    {
        $now = $this->now();
        $date = $now->toDateString();

        DB::table('ai_usage_logs')->upsert(
            [['user_id' => $user->id, 'usage_date' => $date, 'created_at' => now(), 'updated_at' => now()]],
            ['user_id', 'usage_date'],
            ['updated_at'],
        );

        // UPDATE bersyarat atomik di InnoDB: permintaan bersamaan tidak dapat melewati batas.
        $taken = DB::table('ai_usage_logs')
            ->where('user_id', $user->id)
            ->where('usage_date', $date)
            ->where('request_count', '<', $this->limit())
            ->update(['request_count' => DB::raw('request_count + 1'), 'updated_at' => now()]);

        if ($taken === 0) {
            throw new AiQuotaExceededException(max(1, (int) ceil($now->diffInSeconds($now->copy()->addDay()->startOfDay()))));
        }

        return new AiQuotaReservation($user->id, $date);
    }

    public function succeeded(AiQuotaReservation $reservation): void
    {
        $reservation->markSettled();

        $this->query($reservation)->update(['success_count' => DB::raw('success_count + 1'), 'updated_at' => now()]);
    }

    public function failed(AiQuotaReservation $reservation): void
    {
        $this->refund($reservation, 'failed_count');
    }

    /**
     * LLM gagal dan static template dipakai: dihitung gagal, jatah kembali (D-03).
     */
    public function fellBack(AiQuotaReservation $reservation): void
    {
        $this->refund($reservation, 'fallback_count');
    }

    /**
     * @return array{limit: int, used: int, remaining: int, resets_on: string}
     */
    public function status(User $user): array
    {
        $now = $this->now();
        $limit = $this->limit();
        $used = (int) DB::table('ai_usage_logs')
            ->where('user_id', $user->id)
            ->where('usage_date', $now->toDateString())
            ->value('request_count');

        return [
            'limit' => $limit,
            'used' => $used,
            'remaining' => max(0, $limit - $used),
            'resets_on' => $now->copy()->addDay()->toDateString(),
        ];
    }

    private function refund(AiQuotaReservation $reservation, string $counter): void
    {
        $reservation->markSettled();

        $this->query($reservation)->update([
            // Kolom UNSIGNED: jangan sampai turun di bawah 0 walau data tidak konsisten.
            'request_count' => DB::raw('IF(request_count > 0, request_count - 1, 0)'),
            $counter => DB::raw("{$counter} + 1"),
            'updated_at' => now(),
        ]);
    }

    private function query(AiQuotaReservation $reservation): Builder
    {
        return DB::table('ai_usage_logs')
            ->where('user_id', $reservation->userId)
            ->where('usage_date', $reservation->usageDate);
    }

    private function limit(): int
    {
        return (int) config('audit.rate_limits.user_ai_requests_per_day');
    }

    private function now(): Carbon
    {
        return now(config('audit.rate_limits.timezone'));
    }
}
