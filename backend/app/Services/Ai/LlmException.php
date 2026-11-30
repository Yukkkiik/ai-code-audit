<?php

namespace App\Services\Ai;

use App\Enums\LlmFailureReason;
use RuntimeException;

/**
 * Kegagalan pemanggilan LLM. Pesan selalu pesan tetap dari `LlmFailureReason`.
 */
class LlmException extends RuntimeException
{
    public function __construct(public readonly LlmFailureReason $reason, public readonly ?int $httpStatus = null)
    {
        parent::__construct($reason->message());
    }
}
