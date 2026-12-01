<?php

namespace App\Exceptions;

use Symfony\Component\HttpKernel\Exception\HttpException;

/**
 * LLM gagal atau jawabannya ditolak dan tidak ada template fallback. Dirender sebagai `504 UPSTREAM_TIMEOUT`
 * (timeout) atau `502 UPSTREAM_ERROR` oleh ApiExceptionRenderer, tanpa teks dari penyedia.
 */
class AiUpstreamException extends HttpException
{
    public function __construct(bool $timeout)
    {
        parent::__construct($timeout ? 504 : 502, 'AI upstream failure.');
    }
}
