<?php

namespace App\Services\Ai;

/**
 * Jawaban mentah LLM. `text` belum divalidasi dan tidak tepercaya (validator ada di 9.3).
 */
final readonly class LlmResponse
{
    public function __construct(
        public string $text,
        public string $provider,
        public string $model,
        public int $latencyMs,
        public ?int $inputTokens,
        public ?int $outputTokens,
    ) {}
}
