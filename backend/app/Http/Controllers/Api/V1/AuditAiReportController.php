<?php

namespace App\Http\Controllers\Api\V1;

use App\Enums\AiStatus;
use App\Http\Controllers\Controller;
use App\Http\Resources\AuditAiReportResource;
use App\Models\AuditScan;
use App\Services\Ai\Project\ProjectReportService;
use App\Services\Audit\AuditAccessGuard;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Symfony\Component\HttpKernel\Exception\NotFoundHttpException;

/**
 * Rekomendasi AI per audit: khusus user login pemilik audit (D-04, A-49). Akses ditolak selalu 404.
 */
class AuditAiReportController extends Controller
{
    public function store(Request $request, AuditScan $audit, ProjectReportService $service, AuditAccessGuard $guard): JsonResponse
    {
        $guard->authorizeOwner($request->user(), $audit);

        [$report, $created] = $service->request($request->user(), $audit);

        return (new AuditAiReportResource($report))->response()->setStatusCode($created ? 201 : 200);
    }

    public function show(Request $request, AuditScan $audit, AuditAccessGuard $guard): AuditAiReportResource
    {
        $guard->authorizeOwner($request->user(), $audit);

        $report = $audit->aiReport;

        if ($report === null || $report->status !== AiStatus::Completed) {
            throw new NotFoundHttpException;
        }

        return new AuditAiReportResource($report);
    }
}
