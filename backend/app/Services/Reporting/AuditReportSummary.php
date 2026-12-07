<?php

namespace App\Services\Reporting;

use App\Enums\AiStatus;
use App\Enums\AuditStatus;
use App\Enums\StageStatus;
use App\Http\Resources\AuditAiReportResource;
use App\Http\Resources\AuditResource;
use App\Models\AuditScan;
use App\Services\Sast\SastScanSummary;
use App\Services\Sca\ScaScanSummary;
use Illuminate\Http\Request;
use Symfony\Component\HttpKernel\Exception\HttpException;

/**
 * Bagian laporan yang sama untuk ekspor JSON dan PDF (A-52, A-53): identitas audit, status tiap tahap dengan label
 * eksplisit, dan rekomendasi AI yang SUDAH tersimpan (tidak pernah memanggil LLM atau memakai kuota).
 */
class AuditReportSummary
{
    public const NOTICE = 'Hasil kosong bukan jaminan bebas kerentanan. Rekomendasi AI bersifat advisory dan wajib ditinjau developer sebelum diterapkan.';

    public const AI_NOT_AVAILABLE = 'Belum ada rekomendasi AI untuk audit ini.';

    public function __construct(private readonly SastScanSummary $sast, private readonly ScaScanSummary $sca) {}

    /**
     * @return array{report: array<string, mixed>, audit: array<string, mixed>, sast: array<string, mixed>, sca: array<string, mixed>, ai_recommendation: array<string, mixed>}
     *
     * @throws HttpException 409 audit belum selesai atau gagal
     */
    public function build(Request $request, AuditScan $audit): array
    {
        if (! in_array($audit->status, [AuditStatus::Completed, AuditStatus::Partial], true)) {
            throw new HttpException(409);
        }

        $audit->loadCount(AuditScan::summaryCounts());
        $aiReport = $audit->aiReport;

        return [
            'report' => ['format' => 'auditkode-audit-report', 'version' => 1, 'generated_at' => now()->utc()->toIso8601ZuluString(), 'notice' => self::NOTICE],
            'audit' => (new AuditResource($audit))->resolve($request),
            'sast' => $this->stage($audit->sast_status, $this->sast->forFindings($audit)),
            'sca' => $this->stage($audit->sca_status, $this->sca->build($audit, vulnerabilityList: true)),
            'ai_recommendation' => $aiReport?->status === AiStatus::Completed
                ? (new AuditAiReportResource($aiReport))->resolve($request)
                : ['status' => 'not_available', 'note' => self::AI_NOT_AVAILABLE],
        ];
    }

    /**
     * Baris hasil hanya ditulis untuk tahap yang menghasilkan data; selain itu `null`, bukan daftar kosong.
     */
    public static function hasResults(StageStatus $status): bool
    {
        return in_array($status, [StageStatus::Completed, StageStatus::Partial], true);
    }

    /**
     * Status tahap ditulis eksplisit (NFR-03, NFR-08); `meta.scan` yang sama dengan endpoint hasil.
     *
     * @param  array<string, mixed>  $summary
     * @return array<string, mixed>
     */
    private function stage(StageStatus $status, array $summary): array
    {
        $label = match ($status) {
            StageStatus::Completed => 'diperiksa',
            StageStatus::Partial => 'diperiksa sebagian',
            StageStatus::Failed => 'gagal diperiksa',
            StageStatus::Skipped => 'dilewati',
            // Audit sudah selesai tetapi tahap ini tidak pernah selesai (mis. job mati).
            StageStatus::Pending, StageStatus::Running => 'tidak selesai diperiksa',
        };

        return ['status' => $summary['status'], 'label' => $label] + $summary;
    }
}
