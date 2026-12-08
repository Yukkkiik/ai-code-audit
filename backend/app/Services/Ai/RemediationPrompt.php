<?php

namespace App\Services\Ai;

/**
 * Pesan siap kirim ke LLM. `version` disimpan di `audit_ai_reports.prompt_version`.
 */
final readonly class RemediationPrompt
{
    public function __construct(
        public string $system,
        public string $user,
        public string $version,
    ) {}
}
