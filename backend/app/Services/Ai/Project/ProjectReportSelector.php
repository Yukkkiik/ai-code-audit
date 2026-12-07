<?php

namespace App\Services\Ai\Project;

use App\Enums\FixMatchStatus;
use App\Enums\StageStatus;
use App\Models\AuditScan;
use App\Models\ScanFinding;
use App\Models\Vulnerability;
use App\Services\Sca\CombinedFixResolver;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;

/**
 * Memilih isi prompt rekomendasi project (A-51): sampai N temuan SAST teratas (dengan cuplikan kode) dan sampai N
 * advisori UNIK (per `osv_id`, bukan per baris pasangan paket-advisori) teratas menurut keparahan. Seluruh
 * temuan dan advisori tetap dihitung di jumlah dan keparahan. Versi perbaikan hanya dari `combined_fix`
 * berstatus `fix_available` per paket (A-37). `details` dan `reference_urls` tidak dikirim.
 */
class ProjectReportSelector
{
    private const FINDING_SEVERITIES = ['critical', 'high', 'medium', 'low', 'info'];

    /** Urutan FIELD() di SQL: 1..5; 0 = tidak dikenal. */
    private const ADVISORY_SEVERITIES = ['critical', 'high', 'unknown', 'medium', 'low'];

    public function __construct(private readonly CombinedFixResolver $fixResolver) {}

    public function select(AuditScan $audit): ProjectReportInput
    {
        $config = config('audit.ai.project');

        return (new ProjectReportInput(
            sast: $this->hasResults($audit->sast_status) ? $this->sast($audit, $config) : null,
            sca: $this->hasResults($audit->sca_status) ? $this->sca($audit, $config) : null,
        ))->withinBudget((int) $config['max_total_chars']);
    }

    private function hasResults(StageStatus $status): bool
    {
        return in_array($status, [StageStatus::Completed, StageStatus::Partial], true);
    }

    /**
     * @param  array<string, int>  $config
     * @return array{total: int, by_severity: array<string, int>, top_rules: list<array{rule_id: string, count: int}>, findings: list<array<string, mixed>>}
     */
    private function sast(AuditScan $audit, array $config): array
    {
        $counts = DB::table('scan_findings')->where('audit_scan_id', $audit->id)
            ->selectRaw('severity, COUNT(*) AS n')->groupBy('severity')->pluck('n', 'severity');

        $bySeverity = [];
        foreach (self::FINDING_SEVERITIES as $severity) {
            $bySeverity[$severity] = (int) ($counts[$severity] ?? 0);
        }

        $topRules = DB::table('scan_findings')->where('audit_scan_id', $audit->id)
            ->selectRaw('rule_id, COUNT(*) AS n')->groupBy('rule_id')->orderByDesc('n')->orderBy('rule_id')
            ->limit((int) $config['max_top_rules'])->get()
            ->map(fn ($row) => ['rule_id' => PromptText::clean($row->rule_id, 255), 'count' => (int) $row->n])->all();

        $order = "'".implode("','", self::FINDING_SEVERITIES)."'";
        $snippetMax = (int) $config['max_snippet_chars'];
        $messageMax = (int) config('audit.ai.prompt.max_message_chars');

        $findings = ScanFinding::query()->where('audit_scan_id', $audit->id)
            ->orderByRaw("FIELD(severity, {$order})")->orderBy('id')->limit((int) $config['max_findings'])->get()
            ->map(fn (ScanFinding $f) => [
                'id' => $f->id,
                'tool' => $f->tool->value,
                'rule_id' => PromptText::clean($f->rule_id, 255),
                'severity' => $f->severity->value,
                'file_path' => PromptText::clean($f->file_path, 1024),
                'line_start' => $f->line_start,
                'message' => PromptText::clean($f->message, $messageMax),
                'code_snippet' => $f->code_snippet === null ? null : PromptText::clean($f->code_snippet, $snippetMax),
            ])->all();

        return ['total' => array_sum($bySeverity), 'by_severity' => $bySeverity, 'top_rules' => $topRules, 'findings' => $findings];
    }

    /**
     * @param  array<string, int>  $config
     * @return array{advisories_total: int, vulnerability_rows_total: int, by_severity: array<string, int>, advisories: list<array<string, mixed>>}
     */
    private function sca(AuditScan $audit, array $config): array
    {
        $order = "'".implode("','", self::ADVISORY_SEVERITIES)."'";

        // Satu baris per advisori unik; keparahan terparah bila baris-barisnya berbeda.
        $groups = DB::table('vulnerabilities')->where('audit_scan_id', $audit->id)
            ->selectRaw("osv_id, MIN(FIELD(COALESCE(severity_label, 'unknown'), {$order})) AS rank_no, COUNT(*) AS n")
            ->groupBy('osv_id')->orderBy('rank_no')->orderBy('osv_id')->get();

        // Urutan tampil (unknown terakhir) berbeda dari urutan prioritas FIELD().
        $bySeverity = array_fill_keys(['critical', 'high', 'medium', 'low', 'unknown'], 0);
        foreach ($groups as $group) {
            $bySeverity[$this->severityOf((int) $group->rank_no)]++;
        }

        $chosen = $groups->take((int) $config['max_advisories']);
        $rows = Vulnerability::query()->with('dependency')->where('audit_scan_id', $audit->id)
            ->whereIn('osv_id', $chosen->pluck('osv_id'))->orderBy('id')->get()->groupBy('osv_id');

        $summaryMax = (int) config('audit.ai.prompt.max_summary_chars');
        $packageMax = (int) $config['max_packages_per_advisory'];
        $fixes = [];

        $advisories = $chosen->map(function ($group) use ($rows, $summaryMax, $packageMax, &$fixes) {
            /** @var Collection<int, Vulnerability> $items */
            $items = $rows[$group->osv_id];
            $packages = $items->unique('dependency_id')->values();
            $summary = $items->pluck('summary')->first(fn ($s) => $s !== null && $s !== '');

            return [
                'osv_id' => PromptText::clean($group->osv_id, 100),
                'severity' => $this->severityOf((int) $group->rank_no),
                'summary' => $summary === null ? null : PromptText::clean($summary, $summaryMax),
                'packages_total' => $packages->count(),
                'packages' => $packages->take($packageMax)->map(function (Vulnerability $v) use (&$fixes) {
                    // combined_fix dihitung per paket (A-37): sekali per dependency.
                    $fix = $fixes[$v->dependency_id] ??= $this->fixResolver->resolve($v);

                    return [
                        'name' => PromptText::clean($v->dependency->name, 214),
                        'installed_version' => PromptText::clean((string) $v->dependency->version, 100),
                        'fix_version' => $fix->status === FixMatchStatus::FixAvailable && $fix->fixedVersion !== null
                            ? PromptText::clean($fix->fixedVersion, 100) : null,
                    ];
                })->all(),
            ];
        })->values()->all();

        return [
            'advisories_total' => $groups->count(),
            'vulnerability_rows_total' => (int) $groups->sum('n'),
            'by_severity' => $bySeverity,
            'advisories' => $advisories,
        ];
    }

    private function severityOf(int $rank): string
    {
        return self::ADVISORY_SEVERITIES[$rank - 1] ?? 'unknown';
    }
}
