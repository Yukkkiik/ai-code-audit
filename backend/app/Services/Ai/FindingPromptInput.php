<?php

namespace App\Services\Ai;

use InvalidArgumentException;

/**
 * Data satu temuan SAST untuk prompt. Semua nilai berasal dari tool atas repositori target (tidak tepercaya).
 */
final readonly class FindingPromptInput
{
    public function __construct(
        public string $tool,
        public string $ruleId,
        public string $severity,
        public string $category,
        public ?string $cwe,
        public string $filePath,
        public ?int $lineStart,
        public ?int $lineEnd,
        public string $message,
        public ?string $codeSnippet,
    ) {
        if ($tool === '' || $ruleId === '' || $filePath === '') {
            throw new InvalidArgumentException('tool, ruleId, dan filePath wajib diisi.');
        }
    }
}
