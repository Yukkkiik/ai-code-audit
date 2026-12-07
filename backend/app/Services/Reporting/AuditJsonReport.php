<?php

namespace App\Services\Reporting;

use App\Http\Controllers\Api\V1\AuditFindingController;
use App\Http\Controllers\Api\V1\AuditVulnerabilityController;
use App\Http\Resources\DependencyResource;
use App\Http\Resources\FindingResource;
use App\Http\Resources\MetricResource;
use App\Http\Resources\VulnerabilityDetailResource;
use App\Models\AuditScan;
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

    public function __construct(private readonly AuditReportSummary $summary) {}

    /**
     * @throws HttpException 409 audit belum selesai atau gagal
     */
    public function download(Request $request, AuditScan $audit): StreamedResponse
    {
        $report = $this->summary->build($request, $audit);

        $sastRows = AuditReportSummary::hasResults($audit->sast_status);
        $scaRows = AuditReportSummary::hasResults($audit->sca_status);

        $report['sast'] += [
            'findings' => $sastRows ? fn () => $this->list(
                $audit->findings()->orderByRaw(AuditFindingController::SEVERITY_ORDER)->orderBy('file_path')->orderBy('line_start')->orderBy('id'),
                fn ($row) => (new FindingResource($row))->resolve($request),
            ) : null,
            'metrics' => $sastRows ? fn () => $this->list(
                $audit->codeMetrics()->orderBy('scope')->orderBy('file_path')->orderBy('line_start')->orderBy('id'),
                fn ($row) => (new MetricResource($row))->resolve($request),
            ) : null,
        ];
        $report['sca'] += [
            'dependencies' => $scaRows ? fn () => $this->list(
                $audit->dependencies()->withCount('vulnerabilities')->orderBy('name')->orderBy('id'),
                fn ($row) => (new DependencyResource($row))->resolve($request),
            ) : null,
            'vulnerabilities' => $scaRows ? fn () => $this->list(
                $audit->vulnerabilities()->with('dependency')->orderByRaw(AuditVulnerabilityController::SEVERITY_ORDER)->orderBy('osv_id')->orderBy('id'),
                fn ($row) => (new VulnerabilityDetailResource($row))->resolve($request),
            ) : null,
        ];

        return response()->streamDownload(
            fn () => $this->write($report),
            "auditkode-{$audit->public_id}.json",
            ['Content-Type' => 'application/json'],
        );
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
