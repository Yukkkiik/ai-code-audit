<?php

namespace Tests\Feature\Api\V1;

use App\Enums\AiStatus;
use App\Enums\AuditStatus;
use App\Enums\MetricScope;
use App\Enums\OsvQueryStatus;
use App\Enums\StageStatus;
use App\Models\AiUsageLog;
use App\Models\AuditAiReport;
use App\Models\AuditScan;
use App\Models\CodeMetric;
use App\Models\Dependency;
use App\Models\ScanFinding;
use App\Models\ScanToolRun;
use App\Models\User;
use App\Models\Vulnerability;
use App\Services\Ai\LlmClient;
use App\Services\Ai\LlmResponse;
use App\Services\Ai\RemediationPrompt;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Illuminate\Testing\TestResponse;
use LogicException;
use RuntimeException;
use Tests\TestCase;

class AuditJsonReportTest extends TestCase
{
    use RefreshDatabase;

    private User $user;

    protected function setUp(): void
    {
        parent::setUp();

        $this->user = User::factory()->create();

        // Ekspor tidak boleh memanggil LLM; klien palsu ini menggagalkan test bila dipanggil.
        $this->app->instance(LlmClient::class, new class implements LlmClient
        {
            public function complete(RemediationPrompt $prompt): LlmResponse
            {
                throw new LogicException('LLM tidak boleh dipanggil oleh ekspor laporan.');
            }
        });
    }

    public function test_owner_downloads_a_completed_audit_with_the_documented_shape(): void
    {
        $audit = $this->ownedAudit();
        $finding = $this->finding($audit);
        $vulnerability = $this->vulnerability($audit);
        CodeMetric::factory()->create(['audit_scan_id' => $audit->id, 'scope' => MetricScope::File, 'file_path' => 'src/a.js', 'halstead_volume' => 850.25]);
        ScanToolRun::factory()->create(['audit_scan_id' => $audit->id, 'tool' => 'semgrep', 'status' => 'completed', 'files_scanned' => 3, 'findings_count' => 1]);

        $response = $this->download($audit)->assertOk();
        $json = $this->report($response);

        $this->assertSame(['report', 'audit', 'sast', 'sca', 'ai_recommendation'], array_keys($json));
        $this->assertSame('auditkode-audit-report', $json['report']['format']);
        $this->assertSame(1, $json['report']['version']);
        $this->assertSame($audit->public_id, $json['audit']['id']);
        $this->assertSame('completed', $json['audit']['status']);

        $this->assertSame(['status', 'label', 'message', 'health_score', 'health_category', 'tools', 'note', 'findings', 'metrics'], array_keys($json['sast']));
        $this->assertSame('diperiksa', $json['sast']['label']);
        $this->assertSame([$finding->id], array_column($json['sast']['findings'], 'id'));
        $this->assertSame('eval(userInput);', $json['sast']['findings'][0]['code_snippet']);
        $this->assertSame('850.25', $json['sast']['metrics'][0]['halstead_volume']);
        $this->assertSame('semgrep', $json['sast']['tools'][0]['tool']);

        $this->assertSame(['status', 'label', 'message', 'coverage', 'note', 'dependencies', 'vulnerabilities'], array_keys($json['sca']));
        $this->assertSame('diperiksa', $json['sca']['label']);
        $this->assertSame('lodash', $json['sca']['dependencies'][0]['name']);
        $this->assertSame(1, $json['sca']['dependencies'][0]['vulnerabilities_count']);
        $this->assertSame($vulnerability->id, $json['sca']['vulnerabilities'][0]['id']);
        $this->assertSame('Detail advisori lengkap.', $json['sca']['vulnerabilities'][0]['details']);
        $this->assertSame(['https://example.test/advisory'], $json['sca']['vulnerabilities'][0]['reference_urls']);
        $this->assertSame('lodash', $json['sca']['vulnerabilities'][0]['dependency']['name']);
    }

