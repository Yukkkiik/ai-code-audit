<?php

namespace App\Exceptions;

use Symfony\Component\HttpKernel\Exception\HttpException;

/**
 * Rekomendasi audit yang sama sedang diproses permintaan lain. Dirender `409 AI_REPORT_IN_PROGRESS`
 * oleh ApiExceptionRenderer.
 */
class AiReportInProgressException extends HttpException
{
    public function __construct()
    {
        parent::__construct(409, 'AI report in progress.');
    }
}
