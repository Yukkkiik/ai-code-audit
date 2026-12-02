<?php

namespace Tests\Feature\Sca;

use App\Enums\VulnerabilitySeverity;
use App\Models\Dependency;
use App\Models\Vulnerability;
use App\Services\Sca\CombinedFixResolver;
use App\Services\Sca\FixMatch;
use App\Services\Sca\OsvVulnerabilityParser;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Tests\Support\BuildsScaResults;
use Tests\TestCase;

/**
 * Versi perbaikan gabungan dari baris yang tersimpan. Sejak 9.7 (A-47) hasilnya hanya data acuan prompt AI dan
 * validator, tidak dikirim di respons SCA; test ini dipindah dari test endpoint detail kerentanan.
 */
class CombinedFixResolverTest extends TestCase
{
    use BuildsScaResults, RefreshDatabase;

    /**
     * @return list<array{type: string, events: list<array<string, string>>}>
     */
    private function below(string $fixed, string $introduced = '0'): array
    {
        return [['type' => 'SEMVER', 'events' => [['introduced' => $introduced], ['fixed' => $fixed]]]];
    }

    private function resolve(Vulnerability $vulnerability): FixMatch
    {
        return $this->app->make(CombinedFixResolver::class)->resolve($vulnerability->fresh('dependency'));
    }

    /**
     * @return array{string, ?string, ?string, ?string}
     */
    private function summary(FixMatch $fix): array
    {
        return [$fix->status->value, $fix->fixedVersion, $fix->versionChange?->value, $fix->reason?->value];
    }

    /**
     * Baris mentah (melewati Eloquent) dengan nilai kolom persis seperti ditulis.
     */
    private function rawRow(Dependency $dependency, ?string $ranges, ?string $versions, string $osvId = 'GHSA-raw-0000-0001'): Vulnerability
    {
        $id = DB::table('vulnerabilities')->insertGetId([
            'audit_scan_id' => $dependency->audit_scan_id, 'dependency_id' => $dependency->id, 'osv_id' => $osvId,
            'affected_ranges' => $ranges, 'affected_versions' => $versions, 'created_at' => now(), 'updated_at' => now(),
        ]);

        return Vulnerability::query()->findOrFail($id);
    }

    /**
     * Banyak sibling sekaligus lewat insert massal (factory per baris terlalu lambat untuk 200 baris).
     */
    private function siblings(Dependency $dependency, int $count, string $prefix = 'GHSA-bulk'): void
    {
        $now = now();
        $rows = [];

        for ($i = 0; $i < $count; $i++) {
            $rows[] = [
                'audit_scan_id' => $dependency->audit_scan_id, 'dependency_id' => $dependency->id, 'osv_id' => sprintf('%s-%04d', $prefix, $i),
                'affected_ranges' => json_encode($this->below('2.0.0')), 'affected_versions' => '[]', 'created_at' => $now, 'updated_at' => $now,
            ];
        }

        foreach (array_chunk($rows, 50) as $chunk) {
            DB::table('vulnerabilities')->insert($chunk);
        }
    }

    public function test_a_row_stored_from_the_real_fixture_gets_the_fix_of_its_own_branch(): void
    {
        [$audit] = $this->guestAudit();
        $detail = OsvVulnerabilityParser::parse(json_decode(file_get_contents(__DIR__.'/../../Fixtures/Sca/osv-detail-body-parser.json'), true), 'GHSA-27r3-jxmh-p828');
        $affected = $detail->affectedFor('body-parser');
        $row = $this->vulnerability($this->dependency($audit, ['name' => 'body-parser', 'version' => '2.2.2']), [
            'osv_id' => 'GHSA-27r3-jxmh-p828', 'severity_label' => VulnerabilitySeverity::High,
            'affected_ranges' => $affected['ranges'], 'affected_versions' => $affected['versions'], 'fixed_versions' => $affected['fixed'],
        ]);

        $fix = $this->resolve($row);

        // OSV mencantumkan 1.20.9 dan 2.4.0; hanya cabang versi terpasang yang berlaku.
        $this->assertSame(['fix_available', '2.4.0', 'minor', null], $this->summary($fix));
        $this->assertSame('2.2.2', $fix->installedVersion);
    }

