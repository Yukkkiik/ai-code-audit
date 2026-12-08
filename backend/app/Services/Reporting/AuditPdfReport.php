<?php

namespace App\Services\Reporting;

use App\Enums\MetricScope;
use App\Http\Controllers\Api\V1\AuditFindingController;
use App\Http\Controllers\Api\V1\AuditVulnerabilityController;
use App\Http\Resources\FindingResource;
use App\Http\Resources\MetricResource;
use App\Models\AuditScan;
use Barryvdh\DomPDF\PDF;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Symfony\Component\HttpKernel\Exception\HttpException;

/**
 * Laporan PDF satu audit (API_CONTRACT.md §2.5, A-53): ringkasan yang terbaca manusia dengan bagian SAST dan SCA
 * terpisah dan satu rekomendasi AI yang sudah tersimpan. Data lengkap ada di report.json; di sini setiap daftar
 * dibatasi MAX_ROWS dengan catatan eksplisit, teks panjang advisori (`details`, `reference_urls`) tidak ikut, dan
 * versi perbaikan hanya dapat muncul di teks rekomendasi AI.
 *
 * Teks dari repositori, OSV, dan AI adalah data tidak tepercaya: hanya ditulis lewat `{{ }}` Blade, dan renderer
 * tidak boleh mengambil sumber jarak jauh, membaca berkas lokal, atau menjalankan PHP/JavaScript.
 */
class AuditPdfReport
{
    // Memori render dompdf naik ±0,6 MB per baris tabel: 100 baris per daftar ±+66 MB, muat di memory_limit 128M (500 baris ±+356 MB).
    public const MAX_ROWS = 100;

    private const TOP_FUNCTIONS = 20;

    // Di luar rentang ini font DejaVu tidak punya glyph (CJK, Thai, emoji) atau dompdf salah mengurutkannya (Arab, Ibrani).
    private const UNRELIABLE_TEXT = '/[^\x{0000}-\x{024F}\x{2000}-\x{22FF}\p{Latin}\p{Greek}\p{Cyrillic}\p{Inherited}]/u';

    private const TEXT_NOTE = '<div class="notice">Sebagian karakter di laporan ini mungkin tidak tampil atau urutannya salah (mis. CJK, Thai, Arab, Ibrani, emoji). Teks asli ada di report.json.</div>';

    public function __construct(private readonly AuditReportSummary $summary) {}

    /**
     * @throws HttpException 409 audit belum selesai atau gagal
     */
    public function download(Request $request, AuditScan $audit): Response
    {
        $pdf = $this->renderer()->loadHTML($this->html($request, $audit))->setPaper('a4');

        return response($pdf->output(), 200, [
            'Content-Type' => 'application/pdf',
            'Content-Disposition' => "attachment; filename=auditkode-{$audit->public_id}.pdf",
        ]);
    }

    /**
     * @throws HttpException 409 audit belum selesai atau gagal
     */
    public function html(Request $request, AuditScan $audit): string
    {
        $summary = $this->summary->build($request, $audit);
        $sastRows = AuditReportSummary::hasResults($audit->sast_status);
        $scaRows = AuditReportSummary::hasResults($audit->sca_status);

        $html = view('reports.audit', [
            ...$summary,
            'maxRows' => self::MAX_ROWS,
            'findings' => $sastRows ? $this->findings($request, $audit) : null,
            'metrics' => $sastRows ? $this->metrics($request, $audit) : null,
            'dependencies' => $scaRows ? $this->dependencies($audit) : null,
            'vulnerabilities' => $scaRows ? $this->vulnerabilities($audit) : null,
        ])->render();

        // Penanda tidak dapat dipalsukan data: `<` dari repo/OSV/AI selalu di-escape Blade.
        return str_replace('<!--text-note-->', preg_match(self::UNRELIABLE_TEXT, $html) ? self::TEXT_NOTE : '', $html);
    }