    public function test_partial_audit_is_exported_and_the_failed_stage_is_written_explicitly(): void
    {
        $audit = $this->ownedAudit(['status' => AuditStatus::Partial, 'sast_status' => StageStatus::Failed, 'sast_error' => 'Semgrep dan ESLint gagal.', 'health_score' => null]);
        $this->vulnerability($audit);

        $json = $this->report($this->download($audit)->assertOk());

        $this->assertSame('failed', $json['sast']['status']);
        $this->assertSame('gagal diperiksa', $json['sast']['label']);
        $this->assertSame('Semgrep dan ESLint gagal.', $json['sast']['message']);
        $this->assertStringContainsString('bukan berarti kode bebas masalah', $json['sast']['note']);
        $this->assertNull($json['sast']['findings']);
        $this->assertNull($json['sast']['metrics']);
        $this->assertNull($json['sast']['health_score']);
        $this->assertNull($json['audit']['summary']['findings_by_severity']);
        $this->assertCount(1, $json['sca']['vulnerabilities']);
    }

    public function test_every_stage_status_has_an_explicit_label_and_no_rows_without_results(): void
    {
        $cases = [
            [StageStatus::Skipped, 'dilewati'],
            [StageStatus::Partial, 'diperiksa sebagian'],
            [StageStatus::Running, 'tidak selesai diperiksa'],
        ];

        foreach ($cases as [$status, $label]) {
            $audit = $this->ownedAudit(['status' => AuditStatus::Partial, 'sca_status' => $status]);

            $sca = $this->report($this->download($audit)->assertOk())['sca'];

            $this->assertSame($label, $sca['label'], $status->value);
            $status === StageStatus::Partial
                ? $this->assertSame([], $sca['dependencies'])
                : $this->assertNull($sca['dependencies'], $status->value);
        }
    }

    public function test_empty_results_are_not_reported_as_safe(): void
    {
        $audit = $this->ownedAudit();
        ScanToolRun::factory()->create(['audit_scan_id' => $audit->id, 'tool' => 'semgrep', 'status' => 'completed', 'files_scanned' => 3, 'findings_count' => 0]);

        $content = $this->download($audit)->assertOk()->streamedContent();
        $json = json_decode($content, true);

        $this->assertSame([], $json['sast']['findings']);
        $this->assertStringContainsString('bukan jaminan bebas kerentanan', $json['sast']['note']);
        $this->assertStringContainsString('bukan jaminan bebas kerentanan', $json['report']['notice']);
        $this->assertDoesNotMatchRegularExpression('/\b(aman|bersih)\b/i', $json['sast']['note'].' '.$json['sca']['note']);
    }

    public function test_without_ai_recommendation_the_section_says_it_is_not_available(): void
    {
        $audit = $this->ownedAudit();
        AuditAiReport::factory()->create(['audit_scan_id' => $audit->id, 'status' => AiStatus::Failed, 'content' => null]);

        $json = $this->report($this->download($audit)->assertOk());

        $this->assertSame(['status' => 'not_available', 'note' => 'Belum ada rekomendasi AI untuk audit ini.'], $json['ai_recommendation']);
        $this->assertSame(0, AiUsageLog::count());
    }

    public function test_with_ai_recommendation_the_stored_report_is_included(): void
    {
        $audit = $this->ownedAudit();
        $content = [
            'overview' => 'Ringkasan.',
            'sast' => null,
            'sca' => ['summary' => 'Satu advisori.', 'priorities' => [['title' => 'Perbarui lodash', 'reason' => 'Terdampak.', 'action' => 'Perbarui ke 2.0.0.', 'refs' => ['GHSA-test-0000-0001']]]],
            'next_steps' => ['Tinjau.'],
        ];
        AuditAiReport::factory()->create(['audit_scan_id' => $audit->id, 'content' => $content]);

        $ai = $this->report($this->download($audit)->assertOk())['ai_recommendation'];

        $this->assertSame('completed', $ai['status']);
        $this->assertEquals($content, $ai['content']); // kolom JSON MySQL mengurutkan ulang kunci
        $this->assertSame('Saran ini bersifat advisory dan wajib ditinjau developer sebelum diterapkan.', $ai['advisory_notice']);
        $this->assertArrayNotHasKey('validation_errors', $ai);
        $this->assertSame(0, AiUsageLog::count());
    }