    public function test_two_advisories_on_one_dependency_share_one_result_that_skips_a_candidate_still_affected(): void
    {
        [$audit] = $this->guestAudit();
        $dependency = $this->dependency($audit, ['name' => 'body-parser', 'version' => '2.2.2']);
        $a = $this->vulnerability($dependency, ['osv_id' => 'GHSA-aaaa-0000-0001', 'affected_ranges' => $this->below('2.4.0')]);
        $b = $this->vulnerability($dependency, ['osv_id' => 'GHSA-aaaa-0000-0002', 'affected_ranges' => $this->below('2.5.0', '2.0.0')]);

        // A sendiri memberi 2.4.0, tetapi 2.4.0 masih terdampak B.
        $this->assertSame(['fix_available', '2.5.0', 'minor', null], $this->summary($this->resolve($a)));
        $this->assertEquals($this->resolve($a), $this->resolve($b));
    }

    public function test_siblings_of_other_dependencies_and_other_audits_are_not_counted(): void
    {
        [$audit] = $this->guestAudit();
        $row = $this->vulnerability($this->dependency($audit, ['name' => 'pkg', 'version' => '1.0.0']), ['affected_ranges' => $this->below('2.0.0')]);

        // Baris tanpa detail pada dependency lain di audit yang sama dan pada dependency bernama sama di audit lain.
        $this->minimalVulnerability($this->dependency($audit, ['name' => 'other', 'version' => '1.0.0']), 'GHSA-other-0000-0001');
        [$otherAudit] = $this->guestAudit();
        $this->minimalVulnerability($this->dependency($otherAudit, ['name' => 'pkg', 'version' => '1.0.0']), 'GHSA-other-0000-0002');

        $this->assertSame(['fix_available', '2.0.0', 'major', null], $this->summary($this->resolve($row)));
    }

    public function test_a_sibling_without_detail_makes_the_result_undetermined(): void
    {
        [$audit] = $this->guestAudit();
        $dependency = $this->dependency($audit, ['version' => '1.0.0']);
        $row = $this->vulnerability($dependency, ['affected_ranges' => $this->below('2.0.0')]);
        $this->minimalVulnerability($dependency, 'GHSA-minimal-0000-0009');

        $this->assertSame(['undetermined', null, null, 'detail_unavailable'], $this->summary($this->resolve($row)));
    }

    public function test_a_sibling_that_misses_the_installed_version_makes_the_result_undetermined(): void
    {
        [$audit] = $this->guestAudit();
        $dependency = $this->dependency($audit, ['version' => '2.2.2']);
        $row = $this->vulnerability($dependency, ['affected_ranges' => $this->below('2.4.0')]);
        $this->vulnerability($dependency, ['affected_ranges' => $this->below('2.5.0', '2.3.0')]);

        $this->assertSame(['undetermined', null, null, 'not_in_listed_ranges'], $this->summary($this->resolve($row)));
    }

    public function test_unreadable_stored_ranges_are_unevaluable_not_a_crash(): void
    {
        foreach (['"text"', '5', '[[[[[[[[[1]]]]]]]]]'] as $payload) {
            [$audit] = $this->guestAudit();
            $dependency = $this->dependency($audit, ['version' => '1.0.0']);
            $row = $this->vulnerability($dependency, ['affected_ranges' => $this->below('2.0.0')]);
            $this->rawRow($dependency, $payload, '[]');

            $this->assertSame(['undetermined', null, null, 'unevaluable_range'], $this->summary($this->resolve($row)), $payload);
        }
    }

    public function test_two_hundred_advisories_are_processed_and_two_hundred_and_one_are_refused(): void
    {
        [$audit] = $this->guestAudit();
        $dependency = $this->dependency($audit, ['version' => '1.0.0']);
        $row = $this->vulnerability($dependency, ['affected_ranges' => $this->below('2.0.0')]);
        $this->siblings($dependency, 199);

        $this->assertSame(200, Vulnerability::query()->where('dependency_id', $dependency->id)->count());
        $this->assertSame(['fix_available', '2.0.0', 'major', null], $this->summary($this->resolve($row)));

        $this->siblings($dependency, 1, 'GHSA-last');

        $this->assertSame(['undetermined', null, null, 'unevaluable_range'], $this->summary($this->resolve($row)));
    }

