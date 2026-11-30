<?php

namespace App\Services\Access;

use LogicException;

/**
 * Bukti satu jatah AI yang sudah diambil. `usageDate` dikunci saat jatah diambil agar
 * pengembalian setelah lewat tengah malam tetap masuk ke hari asalnya.
 */
final class AiQuotaReservation
{
    private bool $settled = false;

    public function __construct(
        public readonly int $userId,
        public readonly string $usageDate,
    ) {}

    /**
     * Satu reservasi hanya boleh diselesaikan sekali (mencegah jatah dikembalikan dua kali).
     */
    public function markSettled(): void
    {
        if ($this->settled) {
            throw new LogicException('Reservasi kuota AI sudah diselesaikan.');
        }

        $this->settled = true;
    }
}