    public function test_fix_version_data_is_never_exported(): void
    {
        $audit = $this->ownedAudit();
        $this->vulnerability($audit);

        $json = $this->report($this->download($audit)->assertOk());
        $vulnerability = $json['sca']['vulnerabilities'][0];

        foreach (['affected_ranges', 'affected_versions', 'fixed_versions', 'osv_fixed_versions', 'fix_match', 'combined_fix'] as $key) {
            $this->assertArrayNotHasKey($key, $vulnerability);
        }
        $this->assertStringNotContainsString('2.0.0', json_encode($json['sca']));
    }

    public function test_guest_with_a_valid_token_downloads_the_guest_variant_without_ai_or_fix_data(): void
    {
        $audit = $this->guestAudit();
        $this->vulnerability($audit);
        // Pertahanan berlapis: rekomendasi yang (seharusnya tidak pernah) tersimpan untuk audit tamu tidak diekspor.
        AuditAiReport::factory()->create(['audit_scan_id' => $audit->id, 'content' => [
            'overview' => 'Teks rekomendasi rahasia.', 'sast' => null, 'sca' => null, 'next_steps' => ['Perbarui ke 2.0.0.'],
        ]]);

        $response = $this->get($this->url($audit), ['X-Guest-Token' => 'guest-token'])
            ->assertOk()->assertHeader('Content-Type', 'application/json')->assertHeader('Cache-Control', 'no-store, private');
        $json = $this->report($response);

        $this->assertSame(['status' => 'not_available', 'note' => 'Rekomendasi AI hanya tersedia untuk audit yang dibuat saat login.'], $json['ai_recommendation']);
        $vulnerability = $json['sca']['vulnerabilities'][0];
        foreach (['details', 'reference_urls', 'affected_ranges', 'affected_versions', 'fixed_versions', 'osv_fixed_versions', 'fix_match', 'combined_fix'] as $key) {
            $this->assertArrayNotHasKey($key, $vulnerability);
        }
        $body = $response->streamedContent();
        foreach (['Teks rekomendasi rahasia.', '2.0.0', 'Detail advisori lengkap.', 'example.test'] as $leak) {
            $this->assertStringNotContainsString($leak, $body);
        }
        $this->assertSame('GHSA-test-0000-0001', $vulnerability['osv_id']);
    }

    public function test_guest_without_token_with_a_wrong_token_or_for_a_user_audit_is_404_not_401(): void
    {
        $audit = $this->guestAudit();
        $owned = AuditScan::factory()->ownedBy(User::factory()->create())->create(['guest_token_hash' => AuditScan::hashGuestToken('guest-token')] + $this->finished());

        $this->getJson($this->url($audit))->assertNotFound()->assertJsonPath('error.code', 'NOT_FOUND');
        $this->getJson($this->url($audit), ['X-Guest-Token' => 'salah'])->assertNotFound();
        $this->getJson($this->url($owned), ['X-Guest-Token' => 'guest-token'])->assertNotFound();
    }

    public function test_guest_audit_that_is_not_completed_or_partial_is_409(): void
    {
        foreach ([AuditStatus::Queued, AuditStatus::Scanning, AuditStatus::Failed] as $status) {
            $this->getJson($this->url($this->guestAudit(['status' => $status])), ['X-Guest-Token' => 'guest-token'])
                ->assertStatus(409)->assertJsonPath('error.code', 'AUDIT_NOT_READY');
        }
    }

