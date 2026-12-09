<?php

namespace App\Exceptions;

use Illuminate\Http\Exceptions\ThrottleRequestsException;

/**
 * Batas pembuatan audit per hari habis (D-02). Tetap 429 `RATE_LIMITED`, hanya pesannya yang spesifik.
 */
class AuditLimitExceededException extends ThrottleRequestsException {}
