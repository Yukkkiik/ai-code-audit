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
 * Ekspor laporan audit (A-62): akses sama dengan endpoint hasil (pemilik, atau pemegang guest token untuk audit tamu);
 * selain itu 404. Audit tamu mendapat varian tanpa rekomendasi AI.
 */
class AuditReportController extends Controller
{
    public function json(Request $request, AuditScan $audit, AuditAccessGuard $guard, AuditJsonReport $report): StreamedResponse
    {
        $guard->authorize($request, $audit);

        return $report->download($request, $audit);
    }

    public function pdf(Request $request, AuditScan $audit, AuditAccessGuard $guard, AuditPdfReport $report): Response
    {
        $guard->authorize($request, $audit);

        return $report->download($request, $audit);
    }
}
