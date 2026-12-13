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
use RuntimeException;
use Symfony\Component\HttpFoundation\StreamedResponse;
use Symfony\Component\HttpKernel\Exception\HttpException;

/**
 * Laporan JSON satu audit (API_CONTRACT.md §2.5, A-47e, A-51c): identitas audit, SAST, SCA, dan rekomendasi AI
 * yang SUDAH tersimpan (tidak pernah memanggil LLM atau memakai kuota). Versi perbaikan hanya dapat muncul di
 * dalam teks rekomendasi AI; kolom perbaikan SCA tidak diekspor.
 *
 * Baris hasil dibaca per potongan dan ditulis satu per satu ke `php://temp` (pindah ke disk bila besar), supaya
 * laporan repo besar tidak dimuat utuh ke memori. Berkas baru dikirim setelah lengkap: kegagalan apa pun tetap
 * menjadi error JSON biasa, tidak pernah 200 dengan laporan terpotong.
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
        // Varian tamu: teks advisori panjang dan tautannya dapat memuat versi perbaikan (A-47c, A-62).
        $hidden = AuditReportSummary::isGuestVariant($audit) ? ['details', 'reference_urls'] : [];

        $report['sast'] += [
            'findings' => $sastRows ? fn ($out) => $this->list(
                $out,
                $audit->findings()->orderByRaw(AuditFindingController::SEVERITY_ORDER)->orderBy('file_path')->orderBy('line_start')->orderBy('id'),
                fn ($row) => (new FindingResource($row))->resolve($request),
            ) : null,
            'metrics' => $sastRows ? fn ($out) => $this->list(
                $out,
                $audit->codeMetrics()->orderBy('scope')->orderBy('file_path')->orderBy('line_start')->orderBy('id'),
                fn ($row) => (new MetricResource($row))->resolve($request),
            ) : null,
        ];
        $report['sca'] += [
            'dependencies' => $scaRows ? fn ($out) => $this->list(
                $out,
                $audit->dependencies()->withCount('vulnerabilities')->orderBy('name')->orderBy('id'),
                fn ($row) => (new DependencyResource($row))->resolve($request),
            ) : null,
            'vulnerabilities' => $scaRows ? fn ($out) => $this->list(
                $out,
                $audit->vulnerabilities()->with('dependency')->orderByRaw(AuditVulnerabilityController::SEVERITY_ORDER)->orderBy('osv_id')->orderBy('id'),
                fn ($row) => array_diff_key((new VulnerabilityDetailResource($row))->resolve($request), array_flip($hidden)),
            ) : null,
        ];

        $out = fopen('php://temp', 'w+b');
        $this->write($out, $report);
        $size = ftell($out);

        return response()->streamDownload(
            function () use ($out): void {
                rewind($out);
                fpassthru($out);
                fclose($out);
            },
            "auditkode-{$audit->public_id}.json",
            ['Content-Type' => 'application/json', 'Content-Length' => $size],
        );
    }

    /**
     * Menulis objek JSON; nilai Closure menulis isinya sendiri (daftar yang di-stream).
     *
     * @param  resource  $out
     * @param  array<string, mixed>  $fields
     */
    private function write($out, array $fields): void
    {
        $this->put($out, '{');

        foreach (array_keys($fields) as $i => $key) {
            $this->put($out, ($i === 0 ? '' : ',').json_encode((string) $key, self::FLAGS).':');

            match (true) {
                $fields[$key] instanceof Closure => ($fields[$key])($out),
                is_array($fields[$key]) && ! array_is_list($fields[$key]) => $this->write($out, $fields[$key]),
                default => $this->put($out, json_encode($fields[$key], self::FLAGS)),
            };
        }

        $this->put($out, '}');
    }

    /**
     * @param  resource  $out
     * @param  Closure(Model): array<string, mixed>  $map
     */
    private function list($out, HasMany $query, Closure $map): void
    {
        $this->put($out, '[');
        $first = true;

        foreach ($query->lazy(self::CHUNK) as $row) {
            $this->put($out, ($first ? '' : ',').json_encode($map($row), self::FLAGS));
            $first = false;
        }

        $this->put($out, ']');
    }

    /**
     * Disk penuh tidak boleh menghasilkan laporan terpotong.
     *
     * @param  resource  $out
     */
    private function put($out, string $text): void
    {
        if (fwrite($out, $text) !== strlen($text)) {
            throw new RuntimeException('Gagal menulis laporan sementara.');
        }
    }
}