    /**
     * Renderer dengan opsi aman: tanpa sumber jarak jauh, PHP, atau JavaScript; hanya `data://`, dan berkas lokal
     * dibatasi ke folder template (tidak ada aset di sana).
     */
    public function renderer(): PDF
    {
        return app('dompdf.wrapper')->setOption([
            'isRemoteEnabled' => false,
            'isPhpEnabled' => false,
            'isJavascriptEnabled' => false,
            'allowedProtocols' => ['data://' => ['rules' => []]],
            'chroot' => resource_path('views/reports'),
            'defaultFont' => 'DejaVu Sans',
            // Hanya glyph yang dipakai yang ditanam: berkas ±15 KB alih-alih ±1 MB, dan memori render lebih kecil.
            'isFontSubsettingEnabled' => true,
        ]);
    }

    /**
     * @return array{rows: list<array<string, mixed>>, total: int}
     */
    private function findings(Request $request, AuditScan $audit): array
    {
        $rows = $audit->findings()
            ->orderByRaw(AuditFindingController::SEVERITY_ORDER)->orderBy('file_path')->orderBy('line_start')->orderBy('id')
            ->limit(self::MAX_ROWS)
            ->get()
            ->map(fn ($row) => (new FindingResource($row))->resolve($request))
            ->all();

        return ['rows' => $rows, 'total' => $audit->findings()->count()];
    }

    /**
     * Ringkasan metrik: rata-rata per file (null bila tidak ada nilai, bukan 0) dan fungsi berkompleksitas tertinggi.
     *
     * @return array<string, mixed>
     */
    private function metrics(Request $request, AuditScan $audit): array
    {
        $files = $audit->codeMetrics()->where('scope', MetricScope::File)->toBase()
            ->selectRaw('count(*) as total, avg(maintainability_index) as mi, avg(cyclomatic_complexity) as cc')
            ->first();

        $top = $audit->codeMetrics()->where('scope', MetricScope::Function)
            ->orderByDesc('cyclomatic_complexity')->orderBy('file_path')->orderBy('line_start')->orderBy('id')
            ->limit(self::TOP_FUNCTIONS)
            ->get()
            ->map(fn ($row) => (new MetricResource($row))->resolve($request))
            ->all();

        return [
            'files' => (int) $files->total,
            'avg_mi' => $files->mi === null ? null : number_format((float) $files->mi, 2, '.', ''),
            'avg_cc' => $files->cc === null ? null : number_format((float) $files->cc, 2, '.', ''),
            'top_functions' => $top,
        ];
    }

    /**
     * Hanya dependensi yang punya advisori; daftar lengkap ada di report.json.
     *
     * @return array{rows: list<array<string, mixed>>, total: int}
     */
    private function dependencies(AuditScan $audit): array
    {
        $rows = $audit->dependencies()->has('vulnerabilities')->withCount('vulnerabilities')
            ->orderBy('name')->orderBy('id')
            ->limit(self::MAX_ROWS)
            ->get(['id', 'name', 'version', 'scope', 'relation'])
            ->map(fn ($row) => [
                'name' => $row->name,
                'version' => $row->version,
                'scope' => $row->scope->value,
                'relation' => $row->relation->value,
                'vulnerabilities_count' => (int) $row->vulnerabilities_count,
            ])
            ->all();

        return ['rows' => $rows, 'total' => $audit->dependencies()->has('vulnerabilities')->count()];
    }

    /**
     * Satu baris = pasangan (dependency, advisori). Tanpa `details`, vektor, referensi, maupun kolom versi perbaikan.
     *
     * @return array{rows: list<array<string, mixed>>, total: int}
     */
    private function vulnerabilities(AuditScan $audit): array
    {
        $rows = $audit->vulnerabilities()
            ->select(['id', 'dependency_id', 'osv_id', 'aliases', 'summary', 'severity_label'])
            ->with('dependency:id,name,version')
            ->orderByRaw(AuditVulnerabilityController::SEVERITY_ORDER)->orderBy('osv_id')->orderBy('id')
            ->limit(self::MAX_ROWS)
            ->get()
            ->map(fn ($row) => [
                'osv_id' => $row->osv_id,
                'aliases' => $row->aliases ?? [],
                'summary' => $row->summary,
                'severity' => $row->severity_label?->value ?? 'unknown',
                'detail_available' => $row->severity_label !== null,
                'package' => $row->dependency->name.'@'.($row->dependency->version ?? 'versi tidak diketahui'),
            ])
            ->all();

        return ['rows' => $rows, 'total' => $audit->vulnerabilities()->count()];
    }
}
