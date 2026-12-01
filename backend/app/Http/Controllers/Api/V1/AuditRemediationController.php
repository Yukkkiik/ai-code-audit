<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Requests\Api\V1\ListRemediationsRequest;
use App\Http\Requests\Api\V1\StoreRemediationRequest;
use App\Http\Resources\RemediationCollection;
use App\Http\Resources\RemediationResource;
use App\Models\AuditScan;
use App\Services\Ai\RemediationService;
use App\Services\Audit\AuditAccessGuard;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/**
 * AI remediation: khusus user login pemilik audit (D-04). Akses ditolak selalu 404 (A-22b).
 */
class AuditRemediationController extends Controller
{
    public function store(StoreRemediationRequest $request, AuditScan $audit, RemediationService $service): JsonResponse
    {
        return (new RemediationResource($service->request($request->user(), $request->target())))
            ->response()
            ->setStatusCode(201);
    }

    public function index(ListRemediationsRequest $request, AuditScan $audit): RemediationCollection
    {
        return new RemediationCollection($audit->aiRefactorings()->orderByDesc('id')->paginate($request->perPage()));
    }

    public function show(Request $request, AuditScan $audit, string $remediation, AuditAccessGuard $guard): RemediationResource
    {
        $guard->authorizeOwner($request->user(), $audit);

        return new RemediationResource($audit->aiRefactorings()->findOrFail((int) $remediation));
    }
}
