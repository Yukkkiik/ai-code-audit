<?php

namespace App\Exceptions;

use Symfony\Component\HttpKernel\Exception\HttpException;

/**
 * Kuota AI harian user habis (D-03). Dirender sebagai 429 `AI_QUOTA_EXCEEDED` oleh ApiExceptionRenderer.
 */
class AiQuotaExceededException extends HttpException
{
    public function __construct(int $retryAfterSeconds)
    {
        parent::__construct(429, 'AI quota exceeded.', null, ['Retry-After' => (string) $retryAfterSeconds]);
    }
}
