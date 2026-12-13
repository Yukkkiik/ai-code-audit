<?php

namespace Tests\Feature\Api\V1;

use App\Enums\AiStatus;
use App\Enums\AuditStatus;
use App\Enums\LlmFailureReason;
use App\Enums\OsvQueryStatus;
use App\Enums\StageStatus;
use App\Models\AiUsageLog;
use App\Models\AuditAiReport;
use App\Models\AuditScan;
use App\Models\Dependency;
use App\Models\ScanFinding;
use App\Models\User;
use App\Models\Vulnerability;
use App\Services\Ai\LlmClient;
use App\Services\Ai\LlmException;
use App\Services\Ai\LlmResponse;
use App\Services\Ai\RemediationPrompt;
use Closure;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class AuditAiReportTest extends TestCase
{
    use RefreshDatabase;

    private const ADVISORY = 'Saran ini bersifat advisory dan wajib ditinjau developer sebelum diterapkan.';

    private User $user;

    private AuditScan $audit;

    private ScanFinding $finding;

    private Vulnerability $vulnerability;

    /** @var list<RemediationPrompt> */
    private array $prompts = [];

    /** @var Closure(RemediationPrompt): LlmResponse */
    private Closure $answer;

    protected function setUp(): void
    {
        parent::setUp();

        $this->user = User::factory()->create();
        $this->audit = $this->ownedAudit($this->user);
        $this->finding = ScanFinding::factory()->create([
            'audit_scan_id' => $this->audit->id, 'file_path' => 'src/a.js', 'line_start' => 4, 'line_end' => 4, 'code_snippet' => 'eval(userInput);',
        ]);
        $this->vulnerability = $this->vulnerability($this->audit);
        $this->answer = fn () => $this->response($this->validAnswer());

        $this->app->instance(LlmClient::class, new class($this) implements LlmClient
        {
            public function __construct(private readonly AuditAiReportTest $test) {}

            public function complete(RemediationPrompt $prompt): LlmResponse
            {
                return $this->test->llm($prompt);
            }
        });
    }

    public function llm(RemediationPrompt $prompt): LlmResponse
    {
        $this->prompts[] = $prompt;

        return ($this->answer)($prompt);
    }

    public function test_guest_gets_401_and_llm_is_not_called(): void
    {
        $this->postJson($this->url())->assertUnauthorized()->assertJsonPath('error.code', 'UNAUTHENTICATED');
        $this->getJson($this->url())->assertUnauthorized();
        $this->assertSame([], $this->prompts);
    }

    public function test_guest_with_a_valid_guest_token_still_gets_401_and_llm_is_not_called(): void
    {
        $guestAudit = AuditScan::factory()->create(['guest_token_hash' => AuditScan::hashGuestToken('guest-token')] + $this->finished());

        $this->postJson($this->url($guestAudit), [], ['X-Guest-Token' => 'guest-token'])->assertUnauthorized()->assertJsonPath('error.code', 'UNAUTHENTICATED');
        $this->getJson($this->url($guestAudit), ['X-Guest-Token' => 'guest-token'])->assertUnauthorized();
        $this->assertSame([], $this->prompts);
    }

    public function test_audit_of_another_user_and_guest_audits_are_404(): void
    {
        $other = $this->ownedAudit(User::factory()->create());
        $guestAudit = AuditScan::factory()->create(['guest_token_hash' => AuditScan::hashGuestToken('guest-token')] + $this->finished());

        $this->actingAs($this->user)->postJson($this->url($other))->assertNotFound()->assertJsonPath('error.code', 'NOT_FOUND');
        $this->actingAs($this->user)->getJson($this->url($other))->assertNotFound();
        $this->actingAs($this->user)->postJson($this->url($guestAudit), [], ['X-Guest-Token' => 'guest-token'])->assertNotFound();
        $this->assertSame([], $this->prompts);
        $this->assertSame(0, AuditAiReport::count());
    }

    public function test_unfinished_or_failed_audit_is_409_and_costs_nothing(): void
    {
        foreach ([AuditStatus::Queued, AuditStatus::Scanning, AuditStatus::Failed] as $status) {
            $audit = AuditScan::factory()->ownedBy($this->user)->create(['status' => $status, 'sast_status' => StageStatus::Pending, 'sca_status' => StageStatus::Pending]);

            $this->actingAs($this->user)->postJson($this->url($audit))->assertStatus(409)->assertJsonPath('error.code', 'AUDIT_NOT_READY');
        }

        $this->assertSame([], $this->prompts);
        $this->assertSame(0, AiUsageLog::count());
    }

    public function test_audit_without_any_finding_or_advisory_is_422_and_costs_nothing(): void
    {
        $empty = $this->ownedAudit($this->user);

        $this->actingAs($this->user)->postJson($this->url($empty))
            ->assertUnprocessable()->assertJsonPath('error.code', 'VALIDATION_FAILED');

        $this->assertSame([], $this->prompts);
        $this->assertSame(0, AiUsageLog::count());
        $this->assertSame(0, AuditAiReport::where('audit_scan_id', $empty->id)->count());
    }

    public function test_first_request_creates_the_report_with_one_llm_call_and_one_quota(): void
    {
        $response = $this->actingAs($this->user)->postJson($this->url())
            ->assertCreated()
            ->assertHeader('Cache-Control', 'no-store, private')
            ->assertJsonPath('data.status', 'completed')
            ->assertJsonPath('data.source', 'llm')
            ->assertJsonPath('data.content.overview', $this->validAnswer(decoded: true)['overview'])
            ->assertJsonPath('data.coverage', [
                'sast' => ['findings_total' => 1, 'findings_included' => 1],
                'sca' => ['advisories_total' => 1, 'advisories_included' => 1, 'vulnerability_rows_total' => 1],
            ])
            ->assertJsonPath('data.advisory_notice', self::ADVISORY)
            ->assertJsonPath('data.provider', 'fake-provider')
            ->assertJsonPath('data.model', 'fake-model');

        $this->assertSame(['id', 'status', 'source', 'content', 'coverage', 'advisory_notice', 'provider', 'model', 'created_at'], array_keys($response->json('data')));

        $this->assertCount(1, $this->prompts);
        $this->assertSame('project-v1', $this->prompts[0]->version);
        $this->assertStringContainsString('GHSA-test-0000-0001', $this->prompts[0]->user);

        $row = AuditAiReport::sole();
        $this->assertSame([$this->audit->id, $this->user->id, 'project-v1', 1234], [$row->audit_scan_id, $row->requested_by_user_id, $row->prompt_version, $row->latency_ms]);
        $this->assertNull($row->validation_errors);
        $this->assertQuota(used: 1, success: 1, failed: 0);
    }

    public function test_advisory_details_and_reference_urls_never_reach_the_prompt(): void
    {
        $this->vulnerability->update(['details' => 'RAHASIA-DETAIL-ADVISORI', 'reference_urls' => ['https://rahasia.example/ref']]);

        $this->actingAs($this->user)->postJson($this->url())->assertCreated();

        $this->assertStringNotContainsString('RAHASIA-DETAIL-ADVISORI', $this->prompts[0]->user);
        $this->assertStringNotContainsString('rahasia.example', $this->prompts[0]->user);
    }

    public function test_second_request_returns_the_stored_report_without_llm_or_quota(): void
    {
        $first = $this->actingAs($this->user)->postJson($this->url())->assertCreated()->json('data.id');

        $this->actingAs($this->user)->postJson($this->url())->assertOk()->assertJsonPath('data.id', $first);

        $this->assertCount(1, $this->prompts);
        $this->assertSame(1, AuditAiReport::count());
        $this->assertQuota(used: 1, success: 1, failed: 0);
    }

    public function test_get_returns_only_a_completed_report(): void
    {
        $this->actingAs($this->user)->getJson($this->url())->assertNotFound();

        $this->actingAs($this->user)->postJson($this->url())->assertCreated();
        $this->actingAs($this->user)->getJson($this->url())->assertOk()->assertJsonPath('data.status', 'completed')->assertHeader('Cache-Control', 'no-store, private');

        $other = $this->ownedAudit($this->user);
        AuditAiReport::factory()->create(['audit_scan_id' => $other->id, 'status' => AiStatus::Failed, 'content' => null]);
        $this->actingAs($this->user)->getJson($this->url($other))->assertNotFound();
    }

    public function test_quota_exhausted_is_429_and_llm_is_not_called(): void
    {
        config(['audit.rate_limits.user_ai_requests_per_day' => 1]);
        $second = $this->ownedAudit($this->user);
        ScanFinding::factory()->create(['audit_scan_id' => $second->id]);

        $this->actingAs($this->user)->postJson($this->url())->assertCreated();
        $this->actingAs($this->user)->postJson($this->url($second))
            ->assertStatus(429)->assertJsonPath('error.code', 'AI_QUOTA_EXCEEDED')->assertHeader('Retry-After');

        $this->assertCount(1, $this->prompts);
        $this->assertSame(0, AuditAiReport::where('audit_scan_id', $second->id)->count());
    }

    public function test_llm_timeout_is_504_refunds_quota_and_allows_a_retry_on_the_same_row(): void
    {
        $this->answer = fn () => throw new LlmException(LlmFailureReason::Timeout);

        $this->actingAs($this->user)->postJson($this->url())->assertStatus(504)->assertJsonPath('error.code', 'UPSTREAM_TIMEOUT');

        $this->assertSame(AiStatus::Failed, AuditAiReport::sole()->status);
        $this->assertQuota(used: 0, success: 0, failed: 1);
        $this->actingAs($this->user)->getJson($this->url())->assertNotFound();

        $this->answer = fn () => $this->response($this->validAnswer());
        $this->actingAs($this->user)->postJson($this->url())->assertCreated();

        $this->assertSame(1, AuditAiReport::count());
        $this->assertSame(AiStatus::Completed, AuditAiReport::sole()->status);
        $this->assertQuota(used: 1, success: 1, failed: 1);
    }

    public function test_other_llm_failure_and_unconfigured_llm_are_502_without_provider_text(): void
    {
        $this->answer = fn () => throw new LlmException(LlmFailureReason::NotConfigured);

        $response = $this->actingAs($this->user)->postJson($this->url())->assertStatus(502)->assertJsonPath('error.code', 'UPSTREAM_ERROR');

        $this->assertStringNotContainsString('dikonfigurasi', $response->getContent());
        $this->assertQuota(used: 0, success: 0, failed: 1);
    }

    public function test_rejected_answer_is_502_stores_error_codes_only_and_refunds_quota(): void
    {
        $answer = $this->validAnswer(decoded: true);
        $answer['sast']['priorities'][0]['refs'] = [987654];
        $this->answer = fn () => $this->response(json_encode($answer));

        $this->actingAs($this->user)->postJson($this->url())->assertStatus(502)->assertJsonPath('error.code', 'UPSTREAM_ERROR');

        $row = AuditAiReport::sole();
        $this->assertSame(AiStatus::RejectedValidation, $row->status);
        $this->assertSame(['unknown_ref:sast'], $row->validation_errors);
        $this->assertNull($row->content);
        $this->assertQuota(used: 0, success: 0, failed: 1);
    }

    public function test_a_report_in_progress_is_409_without_llm_or_quota(): void
    {
        AuditAiReport::factory()->create(['audit_scan_id' => $this->audit->id, 'status' => AiStatus::Pending, 'content' => null]);

        $this->actingAs($this->user)->postJson($this->url())->assertStatus(409)->assertJsonPath('error.code', 'AI_REPORT_IN_PROGRESS');

        $this->assertSame([], $this->prompts);
        $this->assertSame(0, AiUsageLog::count());
    }

    public function test_a_stage_without_results_is_null_in_the_prompt_and_in_the_stored_report(): void
    {
        $this->audit->update(['status' => AuditStatus::Partial, 'sca_status' => StageStatus::Failed]);
        $answer = $this->validAnswer(decoded: true);
        $answer['sca'] = null;
        $this->answer = fn () => $this->response(json_encode($answer));

        $this->actingAs($this->user)->postJson($this->url())
            ->assertCreated()->assertJsonPath('data.content.sca', null)->assertJsonPath('data.coverage.sca', null);

        $this->assertStringContainsString('"sca": null', $this->prompts[0]->user);
    }

    public function test_an_answer_with_a_section_for_a_missing_stage_is_rejected(): void
    {
        $this->audit->update(['status' => AuditStatus::Partial, 'sca_status' => StageStatus::Failed]);

        $this->actingAs($this->user)->postJson($this->url())->assertStatus(502);

        $this->assertSame(['unexpected_section:sca'], AuditAiReport::sole()->validation_errors);
    }

    private function url(?AuditScan $audit = null): string
    {
        return '/api/v1/audits/'.($audit ?? $this->audit)->public_id.'/ai-report';
    }

    /**
     * @return array<string, mixed>
     */
    private function finished(): array
    {
        return ['status' => AuditStatus::Completed, 'sast_status' => StageStatus::Completed, 'sca_status' => StageStatus::Completed];
    }

    private function ownedAudit(User $user): AuditScan
    {
        return AuditScan::factory()->ownedBy($user)->create($this->finished());
    }

    private function vulnerability(AuditScan $audit): Vulnerability
    {
        $dependency = Dependency::factory()->create(['audit_scan_id' => $audit->id, 'name' => 'lodash', 'version' => '1.0.0', 'osv_status' => OsvQueryStatus::Queried]);

        return Vulnerability::factory()->create([
            'dependency_id' => $dependency->id, 'osv_id' => 'GHSA-test-0000-0001', 'severity_label' => 'high',
            'affected_ranges' => [['type' => 'SEMVER', 'events' => [['introduced' => '0'], ['fixed' => '2.0.0']]]], 'affected_versions' => [],
        ]);
    }

    /**
     * @return array<string, mixed>|string
     */
    private function validAnswer(bool $decoded = false): array|string
    {
        $answer = [
            'overview' => 'Ringkasan ini berdasarkan seluruh item yang dikirim: satu temuan kode dan satu advisori dependensi.',
            'sast' => [
                'summary' => 'Satu temuan eval perlu ditangani.',
                'priorities' => [['title' => 'Hapus eval', 'reason' => 'Input pengguna dieksekusi sebagai kode di src/a.js baris 4.', 'action' => 'Ganti dengan parsing data yang aman.', 'refs' => [$this->finding->id]]],
            ],
            'sca' => [
                'summary' => 'Satu advisori pada lodash perlu ditinjau.',
                'priorities' => [['title' => 'Perbarui lodash', 'reason' => 'Versi 1.0.0 tercatat terdampak.', 'action' => 'Perbarui lodash ke 2.0.0 setelah diuji.', 'refs' => ['GHSA-test-0000-0001']]],
            ],
            'next_steps' => ['Mulai dari temuan keparahan tertinggi.'],
        ];

        return $decoded ? $answer : json_encode($answer);
    }

    private function response(string $text): LlmResponse
    {
        return new LlmResponse($text, 'fake-provider', 'fake-model', 1234, 10, 20);
    }

    private function assertQuota(int $used, int $success, int $failed): void
    {
        $log = AiUsageLog::where('user_id', $this->user->id)->sole();

        $this->assertSame(
            ['request_count' => $used, 'success_count' => $success, 'failed_count' => $failed],
            $log->only(['request_count', 'success_count', 'failed_count']),
        );
    }
}
