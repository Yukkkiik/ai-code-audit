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
use App\Models\User;
use App\Models\Vulnerability;
use App\Services\Ai\LlmClient;
use App\Services\Ai\LlmResponse;
use App\Services\Ai\RemediationPrompt;
use App\Services\Reporting\AuditPdfReport;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Testing\TestResponse;
use LogicException;
use Tests\TestCase;

class AuditPdfReportTest extends TestCase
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

    public function test_owner_downloads_a_pdf_for_a_completed_audit(): void
    {
        $audit = $this->ownedAudit();
        $this->finding($audit);
        $this->vulnerability($audit);

        $response = $this->download($audit)->assertOk()
            ->assertHeader('Content-Type', 'application/pdf')
            ->assertHeader('Content-Disposition', "attachment; filename=auditkode-{$audit->public_id}.pdf")
            ->assertHeader('Cache-Control', 'no-store, private')
            ->assertHeader('X-Content-Type-Options', 'nosniff');

        $this->assertStringStartsWith('%PDF-', $response->getContent());
    }

    public function test_partial_audit_is_exported_and_the_report_lists_sast_and_sca_separately(): void
    {
        $audit = $this->ownedAudit(['status' => AuditStatus::Partial, 'sca_status' => StageStatus::Partial]);
        $this->finding($audit);
        $this->vulnerability($audit);
        CodeMetric::factory()->create(['audit_scan_id' => $audit->id, 'scope' => MetricScope::File, 'maintainability_index' => 60, 'cyclomatic_complexity' => 4]);
        CodeMetric::factory()->create(['audit_scan_id' => $audit->id, 'scope' => MetricScope::Function, 'function_name' => 'riskyHandler', 'cyclomatic_complexity' => 30]);

        $this->download($audit)->assertOk();
        $html = $this->html($audit);

        $this->assertStringContainsString('Hasil SAST', $html);
        $this->assertStringContainsString('Hasil SCA', $html);
        $this->assertStringContainsString('diperiksa sebagian', $html);
        $this->assertStringContainsString('src/a.js', $html);
        $this->assertStringContainsString('GHSA-test-0000-0001', $html);
        $this->assertStringContainsString('lodash@1.0.0', $html);
        $this->assertStringContainsString('riskyHandler', $html);
        $this->assertStringContainsString('60.00', $html);
    }

    public function test_a_failed_stage_is_written_explicitly_and_null_is_never_zero(): void
    {
        $audit = $this->ownedAudit(['status' => AuditStatus::Partial, 'sast_status' => StageStatus::Failed, 'sast_error' => 'Semgrep dan ESLint gagal.', 'health_score' => null]);
        $this->vulnerability($audit);

        $html = $this->html($audit);

        $this->assertStringContainsString('gagal diperiksa', $html);
        $this->assertStringContainsString('Semgrep dan ESLint gagal.', $html);
        $this->assertStringContainsString('Skor kesehatan: tidak dihitung', $html);
        $this->assertStringNotContainsString('Skor kesehatan: 0', $html);
        $this->assertStringContainsString('bukan berarti kode bebas masalah', $html);
    }

    public function test_empty_results_are_not_reported_as_safe(): void
    {
        $html = $this->html($this->ownedAudit());

        $this->assertStringContainsString('bukan jaminan bebas kerentanan', $html);
        $this->assertDoesNotMatchRegularExpression('/\b(aman|bersih)\b/i', strip_tags($html));
    }

    public function test_rows_beyond_the_limit_are_cut_with_an_explicit_note(): void
    {
        $audit = $this->ownedAudit();
        ScanFinding::factory()->count(AuditPdfReport::MAX_ROWS + 1)->create(['audit_scan_id' => $audit->id]);

        $html = $this->html($audit);

        $this->assertStringContainsString('Ditampilkan '.AuditPdfReport::MAX_ROWS.' dari '.(AuditPdfReport::MAX_ROWS + 1).' temuan', $html);
        $this->assertStringContainsString('report.json', $html);
    }

    public function test_without_ai_recommendation_the_report_says_so_and_costs_nothing(): void
    {
        $audit = $this->ownedAudit();
        AuditAiReport::factory()->create(['audit_scan_id' => $audit->id, 'status' => AiStatus::Failed, 'content' => null]);

        $this->download($audit)->assertOk();

        $this->assertStringContainsString('Belum ada rekomendasi AI untuk audit ini.', $this->html($audit));
        $this->assertSame(0, AiUsageLog::count());
    }

    public function test_with_ai_recommendation_the_stored_text_is_included(): void
    {
        $audit = $this->ownedAudit();
        AuditAiReport::factory()->create(['audit_scan_id' => $audit->id, 'content' => [
            'overview' => 'Ringkasan proyek.',
            'sast' => null,
            'sca' => ['summary' => 'Satu advisori.', 'priorities' => [['title' => 'Perbarui lodash', 'reason' => 'Terdampak.', 'action' => 'Perbarui ke 2.0.0.', 'refs' => ['GHSA-test-0000-0001']]]],
            'next_steps' => ['Tinjau dependensi.'],
        ]]);

        $html = $this->html($audit);

        $this->assertStringContainsString('Ringkasan proyek.', $html);
        $this->assertStringContainsString('Perbarui lodash', $html);
        $this->assertStringContainsString('Tinjau dependensi.', $html);
        $this->assertStringContainsString('Saran ini bersifat advisory dan wajib ditinjau developer sebelum diterapkan.', $html);
        $this->assertSame(0, AiUsageLog::count());
    }

    public function test_fix_version_data_and_long_advisory_text_are_not_exported(): void
    {
        $audit = $this->ownedAudit();
        $this->vulnerability($audit);

        $html = $this->html($audit);

        $this->assertStringNotContainsString('2.0.0', $html);
        $this->assertStringNotContainsString('Detail advisori lengkap.', $html);
        $this->assertStringNotContainsString('https://example.test/advisory', $html);
    }

    public function test_hostile_text_is_escaped_and_the_renderer_cannot_fetch_or_run_anything(): void
    {
        $audit = $this->ownedAudit();
        ScanFinding::factory()->create([
            'audit_scan_id' => $audit->id,
            'message' => '<img src="http://evil.test/x.png"><script>alert(1)</script>',
            'code_snippet' => '<?php echo 1; ?>',
        ]);

        $html = $this->html($audit);

        $this->assertStringNotContainsString('<img src="http://evil.test', $html);
        $this->assertStringNotContainsString('<script>alert(1)</script>', $html);
        $this->assertStringContainsString('&lt;img src=&quot;http://evil.test/x.png&quot;&gt;', $html);

        $options = app(AuditPdfReport::class)->renderer()->getDomPDF()->getOptions();
        $this->assertFalse($options->getIsRemoteEnabled());
        $this->assertFalse($options->getIsPhpEnabled());
        $this->assertFalse($options->getIsJavascriptEnabled());
        $this->assertSame(['data://'], array_keys($options->getAllowedProtocols()));
        $this->assertSame([resource_path('views/reports')], $options->getChroot());
        $this->assertTrue($options->getIsFontSubsettingEnabled());
    }

    public function test_text_the_pdf_font_cannot_show_correctly_is_announced(): void
    {
        $note = 'Sebagian karakter di laporan ini mungkin tidak tampil';
        $html = function (string $message): string {
            $audit = $this->ownedAudit();
            ScanFinding::factory()->create(['audit_scan_id' => $audit->id, 'message' => $message, 'code_snippet' => "a\n\tb"]);

            return $this->html($audit);
        };

        foreach (['漢字', '한국어', 'สวัสดี', 'नमस्ते', '🚀', 'مرحبا', 'שלום'] as $text) {
            $this->assertStringContainsString($note, $html($text), $text);
        }
        foreach (['Biasa saja — “kutip” …', 'café Žluťoučký', 'Привет мир', 'Γειά σου'] as $text) {
            $this->assertStringNotContainsString($note, $html($text), $text);
        }
    }

    public function test_guest_with_a_valid_token_downloads_a_pdf_without_ai_recommendation_text(): void
    {
        $audit = AuditScan::factory()->create(['guest_token_hash' => AuditScan::hashGuestToken('guest-token')] + $this->finished());
        $this->vulnerability($audit);
        // Pertahanan berlapis: rekomendasi yang (seharusnya tidak pernah) tersimpan untuk audit tamu tidak dicetak.
        AuditAiReport::factory()->create(['audit_scan_id' => $audit->id, 'content' => [
            'overview' => 'Teks rekomendasi rahasia.', 'sast' => null, 'sca' => null, 'next_steps' => ['Perbarui ke 2.0.0.'],
        ]]);

        $this->get($this->url($audit), ['X-Guest-Token' => 'guest-token'])
            ->assertOk()->assertHeader('Content-Type', 'application/pdf')->assertHeader('Cache-Control', 'no-store, private');

        $html = $this->html($audit);
        $this->assertStringContainsString('Rekomendasi AI hanya tersedia untuk audit yang dibuat saat login.', $html);
        foreach (['Teks rekomendasi rahasia.', '2.0.0', 'Detail advisori lengkap.', 'https://example.test/advisory', 'Saran ini bersifat advisory'] as $leak) {
            $this->assertStringNotContainsString($leak, $html);
        }
    }

    public function test_guest_without_token_or_with_a_wrong_token_is_404_and_unfinished_guest_audit_is_409(): void
    {
        $audit = AuditScan::factory()->create(['guest_token_hash' => AuditScan::hashGuestToken('guest-token')] + $this->finished());
        $queued = AuditScan::factory()->create(['guest_token_hash' => AuditScan::hashGuestToken('guest-token')] + ['status' => AuditStatus::Scanning] + $this->finished());

        $this->getJson($this->url($audit))->assertNotFound()->assertJsonPath('error.code', 'NOT_FOUND');
        $this->getJson($this->url($audit), ['X-Guest-Token' => 'salah'])->assertNotFound();
        $this->getJson($this->url($queued), ['X-Guest-Token' => 'guest-token'])->assertStatus(409)->assertJsonPath('error.code', 'AUDIT_NOT_READY');
    }

    public function test_logged_in_user_with_a_guest_token_gets_a_guest_audit_pdf(): void
    {
        $guestAudit = AuditScan::factory()->create(['guest_token_hash' => AuditScan::hashGuestToken('guest-token')] + $this->finished());

        $this->actingAs($this->user)->get($this->url($guestAudit), ['X-Guest-Token' => 'guest-token'])->assertOk()->assertHeader('Content-Type', 'application/pdf');
    }

    public function test_audit_of_another_user_and_invalid_id_are_404_even_with_a_guest_token(): void
    {
        $other = AuditScan::factory()->ownedBy(User::factory()->create())->create(['guest_token_hash' => AuditScan::hashGuestToken('guest-token')] + $this->finished());

        $this->actingAs($this->user)->getJson($this->url($other))->assertNotFound()->assertJsonPath('error.code', 'NOT_FOUND');
        $this->actingAs($this->user)->getJson($this->url($other), ['X-Guest-Token' => 'guest-token'])->assertNotFound();
        $this->getJson($this->url($other), ['X-Guest-Token' => 'guest-token'])->assertNotFound();
        $this->actingAs($this->user)->getJson('/api/v1/audits/not-a-ulid/report.pdf')->assertNotFound();
    }

    public function test_audit_that_is_not_completed_or_partial_is_409(): void
    {
        foreach ([AuditStatus::Queued, AuditStatus::Scanning, AuditStatus::Failed] as $status) {
            $this->actingAs($this->user)->getJson($this->url($this->ownedAudit(['status' => $status])))
                ->assertStatus(409)->assertJsonPath('error.code', 'AUDIT_NOT_READY');
        }
    }

    public function test_query_count_does_not_depend_on_the_number_of_rows(): void
    {
        $count = function (int $rows): int {
            $audit = $this->ownedAudit();
            for ($i = 0; $i < $rows; $i++) {
                $this->finding($audit);
                $this->vulnerability($audit, "pkg-{$i}");
            }

            DB::flushQueryLog();
            DB::enableQueryLog();
            $this->html($audit);
            DB::disableQueryLog();

            return count(DB::getQueryLog());
        };

        $this->assertSame($count(1), $count(30));
    }

    private function download(AuditScan $audit): TestResponse
    {
        return $this->actingAs($this->user)->get($this->url($audit));
    }

    private function html(AuditScan $audit): string
    {
        return app(AuditPdfReport::class)->html(Request::create('/'), $audit->fresh());
    }

    private function url(AuditScan $audit): string
    {
        return "/api/v1/audits/{$audit->public_id}/report.pdf";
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

    private function finding(AuditScan $audit): ScanFinding
    {
        return ScanFinding::factory()->create(['audit_scan_id' => $audit->id, 'file_path' => 'src/a.js', 'line_start' => 4, 'code_snippet' => 'eval(userInput);']);
    }

    private function vulnerability(AuditScan $audit, string $name = 'lodash'): Vulnerability
    {
        $dependency = Dependency::factory()->create(['audit_scan_id' => $audit->id, 'name' => $name, 'version' => '1.0.0', 'osv_status' => OsvQueryStatus::Queried]);

        return Vulnerability::factory()->create([
            'dependency_id' => $dependency->id, 'osv_id' => 'GHSA-test-0000-0001', 'severity_label' => 'high',
            'summary' => 'Ringkasan advisori.', 'details' => 'Detail advisori lengkap.', 'reference_urls' => ['https://example.test/advisory'],
            'affected_ranges' => [['type' => 'SEMVER', 'events' => [['introduced' => '0'], ['fixed' => '2.0.0']]]],
            'affected_versions' => [], 'fixed_versions' => ['2.0.0'],
        ]);
    }
}