    public function test_one_query_regardless_of_the_number_of_siblings(): void
    {
        [$audit] = $this->guestAudit();
        $dependency = $this->dependency($audit, ['version' => '1.0.0']);
        $row = $this->vulnerability($dependency, ['affected_ranges' => $this->below('2.0.0')])->fresh('dependency');
        $resolver = $this->app->make(CombinedFixResolver::class);

        $queries = function () use ($resolver, $row): array {
            DB::flushQueryLog();
            DB::enableQueryLog();
            $resolver->resolve($row);

            return array_column(DB::getQueryLog(), 'query');
        };

        $few = $queries();
        $this->siblings($dependency, 30);
        $many = $queries();

        $this->assertCount(1, $few);
        $this->assertCount(1, $many);
        $this->assertStringContainsString('`affected_versions`', $many[0]);
    }

    public function test_explicit_versions_without_ranges_give_no_recorded_fix(): void
    {
        [$audit] = $this->guestAudit();
        $row = $this->vulnerability($this->dependency($audit, ['version' => '1.0.0']), ['affected_ranges' => [], 'affected_versions' => ['1.0.0', '1.0.1']]);

        $this->assertSame(['no_fix_recorded', null, null, null], $this->summary($this->resolve($row)));
    }

    public function test_null_affected_versions_is_unknown_and_blocks_the_result(): void
    {
        [$audit] = $this->guestAudit();
        $row = $this->vulnerability($this->dependency($audit, ['version' => '1.0.0']), ['affected_ranges' => $this->below('2.0.0'), 'affected_versions' => null]);

        // Ranges baik, tetapi daftar versions tidak diketahui: tidak boleh dianggap kosong.
        $this->assertSame(['undetermined', null, null, 'unevaluable_range'], $this->summary($this->resolve($row)));
    }

    public function test_unreadable_stored_versions_are_unknown_not_empty(): void
    {
        foreach (['"text"', '{"a":"1.0.0"}', '5', 'null'] as $payload) {
            [$audit] = $this->guestAudit();
            $row = $this->rawRow($this->dependency($audit, ['version' => '1.0.0']), json_encode($this->below('2.0.0')), $payload);

            $this->assertSame(['undetermined', null, null, 'unevaluable_range'], $this->summary($this->resolve($row)), $payload);
        }
    }

    public function test_versions_of_sibling_advisories_count_but_other_dependencies_and_audits_do_not(): void
    {
        [$audit] = $this->guestAudit();
        $dependency = $this->dependency($audit, ['name' => 'pkg', 'version' => '1.0.0']);
        $a = $this->vulnerability($dependency, ['osv_id' => 'GHSA-aaaa-0000-0001', 'affected_ranges' => $this->below('2.4.0')]);
        $this->vulnerability($dependency, ['osv_id' => 'GHSA-aaaa-0000-0002', 'affected_ranges' => $this->below('2.0.0'), 'affected_versions' => ['2.4.0']]);

        // 2.4.0 tertulis terdampak di B, 2.0.0 masih di range A.
        $this->assertSame(['no_fix_recorded', null, null, null], $this->summary($this->resolve($a)));

        $this->vulnerability($this->dependency($audit, ['name' => 'other', 'version' => '1.0.0']), ['affected_ranges' => $this->below('2.0.0'), 'affected_versions' => null]);
        [$otherAudit] = $this->guestAudit();
        $this->vulnerability($this->dependency($otherAudit, ['name' => 'pkg', 'version' => '1.0.0']), ['affected_ranges' => $this->below('2.0.0'), 'affected_versions' => null]);

        $this->assertSame(['no_fix_recorded', null, null, null], $this->summary($this->resolve($a)));
    }

    public function test_a_sibling_with_unknown_versions_blocks_the_result(): void
    {
        [$audit] = $this->guestAudit();
        $dependency = $this->dependency($audit, ['version' => '1.0.0']);
        $row = $this->vulnerability($dependency, ['affected_ranges' => $this->below('2.0.0')]);
        $this->vulnerability($dependency, ['affected_ranges' => $this->below('3.0.0'), 'affected_versions' => null]);

        $this->assertSame(['undetermined', null, null, 'unevaluable_range'], $this->summary($this->resolve($row)));
    }

    public function test_markup_in_stored_versions_never_matches(): void
    {
        [$audit] = $this->guestAudit();
        $row = $this->vulnerability($this->dependency($audit, ['version' => '1.0.0']), [
            'affected_ranges' => $this->below('2.0.0'), 'affected_versions' => ['<script>alert(1)</script>', '2.0.0-<b>x</b>'],
        ]);

        $this->assertSame(['fix_available', '2.0.0', 'major', null], $this->summary($this->resolve($row)));
    }
}
