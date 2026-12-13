<?php

namespace App\Services\Audit;

use App\Enums\AuditStage;
use App\Enums\AuditStatus;
use App\Enums\StageStatus;
use App\Models\AuditScan;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Symfony\Component\HttpKernel\Exception\HttpException;
use Symfony\Component\HttpKernel\Exception\NotFoundHttpException;

/**
 * Akses dan kesiapan resource turunan audit (dependencies, vulnerabilities).
 * Penolakan selalu 404 agar keberadaan audit tidak bocor (sama seperti AuditController::show).
 */
class AuditAccessGuard
{
    /**
     * @throws NotFoundHttpException bukan pemilik, token guest salah/hilang
     */
    public function authorize(Request $request, AuditScan $audit): void
    {
        if (Gate::denies('view', [$audit, $request->header('X-Guest-Token')])) {
            throw new NotFoundHttpException;
        }
    }

    /**
     * Fitur khusus akun (rekomendasi AI, D-04; ekspor memakai authorize(), A-62): audit harus milik user yang login; audit guest selalu ditolak,
     * walaupun token guest-nya dikirim.
     *
     * @throws NotFoundHttpException
     */
    public function authorizeOwner(?User $user, AuditScan $audit): void
    {
        if ($user === null || $audit->user_id !== $user->id) {
            throw new NotFoundHttpException;
        }
    }

    /**
     * 409 AUDIT_NOT_READY hanya untuk audit yang masih berjalan dan tahap yang diminta (default SCA) belum selesai.
     *
     * @throws HttpException
     */
    public function ensureReady(AuditScan $audit, AuditStage $stage = AuditStage::Sca): void
    {
        $running = in_array($audit->status, [AuditStatus::Queued, AuditStatus::Ingesting, AuditStatus::Scanning], true);
        $stageUnfinished = in_array($audit->{$stage->statusColumn()}, [StageStatus::Pending, StageStatus::Running], true);

        if ($running && $stageUnfinished) {
            throw new HttpException(409);
        }
    }
}
