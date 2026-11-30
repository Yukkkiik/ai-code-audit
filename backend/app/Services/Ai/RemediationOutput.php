<?php

namespace App\Services\Ai;

/**
 * Jawaban remediation yang sudah lolos validasi. Tetap data tidak tepercaya: wajib di-escape saat ditampilkan
 * dan `suggestedCode` tidak pernah diterapkan atau dijalankan otomatis.
 */
final readonly class RemediationOutput
{
    public function __construct(
        public string $rootCause,
        public string $impact,
        public string $recommendation,
        public ?string $suggestedCode,
        public string $rationale,
    ) {}
}
