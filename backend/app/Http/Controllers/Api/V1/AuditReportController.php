<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\AuditScan;
use App\Services\Audit\AuditAccessGuard;
use App\Services\Reporting\AuditJsonReport;
use App\Services\Reporting\AuditPdfReport;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Symfony\Component\HttpFoundation\StreamedResponse;

/**
 * Ekspor laporan audit: khusus user login pemilik audit (A-47e). Audit guest dan milik user lain selalu 404.
 */
class AuditReportController extends Controller
{
    public function json(Request $request, AuditScan $audit, AuditAccessGuard $guard, AuditJsonReport $report): StreamedResponse
    {
        $guard->authorizeOwner($request->user(), $audit);

        return $report->download($request, $audit);
    }

    public function pdf(Request $request, AuditScan $audit, AuditAccessGuard $guard, AuditPdfReport $report): Response
    {
        $guard->authorizeOwner($request->user(), $audit);

        return $report->download($request, $audit);
    }
}
