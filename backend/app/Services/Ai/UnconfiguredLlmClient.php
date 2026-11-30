<?php

namespace App\Services\Ai;

use App\Enums\LlmFailureReason;

/**
 * Dipakai bila `AI_PROVIDER` tidak dikenal, agar kesalahan konfigurasi baru muncul saat AI dipakai
 * dan tidak mematikan endpoint lain.
 */
final class UnconfiguredLlmClient implements LlmClient
{
    public function complete(RemediationPrompt $prompt): LlmResponse
    {
        throw new LlmException(LlmFailureReason::NotConfigured);
    }
}