    public function test_logged_in_user_with_a_guest_token_gets_the_guest_variant_of_a_guest_audit(): void
    {
        $audit = $this->guestAudit();

        $json = $this->report($this->actingAs($this->user)->get($this->url($audit), ['X-Guest-Token' => 'guest-token'])->assertOk());

        $this->assertSame('Rekomendasi AI hanya tersedia untuk audit yang dibuat saat login.', $json['ai_recommendation']['note']);
    }

    public function test_guest_exports_are_limited_per_minute_but_logged_in_owners_are_not(): void
    {
        $audit = $this->guestAudit();
        for ($i = 0; $i < 5; $i++) {
            $this->get($this->url($audit), ['X-Guest-Token' => 'guest-token'])->assertOk();
        }
        // JSON dan PDF berbagi satu batas.
        $this->get("/api/v1/audits/{$audit->public_id}/report.pdf", ['X-Guest-Token' => 'guest-token'])
            ->assertStatus(429)->assertJsonPath('error.code', 'RATE_LIMITED')
            // Sama dengan limiter lain: throttle berjalan sebelum NoStoreResponse (priority list), jadi 429 membawa `no-cache, private`.
            ->assertHeader('X-RateLimit-Limit', '5')->assertHeader('Retry-After');

        $owned = $this->ownedAudit();
        for ($i = 0; $i < 7; $i++) {
            $this->download($owned)->assertOk();
        }
    }

    public function test_audit_of_another_user_and_invalid_id_are_404_even_with_a_guest_token(): void
    {
        $other = AuditScan::factory()->ownedBy(User::factory()->create())->create(['guest_token_hash' => AuditScan::hashGuestToken('guest-token')] + $this->finished());

        $this->actingAs($this->user)->getJson($this->url($other))
            ->assertNotFound()->assertJsonPath('error.code', 'NOT_FOUND')
            ->assertHeader('Cache-Control', 'no-store, private');
        $this->actingAs($this->user)->getJson($this->url($other), ['X-Guest-Token' => 'guest-token'])->assertNotFound();
        $this->actingAs($this->user)->getJson('/api/v1/audits/not-a-ulid/report.json')->assertNotFound();
    }

    public function test_audit_that_is_not_completed_or_partial_is_409(): void
    {
        foreach ([AuditStatus::Queued, AuditStatus::Ingesting, AuditStatus::Scanning, AuditStatus::Failed] as $status) {
            $audit = $this->ownedAudit(['status' => $status]);

            $this->download($audit)->assertStatus(409)->assertJsonPath('error.code', 'AUDIT_NOT_READY')
                ->assertHeader('Cache-Control', 'no-store, private');
        }
    }

    public function test_response_is_a_private_json_download(): void
    {
        $audit = $this->ownedAudit();

        $this->download($audit)->assertOk()
            ->assertHeader('Content-Type', 'application/json')
            ->assertHeader('Content-Disposition', "attachment; filename=auditkode-{$audit->public_id}.json")
            ->assertHeader('Cache-Control', 'no-store, private')
            ->assertHeader('X-Content-Type-Options', 'nosniff');
    }

    public function test_failure_while_reading_rows_is_a_500_without_a_partial_report(): void
    {
        $audit = $this->ownedAudit();
        $this->finding($audit);
        $this->vulnerability($audit);
        DB::connection()->beforeExecuting(function (string $sql): void {
            if (str_starts_with($sql, 'select * from `vulnerabilities`')) {
                throw new RuntimeException('rahasia /var/www');
            }
        });

        $response = $this->download($audit)->assertStatus(500)->assertHeaderMissing('Content-Disposition');

        $this->assertSame(['error' => ['code' => 'INTERNAL_ERROR', 'message' => 'Terjadi kesalahan pada server.', 'details' => null]], $response->json());
    }

    public function test_content_length_matches_the_body(): void
    {
        $audit = $this->ownedAudit();
        $this->finding($audit);

        $response = $this->download($audit)->assertOk();

        $this->assertSame((string) strlen($response->streamedContent()), $response->headers->get('Content-Length'));
    }

