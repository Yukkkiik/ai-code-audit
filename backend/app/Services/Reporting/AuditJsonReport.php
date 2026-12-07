<?php

namespace App\Services\Reporting;

use App\Enums\AiStatus;
use App\Enums\AuditStatus;
use App\Enums\StageStatus;
use App\Http\Controllers\Api\V1\AuditFindingController;
use App\Http\Controllers\Api\V1\AuditVulnerabilityController;
use App\Http\Resources\AuditAiReportResource;
use App\Http\Resources\AuditResource;
use App\Http\Resources\DependencyResource;
use App\Http\Resources\FindingResource;
use App\Http\Resources\MetricResource;
use App\Http\Resources\VulnerabilityDetailResource;
use App\Models\AuditScan;
use App\Services\Sast\SastScanSummary;
use App\Services\Sca\ScaScanSummary;
use Closure;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\StreamedResponse;
use Symfony\Component\HttpKernel\Exception\HttpException;

/**
 * Laporan JSON satu audit (API_CONTRACT.md §2.5, A-47e, A-51c): identitas audit, SAST, SCA, dan rekomendasi AI
 * yang SUDAH tersimpan (tidak pernah memanggil LLM atau memakai kuota). Versi perbaikan hanya dapat muncul di
 * dalam teks rekomendasi AI; kolom perbaikan SCA tidak diekspor.
 *
 * Bagian kecil disusun sebelum streaming agar kegagalannya tetap menjadi error JSON. Baris hasil dibaca per
 * potongan dan ditulis satu per satu supaya laporan repo besar tidak dimuat utuh ke memori; kegagalan di
 * tengah streaming menghasilkan berkas terpotong (header 200 sudah terkirim) dan tercatat di log.
 */
class AuditJsonReport
{
    private const CHUNK = 500;

    // Teks repo/OSV/AI adalah data tidak tepercaya: selalu di-encode sebagai string JSON yang valid.
    private const FLAGS = JSON_THROW_ON_ERROR | JSON_INVALID_UTF8_SUBSTITUTE | JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE;

    private const NOTICE = 'Hasil kosong bukan jaminan bebas kerentanan. Rekomendasi AI bersifat advisory dan wajib ditinjau developer sebelum diterapkan.';

    public function __construct(private readonly SastScanSummary $sast, private readonly ScaScanSummary $sca) {}

    /**
     * @throws HttpException 409 audit belum selesai atau gagal
     */
    public function download(Request $request, AuditScan $audit): StreamedResponse
    {
        if (! in_array($audit->status, [AuditStatus::Completed, AuditStatus::Partial], true)) {
            throw new HttpException(409);
        }

        $audit->loadCount(AuditScan::summaryCounts());
        $aiReport = $audit->aiReport;

        $sastRows = $this->hasResults($audit->sast_status);
        $scaRows = $this->hasResults($audit->sca_status);

        $report = [
            'report' => ['format' => 'auditkode-audit-report', 'version' => 1, 'generated_at' => now()->utc()->toIso8601ZuluString(), 'notice' => self::NOTICE],
            'audit' => (new AuditResource($audit))->resolve($request),
            'sast' => [
                ...$this->stage($audit->sast_status, $this->sast->forFindings($audit)),
                'findings' => $sastRows ? fn () => $this->list(
                    $audit->findings()->orderByRaw(AuditFindingController::SEVERITY_ORDER)->orderBy('file_path')->orderBy('line_start')->orderBy('id'),
                    fn ($row) => (new FindingResource($row))->resolve($request),
                ) : null,
                'metrics' => $sastRows ? fn () => $this->list(
                    $audit->codeMetrics()->orderBy('scope')->orderBy('file_path')->orderBy('line_start')->orderBy('id'),
                    fn ($row) => (new MetricResource($row))->resolve($request),
                ) : null,
            ],
            'sca' => [
                ...$this->stage($audit->sca_status, $this->sca->build($audit, vulnerabilityList: true)),
                'dependencies' => $scaRows ? fn () => $this->list(
                    $audit->dependencies()->withCount('vulnerabilities')->orderBy('name')->orderBy('id'),
                    fn ($row) => (new DependencyResource($row))->resolve($request),
                ) : null,
                'vulnerabilities' => $scaRows ? fn () => $this->list(
                    $audit->vulnerabilities()->with('dependency')->orderByRaw(AuditVulnerabilityController::SEVERITY_ORDER)->orderBy('osv_id')->orderBy('id'),
                    fn ($row) => (new VulnerabilityDetailResource($row))->resolve($request),
                ) : null,
            ],
            'ai_recommendation' => $aiReport?->status === AiStatus::Completed
                ? (new AuditAiReportResource($aiReport))->resolve($request)
                : ['status' => 'not_available', 'note' => 'Belum ada rekomendasi AI untuk audit ini.'],
        ];

        return response()->streamDownload(
            fn () => $this->write($report),
            "auditkode-{$audit->public_id}.json",
            ['Content-Type' => 'application/json'],
        );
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

    /**
     * Baris hanya ditulis untuk tahap yang menghasilkan data; selain itu `null`, bukan daftar kosong.
     */
    private function hasResults(StageStatus $status): bool
    {
        return in_array($status, [StageStatus::Completed, StageStatus::Partial], true);
    }

    /**
     * Menulis objek JSON; nilai Closure menulis isinya sendiri (daftar yang di-stream).
     *
     * @param  array<string, mixed>  $fields
     */
    private function write(array $fields): void
    {
        echo '{';

        foreach (array_keys($fields) as $i => $key) {
            echo ($i === 0 ? '' : ',').json_encode((string) $key, self::FLAGS).':';

            match (true) {
                $fields[$key] instanceof Closure => ($fields[$key])(),
                is_array($fields[$key]) && ! array_is_list($fields[$key]) => $this->write($fields[$key]),
                default => print json_encode($fields[$key], self::FLAGS),
            };
        }

        echo '}';
    }

    /**
     * @param  Closure(Model): array<string, mixed>  $map
     */
    private function list(HasMany $query, Closure $map): void
    {
        echo '[';
        $first = true;

        foreach ($query->lazy(self::CHUNK) as $row) {
            echo ($first ? '' : ',').json_encode($map($row), self::FLAGS);
            $first = false;
        }

        echo ']';
    }
}
