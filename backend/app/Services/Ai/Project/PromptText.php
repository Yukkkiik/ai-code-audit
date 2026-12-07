<?php

namespace App\Services\Ai\Project;

/**
 * Pembersih teks tidak tepercaya sebelum masuk prompt: memperbaiki UTF-8, membuang karakter kontrol
 * (newline dan tab dipertahankan), dan memotong dengan penanda.
 */
final class PromptText
{
    public const TRUNCATED = '…[truncated]';

    public static function clean(string $value, int $maxChars): string
    {
        $value = mb_scrub($value, 'UTF-8');
        $value = (string) preg_replace('/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/', '', $value);

        return self::truncate($value, $maxChars);
    }

    public static function truncate(string $value, int $maxChars): string
    {
        return mb_strlen($value) > $maxChars ? mb_substr($value, 0, $maxChars).self::TRUNCATED : $value;
    }
}