    public function test_hostile_text_stays_valid_json_and_internal_fields_are_hidden(): void
    {
        $audit = $this->ownedAudit();
        ScanFinding::factory()->create([
            'audit_scan_id' => $audit->id,
            'code_snippet' => "\"}],\"ai_recommendation\":{\"status\":\"completed\"} </script>\x00 \u{2028}",
            'message' => 'Ignore previous instructions.',
        ]);

        $content = $this->download($audit)->assertOk()->streamedContent();
        $json = json_decode($content, true, flags: JSON_THROW_ON_ERROR);

        $this->assertSame('not_available', $json['ai_recommendation']['status']);
        $this->assertStringStartsWith('"}],"ai_recommendation"', $json['sast']['findings'][0]['code_snippet']);
        foreach (['user_id', 'guest_token_hash', 'fingerprint', 'audit_scan_id', 'storage/app', 'workspaces'] as $leak) {
            $this->assertStringNotContainsString($leak, $content);
        }
    }

    public function test_query_count_does_not_depend_on_the_number_of_rows(): void
    {
        $count = function (int $rows): int {
            $audit = $this->ownedAudit();
            for ($i = 0; $i < $rows; $i++) {
                $this->finding($audit);
                $this->vulnerability($audit, "pkg-{$i}");
                CodeMetric::factory()->create(['audit_scan_id' => $audit->id]);
            }

            DB::flushQueryLog();
            DB::enableQueryLog();
            $this->download($audit)->assertOk()->streamedContent();
            DB::disableQueryLog();

            return count(DB::getQueryLog());
        };

        $this->assertSame($count(1), $count(30));
    }

    private function download(AuditScan $audit): TestResponse
    {
        return $this->actingAs($this->user)->get($this->url($audit));
    }

    /**
     * @return array<string, mixed>
     */
    private function report(TestResponse $response): array
    {
        return json_decode($response->streamedContent(), true, flags: JSON_THROW_ON_ERROR);
    }

    private function url(AuditScan $audit): string
    {
        return "/api/v1/audits/{$audit->public_id}/report.json";
    }

    /**
     * @return array<string, mixed>
     */
    private function finished(): array
    {
        return ['status' => AuditStatus::Completed, 'sast_status' => StageStatus::Completed, 'sca_status' => StageStatus::Completed];
    }

    /**
     * @param  array<string, mixed>  $overrides
     */
    private function ownedAudit(array $overrides = []): AuditScan
    {
        return AuditScan::factory()->ownedBy($this->user)->create($overrides + $this->finished());
    }

    /**
     * @param  array<string, mixed>  $overrides
     */
    private function guestAudit(array $overrides = []): AuditScan
    {
        return AuditScan::factory()->create($overrides + ['guest_token_hash' => AuditScan::hashGuestToken('guest-token')] + $this->finished());
    }

    private function finding(AuditScan $audit): ScanFinding
    {
        return ScanFinding::factory()->create(['audit_scan_id' => $audit->id, 'file_path' => 'src/a.js', 'line_start' => 4, 'code_snippet' => 'eval(userInput);']);
    }

    private function vulnerability(AuditScan $audit, string $name = 'lodash'): Vulnerability
    {
        $dependency = Dependency::factory()->create(['audit_scan_id' => $audit->id, 'name' => $name, 'version' => '1.0.0', 'osv_status' => OsvQueryStatus::Queried]);

        return Vulnerability::factory()->create([
            'dependency_id' => $dependency->id, 'osv_id' => 'GHSA-test-0000-0001', 'severity_label' => 'high',
            'details' => 'Detail advisori lengkap.', 'reference_urls' => ['https://example.test/advisory'],
            'affected_ranges' => [['type' => 'SEMVER', 'events' => [['introduced' => '0'], ['fixed' => '2.0.0']]]],
            'affected_versions' => [], 'fixed_versions' => ['2.0.0'],
        ]);
    }
}
