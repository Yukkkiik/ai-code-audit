<?php

namespace Tests\Feature\Ai;

use App\Enums\AuditStatus;
use App\Enums\OsvQueryStatus;
use App\Enums\StageStatus;
use App\Models\AuditScan;
use App\Models\Dependency;
use App\Models\ScanFinding;
use App\Models\Vulnerability;
use App\Services\Ai\Project\ProjectReportInput;
use App\Services\Ai\Project\ProjectReportSelector;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class ProjectReportSelectorTest extends TestCase
{
    use RefreshDatabase;

    public function test_stages_without_results_are_null(): void
    {
        $audit = AuditScan::factory()->create(['status' => AuditStatus::Partial, 'sast_status' => StageStatus::Failed, 'sca_status' => StageStatus::Completed]);

        $input = $this->select($audit);

        $this->assertNull($input->sast);
        $this->assertNotNull($input->sca);
        $this->assertSame(0, $input->sca['advisories_total']);
    }

    public function test_findings_are_capped_ordered_by_severity_and_counted_in_full(): void
    {
        config(['audit.ai.project.max_findings' => 3]);
        $audit = $this->audit();
        foreach (['low', 'info', 'critical', 'high', 'medium', 'high'] as $severity) {
            ScanFinding::factory()->create(['audit_scan_id' => $audit->id, 'severity' => $severity, 'rule_id' => 'rule-'.$severity]);
        }

        $sast = $this->select($audit)->sast;

        $this->assertSame(6, $sast['total']);
        $this->assertSame(['critical', 'high', 'high'], array_column($sast['findings'], 'severity'));
        $this->assertSame(['critical' => 1, 'high' => 2, 'medium' => 1, 'low' => 1, 'info' => 1], $sast['by_severity']);
        $this->assertSame(['rule-high', 2], [$sast['top_rules'][0]['rule_id'], $sast['top_rules'][0]['count']]);
    }

    public function test_advisories_are_unique_by_osv_id_not_by_row(): void
    {
        $audit = $this->audit();
        // GHSA-shared mengenai tiga paket (3 baris), GHSA-solo satu paket: 2 advisori unik, 4 baris.
        foreach (['a', 'b', 'c'] as $name) {
            $this->vulnerability($audit, $name, 'GHSA-shared', 'high');
        }
        $this->vulnerability($audit, 'd', 'GHSA-solo', 'critical');

        $sca = $this->select($audit)->sca;

        $this->assertSame(2, $sca['advisories_total']);
        $this->assertSame(4, $sca['vulnerability_rows_total']);
        $this->assertSame(['GHSA-solo', 'GHSA-shared'], array_column($sca['advisories'], 'osv_id'));
        $this->assertSame(['critical' => 1, 'high' => 1, 'medium' => 0, 'low' => 0, 'unknown' => 0], $sca['by_severity']);
        $this->assertSame(3, $sca['advisories'][1]['packages_total']);
        $this->assertCount(3, $sca['advisories'][1]['packages']);
    }

    public function test_advisories_and_packages_are_capped_and_the_total_stays_honest(): void
    {
        config(['audit.ai.project.max_advisories' => 2, 'audit.ai.project.max_packages_per_advisory' => 2]);
        $audit = $this->audit();
        foreach (['a', 'b', 'c'] as $name) {
            $this->vulnerability($audit, $name, 'GHSA-wide', 'high');
        }
        $this->vulnerability($audit, 'd', 'GHSA-2', 'medium');
        $this->vulnerability($audit, 'e', 'GHSA-3', 'low');

        $sca = $this->select($audit)->sca;

        $this->assertSame(3, $sca['advisories_total']);
        $this->assertSame(['GHSA-wide', 'GHSA-2'], array_column($sca['advisories'], 'osv_id'));
        $this->assertSame(3, $sca['advisories'][0]['packages_total']);
        $this->assertCount(2, $sca['advisories'][0]['packages']);
    }

    public function test_fix_version_only_when_fix_available_for_that_package(): void
    {
        $audit = $this->audit();
        $this->vulnerability($audit, 'fixable', 'GHSA-fix', 'high', fixed: '2.0.0');
        $this->vulnerability($audit, 'nofix', 'GHSA-nofix', 'high', fixed: null);

        $advisories = collect($this->select($audit)->sca['advisories'])->keyBy('osv_id');

        $this->assertSame('2.0.0', $advisories['GHSA-fix']['packages'][0]['fix_version']);
        $this->assertNull($advisories['GHSA-nofix']['packages'][0]['fix_version']);
    }

    public function test_budget_drops_snippets_then_items_and_coverage_reflects_what_is_included(): void
    {
        $audit = $this->audit();
        foreach (range(1, 20) as $i) {
            ScanFinding::factory()->create(['audit_scan_id' => $audit->id, 'code_snippet' => str_repeat('x', 500).$i]);
        }

        config(['audit.ai.project.max_total_chars' => 100000]);
        $this->assertCount(20, $this->select($audit)->sast['findings']);

        config(['audit.ai.project.max_total_chars' => 3000]);
        $small = $this->select($audit)->sast;
        $this->assertLessThan(20, count($small['findings']));
        $this->assertGreaterThan(0, count($small['findings']));
        $this->assertSame(20, $small['total']);
        $this->assertLessThanOrEqual(3000, strlen(json_encode($this->select($audit)->promptData())));
    }

    public function test_text_is_cleaned_and_snippets_truncated(): void
    {
        config(['audit.ai.project.max_snippet_chars' => 20]);
        $audit = $this->audit();
        ScanFinding::factory()->create(['audit_scan_id' => $audit->id, 'code_snippet' => "a\x00b".str_repeat('z', 100)]);

        $snippet = $this->select($audit)->sast['findings'][0]['code_snippet'];

        $this->assertStringNotContainsString("\x00", $snippet);
        $this->assertStringEndsWith('…[truncated]', $snippet);
    }

    private function select(AuditScan $audit): ProjectReportInput
    {
        return app(ProjectReportSelector::class)->select($audit);
    }

    private function audit(): AuditScan
    {
        return AuditScan::factory()->create(['status' => AuditStatus::Completed, 'sast_status' => StageStatus::Completed, 'sca_status' => StageStatus::Completed]);
    }

    private function vulnerability(AuditScan $audit, string $package, string $osvId, string $severity, ?string $fixed = '2.0.0'): Vulnerability
    {
        $dependency = Dependency::factory()->create(['audit_scan_id' => $audit->id, 'name' => $package, 'version' => '1.0.0', 'osv_status' => OsvQueryStatus::Queried]);
        $events = $fixed === null ? [['introduced' => '0']] : [['introduced' => '0'], ['fixed' => $fixed]];

        return Vulnerability::factory()->create([
            'dependency_id' => $dependency->id, 'osv_id' => $osvId, 'severity_label' => $severity,
            'affected_ranges' => [['type' => 'SEMVER', 'events' => $events]], 'affected_versions' => [],
        ]);
    }
}
